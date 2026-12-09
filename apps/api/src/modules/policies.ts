import {Router} from 'express';
import {z} from 'zod';
import {prisma} from '../lib/prisma';
import {authenticate,allowRoles} from '../middleware/auth';
import {badRequest,notFound,forbidden,conflict} from '../lib/errors';
import {randomUUID} from 'node:crypto';
const router=Router(); router.use(authenticate);
const routeParam=(value:string|string[]|undefined):string=>Array.isArray(value)?(value[0]??''):(value??'');
const quoteSchema=z.object({productId:z.string().min(1),insuredName:z.string().trim().min(2).max(100),insuredEmail:z.email(),insuredPhone:z.string().max(25).optional(),startDate:z.iso.date()});
const issueSchema=z.object({quoteId:z.string().min(1)});
router.get('/',async(req,res,next)=>{try{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(50,Math.max(1,Number(req.query.limit)||10));
 const where=req.user!.role==='POLICYHOLDER'?{userId:req.user!.id}:{ };
 const [data,total]=await Promise.all([prisma.policy.findMany({where,include:{product:{select:{name:true,code:true}}},orderBy:{createdAt:'desc'},skip:(page-1)*limit,take:limit}),prisma.policy.count({where})]);res.json({data,meta:{page,limit,total,pages:Math.ceil(total/limit)}})
 }catch(e){next(e)}});
router.post('/quote',async(req,res,next)=>{try{
 const p=quoteSchema.safeParse(req.body);if(!p.success)throw badRequest(p.error.issues[0]?.message||'Invalid quote details.');
 const product=await prisma.product.findFirst({where:{id:p.data.productId,active:true}});if(!product)throw notFound('Selected insurance product is unavailable.');
 const start=new Date(`${p.data.startDate}T00:00:00.000Z`);if(Number.isNaN(start.getTime()))throw badRequest('Choose a valid policy start date.');const today=new Date();today.setUTCHours(0,0,0,0);if(start<today)throw badRequest('Policy start date cannot be in the past.');
 const end=new Date(start);end.setUTCFullYear(end.getUTCFullYear()+1);
 const premium=Number(product.basePremium);const policy=await prisma.policy.create({data:{policyNumber:`IC-Q-${randomUUID().slice(0,8).toUpperCase()}`,userId:req.user!.id,productId:product.id,status:'QUOTED',premium,coverageLimit:product.coverageLimit,deductible:product.deductible,startDate:start,endDate:end,insuredName:p.data.insuredName,insuredEmail:p.data.insuredEmail.toLowerCase(),insuredPhone:p.data.insuredPhone}});
 await prisma.auditEvent.create({data:{actorId:req.user!.id,entityType:'Policy',entityId:policy.id,action:'QUOTE_CREATED',details:{premium:premium.toFixed(2),product:product.code},requestId:req.requestId}});
 res.status(201).json({data:policy});
 }catch(e){next(e)}});
router.post('/issue',async(req,res,next)=>{try{
 const p=issueSchema.safeParse(req.body);if(!p.success)throw badRequest('A valid quote ID is required.');
 const result=await prisma.$transaction(async tx=>{
 const policy=await tx.policy.findUnique({where:{id:p.data.quoteId}});if(!policy)throw notFound('Quote not found.');if(policy.userId!==req.user!.id && !['AGENT','UNDERWRITER','ADMIN'].includes(req.user!.role))throw forbidden();
 if(policy.status==='ACTIVE')throw conflict('This policy has already been issued.');if(policy.status!=='QUOTED')throw conflict('Only a valid quote can be issued.');
 const now=new Date();if(policy.endDate<=policy.startDate||policy.startDate<new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())))throw badRequest('Quote dates are no longer eligible. Create a new quote.');
 const changed=await tx.policy.updateMany({where:{id:policy.id,status:'QUOTED'},data:{status:'ACTIVE',issuedAt:now,policyNumber:`IC-${now.getUTCFullYear()}-${randomUUID().slice(0,8).toUpperCase()}`}});if(changed.count!==1)throw conflict('This quote was already issued by another request.');const updated=await tx.policy.findUniqueOrThrow({where:{id:policy.id}});
 await tx.auditEvent.create({data:{actorId:req.user!.id,entityType:'Policy',entityId:policy.id,action:'POLICY_ISSUED',details:{policyNumber:updated.policyNumber},requestId:req.requestId}});return updated;
 });res.json({data:result});
 }catch(e){next(e)}});
