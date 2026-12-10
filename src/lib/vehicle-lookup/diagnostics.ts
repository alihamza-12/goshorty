/** Safe classifications only: never return or log raw messages, URIs or hosts. */
type Category = "MONGO_AUTH" | "MONGO_PERMISSION" | "MONGO_DNS" | "MONGO_NETWORK" | "MONGO_TLS" | "MONGO_URI" | "MONGO_CONNECTION" | "MONGO_UNKNOWN";

export function classifyDatabaseFailure(input: unknown): Category {
  const seen = new Set<object>();
  const found = new Set<Category>();
  function visit(value: unknown, depth: number): void {
    if (!value || typeof value !== "object" || depth > 6 || seen.has(value)) return;
    seen.add(value);
    const obj = value as { code?: unknown; name?: unknown; message?: unknown; cause?: unknown; reason?: unknown; servers?: unknown; error?: unknown };
    if (obj.code === 18 || obj.code === 8000 || obj.code === "AuthenticationFailed") found.add("MONGO_AUTH");
    if (obj.code === 13 || obj.code === "Unauthorized") found.add("MONGO_PERMISSION");
    if (["ENOTFOUND", "ENODATA", "ESERVFAIL", "ETIMEOUT", "EAI_AGAIN"].includes(String(obj.code))) found.add("MONGO_DNS");
    if (["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EHOSTUNREACH", "ENETUNREACH"].includes(String(obj.code))) found.add("MONGO_NETWORK");
    if (["CERT_HAS_EXPIRED", "CERT_UNTRUSTED", "DEPTH_ZERO_SELF_SIGNED_CERT", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "ERR_TLS_CERT_ALTNAME_INVALID"].includes(String(obj.code))) found.add("MONGO_TLS");
    if (obj.name === "MongoServerSelectionError" || obj.name === "MongooseServerSelectionError") found.add("MONGO_CONNECTION");
    if (obj.name === "MongoParseError" || obj.name === "MongoAPIError" || obj.name === "MongoInvalidArgumentError") found.add("MONGO_URI");
    // These fixed phrases are inspected locally, never logged or sent verbatim.
    if (typeof obj.message === "string") {
      if (/authentication failed/i.test(obj.message)) found.add("MONGO_AUTH");
      if (/not authorized|unauthorized/i.test(obj.message)) found.add("MONGO_PERMISSION");
      if (/certificate verify failed|certificate has expired/i.test(obj.message)) found.add("MONGO_TLS");
    }
    visit(obj.cause, depth + 1); visit(obj.reason, depth + 1); visit(obj.error, depth + 1); visit(obj.servers, depth + 1);
    if (value instanceof Map) for (const entry of value.values()) visit(entry, depth + 1);
  }
  visit(input, 0);
  for (const category of ["MONGO_AUTH", "MONGO_PERMISSION", "MONGO_URI", "MONGO_DNS", "MONGO_TLS", "MONGO_NETWORK", "MONGO_CONNECTION"] as const) {
    if (found.has(category)) return category;
  }
  return "MONGO_UNKNOWN";
}
