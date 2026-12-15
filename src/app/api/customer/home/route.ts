import {NextRequest,NextResponse} from 'next/server';
import {connectDatabase} from '@/lib/vehicle-lookup/database';
import {COOKIE_NAME,getCustomerSession,validToken} from '@/lib/auth/customer-auth';
import {getHomeData} from '@/lib/customer/home-data';
const headers={'Cache-Control':'no-store, private','Pragma':'no-cache'};
export async function GET(request:NextRequest){
 const token=request.cookies.get(COOKIE_NAME)?.value;
 if(!validToken(token))return NextResponse.json({success:false},{status:401,headers});
 try{
  const db=await connectDatabase(), user=await getCustomerSession(db,token);
  if(!user)return NextResponse.json({success:false},{status:401,headers});
  const data=await getHomeData(db,user.id,user.fullName);
  return NextResponse.json({success:true,...data},{headers});
 }catch{console.error('[goshorty-home] unavailable');return NextResponse.json({success:false},{status:503,headers})}
}
