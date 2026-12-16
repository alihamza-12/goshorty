import {NextRequest,NextResponse} from 'next/server';
import {connectDatabase} from '@/lib/vehicle-lookup/database';
import {COOKIE_NAME,getCustomerSession,validToken,isSameOrigin,readJsonLimited} from '@/lib/auth/customer-auth';
import {LookupError} from '@/lib/vehicle-lookup/types';
import {getRecentVehicles,rememberRecentVehicle} from '@/lib/customer/recent-vehicles';
const headers={'Cache-Control':'no-store, private','Pragma':'no-cache'};
export async function GET(request:NextRequest){
 const token=request.cookies.get(COOKIE_NAME)?.value;if(!validToken(token))return NextResponse.json({success:false},{status:401,headers});
 try{const db=await connectDatabase(),user=await getCustomerSession(db,token);if(!user)return NextResponse.json({success:false},{status:401,headers});return NextResponse.json({success:true,vehicles:await getRecentVehicles(db,user.id)},{headers})}catch{return NextResponse.json({success:false},{status:503,headers})}
}
export async function POST(request:NextRequest){
 if(!isSameOrigin(request))return NextResponse.json({success:false},{status:403,headers});
 const token=request.cookies.get(COOKIE_NAME)?.value;if(!validToken(token))return NextResponse.json({success:false},{status:401,headers});
 let body:unknown;try{body=await readJsonLimited(request)}catch{return NextResponse.json({success:false},{status:400,headers})}
 try{if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>k!=='registration'))return NextResponse.json({success:false},{status:400,headers});const db=await connectDatabase(),user=await getCustomerSession(db,token);if(!user)return NextResponse.json({success:false},{status:401,headers});const ok=await rememberRecentVehicle(db,user.id,(body as {registration?:unknown}).registration);return NextResponse.json({success:ok},{status:ok?200:404,headers})}catch(e){return NextResponse.json({success:false},{status:e instanceof LookupError?400:503,headers})}
}
