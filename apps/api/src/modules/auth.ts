import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { prisma } from '../lib/prisma';
import { badRequest, conflict } from '../lib/errors';
import { authenticate } from '../middleware/auth';

const router=Router();
const secret=()=>new TextEncoder().encode(process.env.JWT_SECRET || 'development-only-secret-change-this-before-deploy-32');
const registerSchema=z.object({name:z.string().trim().min(2).max(80),email:z.email().max(160),password:z.string().min(8).max(72),phone:z.string().trim().max(25).optional()});
const loginSchema=z.object({email:z.email(),password:z.string().min(1).max(72)});
router.post('/register',async(req,res,next)=>{try{
 const p=registerSchema.safeParse(req.body); if(!p.success) throw badRequest(p.error.issues[0]?.message||'Invalid registration details.');
 const email=p.data.email.toLowerCase(); if(await prisma.user.findUnique({where:{email}})) throw conflict('An account with this email already exists.');
 const user=await prisma.user.create({data:{name:p.data.name,email,passwordHash:await bcrypt.hash(p.data.password,12),phone:p.data.phone}});
 const token=await new SignJWT({role:user.role,email:user.email}).setProtectedHeader({alg:'HS256'}).setSubject(user.id).setIssuedAt().setExpirationTime(process.env.JWT_EXPIRES_IN||'8h').sign(secret());
 res.status(201).json({data:{token,user:{id:user.id,name:user.name,email:user.email,role:user.role}}});
 }catch(e){next(e)}});
router.post('/login',async(req,res,next)=>{try{
 const p=loginSchema.safeParse(req.body); if(!p.success) throw badRequest('Enter a valid email and password.');
 const user=await prisma.user.findUnique({where:{email:p.data.email.toLowerCase()}});
 if(!user||!(await bcrypt.compare(p.data.password,user.passwordHash))) return res.status(401).json({error:{message:'Incorrect email or password.'}});
 const token=await new SignJWT({role:user.role,email:user.email}).setProtectedHeader({alg:'HS256'}).setSubject(user.id).setIssuedAt().setExpirationTime(process.env.JWT_EXPIRES_IN||'8h').sign(secret());
 res.json({data:{token,user:{id:user.id,name:user.name,email:user.email,role:user.role}}});
 }catch(e){next(e)}});
router.get('/me',authenticate,async(req,res,next)=>{try{const u=await prisma.user.findUnique({where:{id:req.user!.id},select:{id:true,name:true,email:true,role:true,phone:true,createdAt:true}}); if(!u)return res.status(404).json({error:{message:'Account not found.'}});res.json({data:u})}catch(e){next(e)}});
export default router;
