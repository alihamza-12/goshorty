import { NextRequest, NextResponse } from "next/server";
import { connectDatabase } from "@/lib/vehicle-lookup/database";
import { COOKIE_NAME, isSameOrigin, revokeCustomerSession, validToken } from "@/lib/auth/customer-auth";
const headers = { "Cache-Control": "no-store, private", "Pragma": "no-cache" };
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ success:false }, { status:403, headers });
  const token = request.cookies.get(COOKIE_NAME)?.value;
  try {
    if (validToken(token)) await revokeCustomerSession(await connectDatabase(), token);
    const response = NextResponse.json({ success:true }, { headers });
    response.cookies.set(COOKIE_NAME, "", { httpOnly:true, secure:process.env.NODE_ENV === "production", sameSite:"lax", path:"/", maxAge:0 });
    return response;
  } catch { console.error("[goshorty-auth] logout unavailable"); return NextResponse.json({ success:false, message:"Sign out is temporarily unavailable." }, { status:503, headers }); }
}
