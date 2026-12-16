import 'server-only';
import {MongoServerError,ObjectId,type Db} from 'mongodb';
import {normalizeRegistration} from '@/lib/vehicle-lookup/types';

type RecentDoc={_id:ObjectId;vehicleIds:ObjectId[]};
type VehicleDoc={_id:ObjectId;registration?:string;make?:string;model?:string;variant?:string;year?:number;fuelType?:string;engineCapacityCC?:number;description?:string};
export async function getRecentVehicles(db:Db,customerId:string){
 const id=new ObjectId(customerId);
 const doc=await db.collection<RecentDoc>('goshorty_recent_vehicles').findOne({_id:id},{projection:{vehicleIds:1}});
 const ids=(Array.isArray(doc?.vehicleIds)?doc.vehicleIds:[]).filter((v):v is ObjectId=>v instanceof ObjectId).slice(0,20);
 if(!ids.length)return [];
 const rows=await db.collection<VehicleDoc>('vehicles').find({_id:{$in:ids}},{projection:{registration:1,make:1,model:1,variant:1,year:1,fuelType:1,engineCapacityCC:1,description:1}}).toArray();
 const map=new Map(rows.map(v=>[String(v._id),v]));
 return ids.map(i=>map.get(String(i))).filter((v):v is VehicleDoc=>!!v&&typeof v.registration==='string'&&typeof v.make==='string'&&typeof v.model==='string').map(v=>({registration:v.registration!,make:v.make!,model:v.model!,variant:typeof v.variant==='string'?v.variant:'',year:typeof v.year==='number'?v.year:0,fuelType:typeof v.fuelType==='string'?v.fuelType:'',engineCapacityCC:typeof v.engineCapacityCC==='number'?v.engineCapacityCC:undefined,description:typeof v.description==='string'?v.description:undefined}));
}
export async function rememberRecentVehicle(db:Db,customerId:string,input:unknown){
 const registration=normalizeRegistration(input);
 const pattern=`^${registration.split('').join('[^A-Za-z0-9]*')}$`;
 const matches=await db.collection<VehicleDoc>('vehicles').find({registration:{$regex:pattern,$options:'i'}},{projection:{_id:1}}).limit(2).toArray();
 if(matches.length!==1)return false;
 const vehicleId=matches[0]._id, id=new ObjectId(customerId);
 // Atomic bounded MRU list; no changes to Cuvva's shared vehicle documents.
 const col=db.collection<RecentDoc>('goshorty_recent_vehicles');
 const update=[{$set:{vehicleIds:{$slice:[{$concatArrays:[[vehicleId],{$filter:{input:{$cond:[{$isArray:'$vehicleIds'},'$vehicleIds',[]]},as:'item',cond:{$ne:['$$item',vehicleId]}}}]},20]}}}];
 try{await col.updateOne({_id:id},update,{upsert:true})}catch(e){if(!(e instanceof MongoServerError)||e.code!==11000)throw e;await col.updateOne({_id:id},update)}
 return true;
}
