import { NextRequest, NextResponse } from "next/server";
import { connectDatabase } from "@/lib/vehicle-lookup/database";
import { authSecret, COOKIE_NAME, isSameOrigin, parseRetrieveInput, readJsonLimited, retrieveCustomer, SESSION_SECONDS } from "@/lib/auth/customer-auth";

const NO_STORE = { "Cache-Control": "no-store, private", "Pragma": "no-cache" };
// Defense in depth only; a shared gateway/WAF must also limit source IPs.
const globalState = globalThis as typeof globalThis & { goShortyRetrieveGuard?: {start:number;count:number;active:number} };
function guard() {
  const now = Date.now();
  let state = globalState.goShortyRetrieveGuard;
  if (!state || now - state.start >= 60_000) state = globalState.goShortyRetrieveGuard = { start: now, count: 0, active: state?.active || 0 };
  if (state.count >= 60 || state.active >= 16) return false;
  state.count++; state.active++; return true;
}
function release() { const state = globalState.goShortyRetrieveGuard; if (state) state.active = Math.max(0, state.active - 1); }
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ success:false, message:"Request not allowed." }, { status:403, headers:NO_STORE });
  if (!guard()) return NextResponse.json({ success:false, message:"Too many attempts. Please try again later." }, { status:429, headers:NO_STORE });
  try {
    let body: unknown;
    try { body = await readJsonLimited(request); } catch { return NextResponse.json({ success:false, message:"Invalid request." }, { status:400, headers:NO_STORE }); }
    const input = parseRetrieveInput(body);
    if (!input) return NextResponse.json({ success:false, message:"We could not find your quotes or policies." }, { status:404, headers:NO_STORE });
    const db = await connectDatabase();
    const result = await retrieveCustomer(db, input, authSecret(), new Date(), request.cookies.get(COOKIE_NAME)?.value);
    if (result.kind === "limited") return NextResponse.json({ success:false, message:"Too many attempts. Please try again later." }, { status:429, headers:NO_STORE });
    if (result.kind === "invalid") return NextResponse.json({ success:false, message:"We could not find your quotes or policies." }, { status:404, headers:NO_STORE });
    const response = NextResponse.json({ success:true }, { headers:NO_STORE });
    response.cookies.set(COOKIE_NAME, result.token, { httpOnly:true, secure:process.env.NODE_ENV === "production", sameSite:"lax", path:"/", maxAge:SESSION_SECONDS });
    return response;
  } catch {
    console.error("[goshorty-auth] retrieve unavailable");
    return NextResponse.json({ success:false, message:"Retrieval is temporarily unavailable. Please try again later." }, { status:503, headers:NO_STORE });
  } finally { release(); }
}
