import {Router} from 'express';
import {prisma} from '../lib/prisma';
import {authenticate} from '../middleware/auth';
const router=Router();
router.get('/',authenticate,async(_req,res,next)=>{try{const products=await prisma.product.findMany({where:{active:true},orderBy:{basePremium:'asc'}});res.json({data:products})}catch(e){next(e)}});
export default router;
