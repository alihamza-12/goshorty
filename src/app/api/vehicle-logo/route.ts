import {connectDatabase} from '@/lib/vehicle-lookup/database';
import {getVerifiedCachedVehicle} from '@/lib/vehicle-lookup/service';
import {LookupError} from '@/lib/vehicle-lookup/types';
import {isSameOrigin,readJsonLimited,getCustomerSession,validToken} from '@/lib/auth/customer-auth';
import {resolveLogo} from '@/lib/vehicle-logos/service';

// In-process safeguard only; production also needs shared edge/WAF rate limits.
const state=globalThis as typeof globalThis & {quoteLogoGuard?:{start:number;count:number;active:number}};
function acquire(){const now=Date.now();let guard=state.quoteLogoGuard;if(!guard||now-guard.start>=60000)guard=state.quoteLogoGuard={start:now,count:0,active:guard?.active||0};if(guard.count>=60||guard.active>=8)return false;guard.count++;guard.active++;return true}
function release(){if(state.quoteLogoGuard)state.quoteLogoGuard.active=Math.max(0,state.quoteLogoGuard.active-1)}
const headers={'Cache-Control':'no-store, private','Pragma':'no-cache'};
export async function POST(request:Request){
 if(!isSameOrigin(request)||request.headers.get('x-goshorty-logo-request')!=='1')return Response.json({success:false},{status:403,headers});
 if(!acquire())return Response.json({success:false},{status:429,headers});
 try {
  let body:unknown;try{body=await readJsonLimited(request)}catch{return Response.json({success:false},{status:400,headers})}
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>k!=='registration'))return Response.json({success:false},{status:400,headers});
  const requireAccount=request.headers.get('x-goshorty-account-request')==='1';const token=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('goshorty_session='))?.slice('goshorty_session='.length);
  if(requireAccount&&!validToken(token))return Response.json({success:false},{status:401,headers});
  const db=await connectDatabase();if(requireAccount&&(!token||!await getCustomerSession(db,token)))return Response.json({success:false},{status:401,headers});const vehicle=await getVerifiedCachedVehicle(db,(body as {registration?:unknown}).registration);
  if(!vehicle)return Response.json({success:false},{status:404,headers});
  // Nothing from this provider is used to populate or overwrite vehicle details.
  const logo=await resolveLogo(db,{registration:vehicle.registration,make:vehicle.make});
  return Response.json({success:true,logo},{headers});
 }catch(e){return Response.json({success:false},{status:e instanceof LookupError&&e.status<500?e.status:503,headers})}finally{release()}
}
