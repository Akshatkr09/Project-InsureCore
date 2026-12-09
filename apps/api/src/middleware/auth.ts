import type { Request, Response, NextFunction } from 'express';
import { jwtVerify } from 'jose';
import { forbidden } from '../lib/errors';
import type { Role } from '@prisma/client';

declare global { namespace Express { interface Request { user?: { id:string; role:Role; email:string }; requestId?:string } } }
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || 'development-only-secret-change-this-before-deploy-32');
export async function authenticate(req:Request,res:Response,next:NextFunction) {
  try {
    const header=req.headers.authorization;
    if(!header?.startsWith('Bearer ')) return res.status(401).json({error:{message:'Authentication required.'}});
    const {payload}=await jwtVerify(header.slice(7),secret());
    if(typeof payload.sub!=='string'||typeof payload.role!=='string'||typeof payload.email!=='string') return res.status(401).json({error:{message:'Invalid session.'}});
    req.user={id:payload.sub,role:payload.role as Role,email:payload.email}; next();
  } catch { return res.status(401).json({error:{message:'Session expired or invalid. Please sign in again.'}}); }
}
export function allowRoles(...roles:Role[]) { return (req:Request,res:Response,next:NextFunction)=> roles.includes(req.user?.role as Role) ? next() : next(forbidden()); }
