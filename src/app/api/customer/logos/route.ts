import {NextRequest,NextResponse} from 'next/server';
import {connectDatabase} from '@/lib/vehicle-lookup/database';
import {COOKIE_NAME,getCustomerSession,validToken} from '@/lib/auth/customer-auth';
import {getHomeData} from '@/lib/customer/home-data';
import {resolveLogos} from '@/lib/vehicle-logos/service';
const headers={'Cache-Control':'no-store, private','Pragma':'no-cache'};
export async function POST(request:NextRequest){
 // Custom header prevents a cross-site form from triggering provider lookups.
 if(request.headers.get('x-goshorty-logo-request')!=='1')return NextResponse.json({success:false},{status:403,headers});
 const token=request.cookies.get(COOKIE_NAME)?.value;
 if(!validToken(token))return NextResponse.json({success:false},{status:401,headers});
 try {
  const db=await connectDatabase(), user=await getCustomerSession(db,token);
  if(!user)return NextResponse.json({success:false},{status:401,headers});
  const data=await getHomeData(db,user.id,user.fullName);
  const logos=await resolveLogos(db,data.policies);
  return NextResponse.json({success:true,logos},{headers});
 } catch {return NextResponse.json({success:false},{status:503,headers});}
}
