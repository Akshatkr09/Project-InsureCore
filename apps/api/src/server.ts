import 'dotenv/config';
import express from 'express';import cors from 'cors';import helmet from 'helmet';
import authRoutes from './modules/auth';import productRoutes from './modules/products';import policyRoutes from './modules/policies';import claimRoutes from './modules/claims';import adminRoutes from './modules/admin';import analyticsRoutes from './modules/analytics';
import {requestContext} from './middleware/request';import {HttpError} from './lib/errors';import {prisma} from './lib/prisma';

const app=express();app.disable('x-powered-by');app.use(helmet());app.use(cors({origin:(process.env.WEB_ORIGIN||'http://localhost:3000').split(',').map(x=>x.trim()),credentials:false}));app.use(express.json({limit:'1mb'}));app.use(requestContext);
app.get('/health',(_req,res)=>res.json({status:'ok',service:'insurecore-api',timestamp:new Date().toISOString()}));
app.get('/ready',async(_req,res)=>{try{await prisma.$queryRaw`SELECT 1`;res.json({status:'ready',database:'connected'})}catch{res.status(503).json({status:'not_ready',database:'unavailable'})}});
app.use('/api/v1/auth',authRoutes);app.use('/api/v1/products',productRoutes);app.use('/api/v1/policies',policyRoutes);app.use('/api/v1/claims',claimRoutes);app.use('/api/v1/admin',adminRoutes);app.use('/api/v1/analytics',analyticsRoutes);
app.use((_req,res)=>res.status(404).json({error:{message:'Route not found.'}}));
app.use((err:unknown,req:express.Request,res:express.Response,_next:express.NextFunction)=>{
 const known=err instanceof HttpError;const status=known?err.status:500;const message=known?err.message:'Something went wrong. Please try again.';
 console.error(JSON.stringify({level:'error',requestId:req.requestId,path:req.path,status,error:err instanceof Error?err.message:'unknown'}));res.status(status).json({error:{message,requestId:req.requestId}});
});
const port=Number(process.env.PORT)||4000;const server=app.listen(port,'0.0.0.0',()=>console.log(JSON.stringify({level:'info',message:'InsureCore API listening',port})));
async function shutdown(){server.close(async()=>{await prisma.$disconnect();process.exit(0)});setTimeout(()=>process.exit(1),10000).unref()};process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
