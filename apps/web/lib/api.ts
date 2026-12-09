const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:4000/api/v1';
export type User={id:string;name:string;email:string;role:'POLICYHOLDER'|'AGENT'|'UNDERWRITER'|'CLAIMS_OFFICER'|'FINANCE_OFFICER'|'ADMIN'};
export function getToken(){if(typeof window==='undefined')return null;return localStorage.getItem('insurecore_token')}
export async function api<T>(path:string,options:RequestInit={}):Promise<T>{
 const token=getToken();const headers=new Headers(options.headers);headers.set('Content-Type','application/json');if(token)headers.set('Authorization',`Bearer ${token}`);
 let response:Response;try{response=await fetch(`${API}${path}`,{...options,headers,cache:'no-store'})}catch{throw new Error('Unable to reach InsureCore. Check your connection and try again.')}
 const body=await response.json().catch(()=>({}));if(!response.ok){if(response.status===401&&typeof window!=='undefined'){localStorage.removeItem('insurecore_token');localStorage.removeItem('insurecore_user');window.dispatchEvent(new Event('insurecore:logout'))}throw new Error(body?.error?.message||'Request failed. Please try again.')};return body as T;
}
export function readUser():User|null{if(typeof window==='undefined')return null;try{const raw=localStorage.getItem('insurecore_user');return raw?JSON.parse(raw):null}catch{return null}}
export async function apiRaw<T>(path:string,options:RequestInit={}):Promise<T>{const token=getToken();const headers=new Headers(options.headers);if(token)headers.set('Authorization',`Bearer ${token}`);let response:Response;try{response=await fetch(`${API}${path}`,{...options,headers,cache:'no-store'})}catch{throw new Error('Unable to reach InsureCore. Check your connection and try again.')}const body=await response.json().catch(()=>({}));if(!response.ok)throw new Error(body?.error?.message||'Request failed.');return body as T}