router.post('/:id/renew',async(req,res,next)=>{try{
 const original=await prisma.policy.findUnique({where:{id:routeParam(req.params.id)}});if(!original)throw notFound('Policy not found.');if(original.userId!==req.user!.id&&!['AGENT','UNDERWRITER','ADMIN'].includes(req.user!.role))throw forbidden();
 if(original.status!=='ACTIVE'&&original.status!=='EXPIRED')throw conflict('Only active or expired policies may be renewed.');
 const today=new Date();today.setUTCHours(0,0,0,0);const start=original.endDate>today?original.endDate:today;const end=new Date(start);end.setUTCFullYear(end.getUTCFullYear()+1);
 const renewed=await prisma.policy.create({data:{policyNumber:`IC-R-${randomUUID().slice(0,8).toUpperCase()}`,userId:original.userId,productId:original.productId,status:'ACTIVE',premium:original.premium,coverageLimit:original.coverageLimit,deductible:original.deductible,startDate:start,endDate:end,insuredName:original.insuredName,insuredEmail:original.insuredEmail,insuredPhone:original.insuredPhone,issuedAt:new Date()}});
 await prisma.auditEvent.create({data:{actorId:req.user!.id,entityType:'Policy',entityId:renewed.id,action:'POLICY_RENEWED',details:{previousPolicyId:original.id},requestId:req.requestId}});res.status(201).json({data:renewed});
 }catch(e){next(e)}});
router.post('/:id/endorsements',async(req,res,next)=>{try{
 const p=z.object({description:z.string().trim().min(10).max(1000)}).safeParse(req.body);if(!p.success)throw badRequest('Enter an endorsement description (10–1000 characters).');
 const policy=await prisma.policy.findUnique({where:{id:routeParam(req.params.id)}});if(!policy)throw notFound('Policy not found.');if(policy.userId!==req.user!.id&&!['AGENT','UNDERWRITER','ADMIN'].includes(req.user!.role))throw forbidden();if(policy.status!=='ACTIVE')throw conflict('Only active policies can be endorsed.');
 const endorsement=await prisma.endorsement.create({data:{policyId:policy.id,description:p.data.description}});await prisma.auditEvent.create({data:{actorId:req.user!.id,entityType:'Endorsement',entityId:endorsement.id,action:'ENDORSEMENT_REQUESTED',details:{policyId:policy.id},requestId:req.requestId}});res.status(201).json({data:endorsement});
 }catch(e){next(e)}});
router.patch('/endorsements/:endorsementId',allowRoles('UNDERWRITER','ADMIN'),async(req,res,next)=>{try{
 const p=z.object({status:z.enum(['APPROVED','REJECTED'])}).safeParse(req.body);if(!p.success)throw badRequest('Status must be APPROVED or REJECTED.');const x=await prisma.endorsement.findUnique({where:{id:routeParam(req.params.endorsementId)}});if(!x)throw notFound('Endorsement not found.');if(x.status!=='PENDING')throw conflict('This endorsement has already been reviewed.');const updated=await prisma.endorsement.update({where:{id:x.id},data:{status:p.data.status,reviewedAt:new Date()}});await prisma.auditEvent.create({data:{actorId:req.user!.id,entityType:'Endorsement',entityId:x.id,action:`ENDORSEMENT_${p.data.status}`,details:{},requestId:req.requestId}});res.json({data:updated});
 }catch(e){next(e)}});
export default router;
