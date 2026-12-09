import {Router} from 'express';
import {prisma} from '../lib/prisma';
import {authenticate,allowRoles} from '../middleware/auth';
const router=Router();router.use(authenticate,allowRoles('ADMIN','UNDERWRITER','CLAIMS_OFFICER','FINANCE_OFFICER'));
router.get('/dashboard',async(_req,res,next)=>{try{
 const [users,policies,claims,payments,recent]=await Promise.all([
 prisma.user.count(),prisma.policy.groupBy({by:['status'],_count:{_all:true}}),prisma.claim.groupBy({by:['status'],_count:{_all:true}}),prisma.payment.aggregate({_sum:{amount:true},_count:{_all:true}}),prisma.auditEvent.findMany({take:8,orderBy:{createdAt:'desc'},include:{actor:{select:{name:true,role:true}}}})
 ]);
 res.json({data:{users,policies:Object.fromEntries(policies.map(x=>[x.status,x._count._all])),claims:Object.fromEntries(claims.map(x=>[x.status,x._count._all])),settlements:{count:payments._count._all,amount:payments._sum.amount?.toString()||'0.00'},recentActivity:recent}})
 }catch(e){next(e)}});
router.get('/audit',async(req,res,next)=>{try{const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||25));const [data,total]=await Promise.all([prisma.auditEvent.findMany({skip:(page-1)*limit,take:limit,orderBy:{createdAt:'desc'},include:{actor:{select:{name:true,role:true}}}}),prisma.auditEvent.count()]);res.json({data,meta:{page,limit,total,pages:Math.ceil(total/limit)}})}catch(e){next(e)}});
router.get('/users',allowRoles('ADMIN'),async(_req,res,next)=>{try{const users=await prisma.user.findMany({select:{id:true,name:true,email:true,role:true,createdAt:true},orderBy:{createdAt:'desc'},take:100});res.json({data:users})}catch(e){next(e)}});
export default router;
