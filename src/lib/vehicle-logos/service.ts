import 'server-only';
import {randomUUID} from 'node:crypto';
import {MongoServerError, type Db} from 'mongodb';
import {makeKey} from './catalog';

// Supplied by the project owner. These are service example values, not customer details.
const SESSION_ID = 'V3-3324-1234567891012-1234567891012131';
const CLIENT_IP = '67.999.812.222';
const ENDPOINT = 'https://buy.v4.goshorty.co.uk/api/vehicle/get/registration';
const GOOD_MS = 30*24*60*60*1000, RETRY_MS = 60*60*1000, LEASE_MS = 15*1000;
type CacheRecord = {_id:string; url?:string; validUntil?:Date; nextAttempt?:Date; lease?:string; leaseUntil?:Date};
type Vehicle = {registration:string;make:string};

export function validLogoUrl(value:unknown): string|null {
 if(typeof value !== 'string' || value.length > 2048) return null;
 try { const u = new URL(value); if(u.protocol !== 'https:' || u.hostname !== 'cdn.goshorty.co.uk' || u.port || u.username || u.password || u.hash || !u.pathname.startsWith('/Strata/Manufacturer_logos/') || !/\.(png|jpe?g|webp)$/i.test(u.pathname)) return null; return u.href; } catch { return null; }
}
export async function requestLogo(vehicle:Vehicle, fetcher:typeof fetch = fetch):Promise<string|null> {
 const registration=vehicle.registration.replace(/\s/g,'').toUpperCase();
 if(!/^[A-Z0-9]{1,10}$/.test(registration) || !makeKey(vehicle.make)) return null;
 try {
  const r=await fetcher(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({session_id:SESSION_ID,registration_number:registration,client_ip:CLIENT_IP}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3500)});
  if(!r.ok || Number(r.headers.get('content-length')) > 65536 || !r.body) return null;
  const reader=r.body.getReader(); let size=0; const chunks:Uint8Array[]=[];
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();return null}chunks.push(value)}
  const raw=Buffer.concat(chunks).toString('utf8'); const data=JSON.parse(raw);
  if(data?.success!==true || typeof data?.data?.vehicle?.make!=='string' || makeKey(data.data.vehicle.make)!==makeKey(vehicle.make)) return null;
  return validLogoUrl(data.data.vehicle.logo);
 }catch{return null}
}

// Cache by manufacturer, never by registration/customer. Atomic lease avoids a
// provider stampede across requests/processes. A stale good logo survives failure.
export async function resolveLogo(db:Db, vehicle:Vehicle, fetcher:typeof fetch = fetch):Promise<string|null> {
 const key=makeKey(vehicle.make); if(!key || key.length>100 || !/^[A-Z0-9]{1,10}$/.test(vehicle.registration.replace(/\s/g,'').toUpperCase()))return null;
 const col=db.collection<CacheRecord>('goshorty_manufacturer_logos'), now=new Date();
 try {
  const entry=await col.findOne({_id:key}); const stale=validLogoUrl(entry?.url);
  if(stale && entry?.validUntil instanceof Date && entry.validUntil>now)return stale;
  if(entry?.nextAttempt instanceof Date && entry.nextAttempt>now)return stale;
  if(entry?.leaseUntil instanceof Date && entry.leaseUntil>now)return stale;
  const lease=randomUUID();
  try {
   const result=await col.findOneAndUpdate({_id:key,$and:[{$or:[{nextAttempt:{$exists:false}},{nextAttempt:{$lte:now}}]},{$or:[{leaseUntil:{$exists:false}},{leaseUntil:{$lte:now}}]}]},{$set:{lease,leaseUntil:new Date(now.getTime()+LEASE_MS)}},{upsert:true,returnDocument:'after'});
   if(!result || result.lease!==lease)return stale;
  } catch(error) { if(error instanceof MongoServerError && error.code===11000)return stale; throw error; }
  const url=await requestLogo(vehicle,fetcher); const finished=new Date();
  const changes=url?{url,validUntil:new Date(finished.getTime()+GOOD_MS),nextAttempt:new Date(finished.getTime()+GOOD_MS)}:{nextAttempt:new Date(finished.getTime()+RETRY_MS)};
  await col.updateOne({_id:key,lease},{$set:changes,$unset:{lease:'',leaseUntil:''}});
  return url || stale;
 }catch { return null; }
}

export async function resolveLogos(db:Db, policies:{id:string;vehicle:Vehicle|null}[],fetcher:typeof fetch = fetch):Promise<Record<string,string>> {
 const groups=new Map<string,{vehicle:Vehicle;ids:string[]}>();
 for(const p of policies){if(!p.vehicle)continue;const key=makeKey(p.vehicle.make);if(!key)continue;const group=groups.get(key);if(group)group.ids.push(p.id);else groups.set(key,{vehicle:p.vehicle,ids:[p.id]})}
 const list=[...groups.values()], result:Record<string,string>={}; let index=0;
 async function worker(){for(;;){const group=list[index++];if(!group)return;const logo=await resolveLogo(db,group.vehicle,fetcher);if(logo)for(const id of group.ids)result[id]=logo;}}
 await Promise.all(Array.from({length:Math.min(4,list.length)},worker)); return result;
}
