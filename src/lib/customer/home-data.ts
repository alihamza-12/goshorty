import 'server-only';
import {ObjectId,type Db} from 'mongodb';
import {getRecentVehicles} from './recent-vehicles';

type PolicyDoc={_id:ObjectId;customerId:ObjectId;vehicleId?:ObjectId;project:string;startDate:Date;endDate:Date;startTime:string;endTime:string;status:string;quoteReference?:string;premiumAmount?:number;createdAt?:Date;insurer?:string;policyNumber?:string;additionalDriver?:string};
type VehicleDoc={_id:ObjectId;registration?:string;make?:string;model?:string;variant?:string};
const iso=(value:unknown)=>value instanceof Date && Number.isFinite(value.getTime())?value.toISOString():null;
export async function getHomeData(db:Db,customerId:string,fullName:string){
 if(!ObjectId.isValid(customerId))throw new Error('Invalid session');
 const id=new ObjectId(customerId);
 const [policies,balance,recentVehicles]=await Promise.all([
  db.collection<PolicyDoc>('goshorty_policies').find({project:'goshorty',customerId:id},{projection:{vehicleId:1,startDate:1,endDate:1,startTime:1,endTime:1,status:1,quoteReference:1,premiumAmount:1,createdAt:1,insurer:1,policyNumber:1,additionalDriver:1}}).sort({createdAt:-1,_id:-1}).toArray(),
  db.collection<{_id:ObjectId;project:string;points:number}>('goshorty_loyalty').findOne({_id:id,project:'goshorty'},{projection:{points:1}}),
  getRecentVehicles(db,customerId),
 ]);
 const vehicleIds=policies.map(p=>p.vehicleId).filter((x):x is ObjectId=>x instanceof ObjectId);
 const vehicles=vehicleIds.length?await db.collection<VehicleDoc>('vehicles').find({_id:{$in:vehicleIds}},{projection:{registration:1,make:1,model:1,variant:1}}).toArray():[];
 const map=new Map(vehicles.map(v=>[String(v._id),v]));
 return {user:{id:customerId,fullName},recentVehicles,points:balance && Number.isSafeInteger(balance.points) && balance.points>=0?balance.points:null,policies:policies.map(p=>{
  const v=map.get(String(p.vehicleId));
  return {id:String(p._id),startDate:iso(p.startDate),endDate:iso(p.endDate),startTime:p.startTime||null,endTime:p.endTime||null,status:p.status||null,quoteReference:p.quoteReference||null,premiumAmount:typeof p.premiumAmount==='number'&&Number.isFinite(p.premiumAmount)?p.premiumAmount:null,createdAt:iso(p.createdAt),insurer:typeof p.insurer==='string'&&p.insurer?p.insurer:null,policyNumber:typeof p.policyNumber==='string'&&p.policyNumber?p.policyNumber:null,additionalDriver:typeof p.additionalDriver==='string'&&p.additionalDriver?p.additionalDriver:null,vehicle:v?{registration:v.registration||'',make:v.make||'',model:v.model||'',variant:v.variant||''}:null};
 })};
}
export type HomeData=Awaited<ReturnType<typeof getHomeData>>;
