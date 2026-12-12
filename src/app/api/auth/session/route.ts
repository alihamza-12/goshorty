import { NextRequest, NextResponse } from "next/server";
import { connectDatabase } from "@/lib/vehicle-lookup/database";
import { COOKIE_NAME, getCustomerSession, validToken } from "@/lib/auth/customer-auth";
const headers = { "Cache-Control": "no-store, private", "Pragma": "no-cache" };
export async function GET(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!validToken(token)) return NextResponse.json({ success:false }, { status:401, headers });
  try {
    const user = await getCustomerSession(await connectDatabase(), token);
    return user ? NextResponse.json({ success:true, user }, { headers }) : NextResponse.json({ success:false }, { status:401, headers });
  } catch { console.error("[goshorty-auth] session unavailable"); return NextResponse.json({ success:false }, { status:503, headers }); }
}
