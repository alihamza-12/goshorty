import {NextRequest,NextResponse} from 'next/server';
import {ObjectId} from 'mongodb';
import {connectDatabase} from '@/lib/vehicle-lookup/database';
import {COOKIE_NAME,getCustomerSession,validToken} from '@/lib/auth/customer-auth';
const headers={'Cache-Control':'no-store, private','Pragma':'no-cache'};
const text=(v:unknown)=>typeof v==='string'?v.trim().slice(0,254):'';
export async function GET(request:NextRequest){
 const token=request.cookies.get(COOKIE_NAME)?.value;if(!validToken(token))return NextResponse.json({success:false},{status:401,headers});
 try{
  const db=await connectDatabase(),user=await getCustomerSession(db,token);if(!user)return NextResponse.json({success:false},{status:401,headers});
  const p=await db.collection('goshorty_users').findOne({_id:new ObjectId(user.id),project:'goshorty',role:'Customer',status:'Active'},{projection:{fullName:1,firstName:1,lastName:1,dateOfBirth:1,email:1,phone:1,drivingLicenceNumber:1,address:1,title:1,occupation:1}});
  if(!p)return NextResponse.json({success:false},{status:401,headers});
  const dob=p.dateOfBirth instanceof Date&&Number.isFinite(p.dateOfBirth.getTime())?p.dateOfBirth.toISOString().slice(0,10):typeof p.dateOfBirth==='string'&&/^\d{4}-\d{2}-\d{2}/.test(p.dateOfBirth)?p.dateOfBirth.slice(0,10):'';
  return NextResponse.json({success:true,user:{id:user.id,fullName:text(p.fullName),firstName:text(p.firstName),lastName:text(p.lastName),title:text(p.title),occupation:text(p.occupation),dateOfBirth:dob,email:text(p.email),phone:text(p.phone),drivingLicenceNumber:text(p.drivingLicenceNumber),address:{line1:text(p.address?.line1),line2:text(p.address?.line2),city:text(p.address?.city),postcode:text(p.address?.postcode)}}},{headers});
 }catch{return NextResponse.json({success:false},{status:503,headers})}
}
