import { getCustomerSession,validToken } from "@/lib/auth/customer-auth";
import { connectDatabase } from "@/lib/vehicle-lookup/database";
import { classifyDatabaseFailure } from "@/lib/vehicle-lookup/diagnostics";
import { fetchRegCheck } from "@/lib/vehicle-lookup/regcheck";
import { lookupVehicle } from "@/lib/vehicle-lookup/service";
import { LookupError, normalizeRegistration } from "@/lib/vehicle-lookup/types";

// A modest per-process safeguard only. Production requires a shared gateway/WAF
// rate limit; this is not a distributed abuse protection mechanism.
const limits = globalThis as typeof globalThis & { vehicleLookupRate?: { start: number; count: number } };
function allowRequest() {
  const now = Date.now();
  if (!limits.vehicleLookupRate || now - limits.vehicleLookupRate.start >= 60_000) limits.vehicleLookupRate = { start: now, count: 0 };
  limits.vehicleLookupRate.count++;
  return limits.vehicleLookupRate.count <= 40;
}

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!allowRequest()) return Response.json({ message: "Too many lookups. Please try again later.", code: "RATE_LIMITED" }, { status: 429, headers });
  let stage: "validation" | "database-connect" | "vehicle-lookup" = "validation";
  try {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new LookupError("Send a valid lookup request.", 400, "INVALID_REQUEST");
    if (Number(request.headers.get("content-length")) > 1024) throw new LookupError("Send a valid lookup request.", 400, "INVALID_REQUEST");
    const bodyText = await request.text();
    if (bodyText.length > 1024) throw new LookupError("Send a valid lookup request.", 400, "INVALID_REQUEST");
    let body: unknown;
    try { body = JSON.parse(bodyText); } catch { throw new LookupError("Send a valid lookup request.", 400, "INVALID_REQUEST"); }
    const input = body && typeof body === "object" && "registration" in body ? (body as { registration: unknown }).registration : undefined;
    const registration = normalizeRegistration(input);
    const requireAccount=request.headers.get('x-goshorty-account-request')==='1';
    const token=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('goshorty_session='))?.slice('goshorty_session='.length);
    if(requireAccount&&!validToken(token))return Response.json({success:false,message:'Session expired.'},{status:401,headers});
    stage = "database-connect";
    const db = await connectDatabase();
    if(requireAccount&&(!token||!await getCustomerSession(db,token)))return Response.json({success:false,message:'Session expired.'},{status:401,headers});
    stage = "vehicle-lookup";
    const result = await lookupVehicle(db, registration, fetchRegCheck, process.env.VEHICLE_REGISTRY_OWNER_ID);
    console.info(`[vehicle-lookup] source=${result.source}`);
    return Response.json({ success: true, ...result }, { headers });
  } catch (error) {
    if (error instanceof LookupError) {
      if (error.status >= 500) console.error(`[vehicle-lookup] stage=${stage} code=${error.code}`);
      return Response.json({ success: false, message: error.message, code: error.code }, { status: error.status, headers });
    }
    // Fixed labels only: do not log raw errors, URI, host, registration, or credentials.
    console.error(`[vehicle-lookup] stage=${stage} code=${classifyDatabaseFailure(error)}`);
    return Response.json({ success: false, message: "Vehicle lookup is temporarily unavailable. Please try again.", code: "LOOKUP_UNAVAILABLE" }, { status: 503, headers });
  }
}
