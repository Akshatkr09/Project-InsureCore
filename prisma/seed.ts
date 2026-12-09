import 'dotenv/config';import {PrismaClient} from '@prisma/client';import bcrypt from 'bcryptjs';
const prisma=new PrismaClient();
async function main(){
 const products=[
  {code:'AUTO-PLUS',name:'Auto Protect Plus',description:'Comprehensive protection for everyday driving, including accidental damage and third-party liability.',basePremium:8500,coverageLimit:500000,deductible:5000},
  {code:'HEALTH-CARE',name:'Health Care Secure',description:'A practical health cover for eligible hospitalization and medical expenses.',basePremium:12000,coverageLimit:750000,deductible:10000},
  {code:'HOME-SHIELD',name:'Home Shield',description:'Protection for covered damage to your home and personal property.',basePremium:6500,coverageLimit:1000000,deductible:7500}
 ];
 for(const p of products)await prisma.product.upsert({where:{code:p.code},update:p,create:p});
 const passwordHash=await bcrypt.hash('Demo@12345',12);
 const users=[
  {name:'Aarav Sharma',email:'customer@insurecore.demo',role:'POLICYHOLDER' as const},
  {name:'Mira Kapoor',email:'agent@insurecore.demo',role:'AGENT' as const},
  {name:'Rohan Mehta',email:'underwriter@insurecore.demo',role:'UNDERWRITER' as const},
  {name:'Ananya Rao',email:'claims@insurecore.demo',role:'CLAIMS_OFFICER' as const},
  {name:'Kabir Singh',email:'finance@insurecore.demo',role:'FINANCE_OFFICER' as const},
  {name:'Admin User',email:'admin@insurecore.demo',role:'ADMIN' as const}
 ];
 for(const u of users)await prisma.user.upsert({where:{email:u.email},update:{name:u.name,role:u.role,passwordHash},create:{...u,passwordHash}});
 const customer=await prisma.user.findUniqueOrThrow({where:{email:'customer@insurecore.demo'}});const auto=await prisma.product.findUniqueOrThrow({where:{code:'AUTO-PLUS'}});const health=await prisma.product.findUniqueOrThrow({where:{code:'HEALTH-CARE'}});
 const today=new Date();today.setUTCHours(0,0,0,0);const end=new Date(today);end.setUTCFullYear(end.getUTCFullYear()+1);
 const policy=await prisma.policy.upsert({where:{policyNumber:'IC-DEMO-2026-001'},update:{},create:{policyNumber:'IC-DEMO-2026-001',userId:customer.id,productId:auto.id,status:'ACTIVE',premium:auto.basePremium,coverageLimit:auto.coverageLimit,deductible:auto.deductible,startDate:today,endDate:end,insuredName:customer.name,insuredEmail:customer.email,issuedAt:new Date()}});
 await prisma.policy.upsert({where:{policyNumber:'IC-DEMO-2026-002'},update:{},create:{policyNumber:'IC-DEMO-2026-002',userId:customer.id,productId:health.id,status:'ACTIVE',premium:health.basePremium,coverageLimit:health.coverageLimit,deductible:health.deductible,startDate:today,endDate:end,insuredName:customer.name,insuredEmail:customer.email,issuedAt:new Date()}});
 const demoClaim=await prisma.claim.findFirst({where:{claimNumber:'CL-DEMO-2026-001'}});
 if(!demoClaim)await prisma.claim.create({data:{claimNumber:'CL-DEMO-2026-001',policyId:policy.id,claimantId:customer.id,incidentDate:new Date(today.getTime()-86400000*3),description:'A minor accident caused visible damage to the insured vehicle. Repair inspection and estimate are available for review.',requestedAmount:45000,status:'SUBMITTED'}});
 console.log('Seeded products, six role accounts, two active policies and one sample claim.');
}
main().finally(()=>prisma.$disconnect());
