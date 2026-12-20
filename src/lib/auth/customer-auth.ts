import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { ObjectId, type Db } from "mongodb";

export const COOKIE_NAME = "goshorty_session";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const DUMMY_HASH = "$2b$10$De1Pr9uXZri/bSFUdivTr.Om0O58VZWojaa3JozBgKWuO88ufha9a";
const indexes = new WeakMap<Db, Promise<void>>();

type Customer = { _id: ObjectId; email: string; fullName?: string; role: string; status?: string; project: string; password: string; expiresAt?: Date | null; authVersion?: number; suspendedUntil?: Date | null; suspendedAt?: Date | null; suspendedBy?: ObjectId | null };
type Session = { _id: string; userId: ObjectId; passwordVersion: string; authVersion?: number; createdAt: Date; expiresAt: Date };
type Limit = { _id: string; count: number; expiresAt: Date };

export function authSecret(): string {
  const secret = process.env.GOSHORTY_AUTH_SECRET?.trim() || "";
  // 32 cryptographically random bytes encoded in hex; never expose to browser.
  if (!/^[a-fA-F0-9]{64}$/.test(secret)) throw new Error("AUTH_NOT_CONFIGURED");
  return secret;
}
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
export function acceptablePassword(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && Buffer.byteLength(value, "utf8") <= 72;
}
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    const parsed = new URL(origin);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname.toLowerCase());
    return parsed.host.toLowerCase() === host.toLowerCase() && (parsed.protocol === "https:" || (parsed.protocol === "http:" && (process.env.NODE_ENV !== "production" || local)));
  } catch { return false; }
}
export async function readJsonLimited(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new Error("INVALID_REQUEST");
  const declared = request.headers.get("content-length");
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > 2048)) throw new Error("INVALID_REQUEST");
  if (!request.body) throw new Error("INVALID_REQUEST");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2048) { await reader.cancel(); throw new Error("INVALID_REQUEST"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new Error("INVALID_REQUEST"); }
}
export function ensureAuthIndexes(db: Db): Promise<void> {
  let promise = indexes.get(db);
  if (!promise) {
    promise = Promise.all([
      db.collection("goshorty_sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "goshorty_session_ttl" }),
      db.collection("goshorty_login_attempts").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "goshorty_login_limit_ttl" }),
    ]).then(() => undefined).catch(error => { indexes.delete(db); throw error; });
    indexes.set(db, promise);
  }
  return promise;
}
async function allowAttempt(db: Db, email: string, secret: string, now: Date): Promise<boolean> {
  const key = createHmac("sha256", Buffer.from(secret, "hex")).update(email).digest("hex");
  const expired = { $lte: [{ $ifNull: ["$expiresAt", new Date(0)] }, now] };
  const result = await db.collection<Limit>("goshorty_login_attempts").findOneAndUpdate(
    { _id: key },
    [{ $set: {
      count: { $cond: [expired, 1, { $add: [{ $ifNull: ["$count", 0] }, 1] }] },
      expiresAt: { $cond: [expired, new Date(now.getTime() + WINDOW_MS), "$expiresAt"] },
    } }],
    { upsert: true, returnDocument: "after" },
  );
  return !!result && result.count <= MAX_ATTEMPTS;
}
export type LoginResult = { kind: "invalid" } | { kind: "limited" } | { kind: "ok"; token: string };
export async function loginCustomer(db: Db, email: string, password: string, secret: string, now = new Date(), previousToken?: string): Promise<LoginResult> {
  await ensureAuthIndexes(db);
  if (!(await allowAttempt(db, email, secret, now))) return { kind: "limited" };
  // Timed customer suspensions expire automatically, as in Cuvva.
  await db.collection<Customer>("goshorty_users").updateOne(
    { email, project: "goshorty", role: "Customer", status: "Suspended", suspendedUntil: { $ne: null, $lte: now } },
    { $set: { status: "Active", suspendedAt: null, suspendedUntil: null, suspendedBy: null } },
  );
  const user = await db.collection<Customer>("goshorty_users").findOne({ email, project: "goshorty", role: "Customer" }, { projection: { email: 1, role: 1, status: 1, project: 1, password: 1, expiresAt: 1, authVersion: 1 } });
  // Unknown, invalid, disabled and wrong-role accounts all take a bcrypt path.
  const hash = user?.password;
  const safeHash = typeof hash === "string" && /^\$2[aby]\$(0[4-9]|1[0-2])\$[./A-Za-z0-9]{53}$/.test(hash) ? hash : DUMMY_HASH;
  const correct = await bcrypt.compare(password, safeHash);
  const expiration = user?.expiresAt == null ? null : new Date(user.expiresAt);
  const eligible = !!user && user.status === "Active" && (expiration === null || (!Number.isNaN(expiration.getTime()) && expiration > now));
  if (!correct || safeHash === DUMMY_HASH || !eligible) return { kind: "invalid" };
  const token = randomBytes(32).toString("base64url");
  const session: Session = { _id: tokenHash(token), userId: user._id, passwordVersion: tokenHash(user.password), authVersion: user.authVersion || 0, createdAt: now, expiresAt: new Date(now.getTime() + SESSION_SECONDS * 1000) };
  // A successful re-login rotates the browser's prior GoShorty session.
  if (validToken(previousToken)) await db.collection<Session>("goshorty_sessions").deleteOne({ _id: tokenHash(previousToken) });
  await db.collection<Session>("goshorty_sessions").insertOne(session);
  return { kind: "ok", token };
}
export function validToken(token: unknown): token is string { return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token); }
export function tokenHash(token: string): string { return createHash("sha256").update(token).digest("hex"); }
export async function getCustomerSession(db: Db, token: string, now = new Date()): Promise<{ id: string; fullName: string } | null> {
  if (!validToken(token)) return null;
  const session = await db.collection<Session>("goshorty_sessions").findOne({ _id: tokenHash(token), expiresAt: { $gt: now } });
  if (!session || !(session.userId instanceof ObjectId)) return null;
  const user = await db.collection<Customer>("goshorty_users").findOne({ _id: session.userId, role: "Customer", project: "goshorty", status: "Active", $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }, { projection: { fullName: 1, password: 1, authVersion: 1 } });
  return user && typeof user.password === "string" && session.passwordVersion === tokenHash(user.password) && (session.authVersion || 0) === (user.authVersion || 0) ? { id: user._id.toString(), fullName: user.fullName || "" } : null;
}
export async function revokeCustomerSession(db: Db, token: string): Promise<void> {
  if (validToken(token)) await db.collection<Session>("goshorty_sessions").deleteOne({ _id: tokenHash(token) });
}

// ---- "Have an existing Quote or Policy?" retrieval sign-in -------------------------------
export type RetrieveInput = { surname: string | null; dateOfBirth: string | null; postcode: string | null; email: string | null; reference: string | null };
type RetrieveCustomer = Customer & { firstName?: string; lastName?: string; dateOfBirth?: Date | string | null; address?: { postcode?: string } };
const squash = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase().replace(/\s+/g, " ") : "";
const compactCode = (value: unknown) => typeof value === "string" ? value.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
function storedBirthDate(value: unknown): string {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 10) : "";
  if (typeof value !== "string") return "";
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const uk = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  return uk ? `${uk[3]}-${uk[2].padStart(2, "0")}-${uk[1].padStart(2, "0")}` : "";
}
export function parseRetrieveInput(body: unknown): RetrieveInput | null {
  const input = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : null;
  if (!input) return null;
  const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
  const surname = text(input.surname), dateOfBirth = text(input.dateOfBirth), postcode = text(input.postcode), emailRaw = text(input.email), referenceRaw = text(input.reference);
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
  const reference = referenceRaw && referenceRaw.length <= 40 && /^[A-Za-z0-9][A-Za-z0-9 -]{3,}$/.test(referenceRaw) ? referenceRaw : null;
  if ((emailRaw && !email) || (referenceRaw && !reference) || (!email && !reference)) return null;
  if (surname.length > 100 || postcode.length > 10 || (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth))) return null;
  // A quote reference on its own is enough. An email must always come with surname, date of birth and postcode.
  const allDetails = !!(surname && dateOfBirth && postcode), anyDetail = !!(surname || dateOfBirth || postcode);
  if ((email || anyDetail) && !allDetails) return null;
  return { surname: surname || null, dateOfBirth: dateOfBirth || null, postcode: postcode || null, email, reference };

}
export async function retrieveCustomer(db: Db, input: RetrieveInput, secret: string, now = new Date(), previousToken?: string): Promise<LoginResult> {
  await ensureAuthIndexes(db);
  if (!(await allowAttempt(db, `retrieve:${input.email || compactCode(input.reference)}`, secret, now))) return { kind: "limited" };
  const users = db.collection<RetrieveCustomer>("goshorty_users");
  const base = { project: "goshorty", role: "Customer", status: "Active" } as const;
  const projection = { email: 1, role: 1, status: 1, project: 1, password: 1, expiresAt: 1, authVersion: 1, fullName: 1, firstName: 1, lastName: 1, dateOfBirth: 1, address: 1 };
  let user: RetrieveCustomer | null = null;
  if (input.email) user = await users.findOne({ ...base, email: input.email }, { projection });
  if (input.reference) {
    const wanted = compactCode(input.reference);
    const candidates = await db.collection<{ customerId?: ObjectId; quoteReference?: string }>("goshorty_policies")
      .find({ project: "goshorty", quoteReference: { $in: [input.reference, input.reference.toUpperCase(), input.reference.toLowerCase()] } }, { projection: { customerId: 1, quoteReference: 1 } }).limit(5).toArray();
    const owner = candidates.find(p => compactCode(p.quoteReference) === wanted && p.customerId instanceof ObjectId)?.customerId;
    if (!owner) { if (process.env.NODE_ENV !== "production") console.warn("[goshorty-auth] retrieve: no policy found with that quote reference"); return { kind: "invalid" }; }
    if (user && !user._id.equals(owner)) return { kind: "invalid" };
    if (!user) user = await users.findOne({ ...base, _id: owner }, { projection });
  }
  if (!user) { if (process.env.NODE_ENV !== "production") console.warn("[goshorty-auth] retrieve: no active customer found for that email/reference"); return { kind: "invalid" }; }
  const expiration = user.expiresAt == null ? null : new Date(user.expiresAt);
  if (user.status !== "Active" || (expiration !== null && (Number.isNaN(expiration.getTime()) || expiration <= now))) return { kind: "invalid" };
  if (input.surname && input.dateOfBirth && input.postcode) {
    const names = squash(user.fullName).split(" ").filter(Boolean);
    // Accept the stored last name, or any name part saved on the profile (customers often type their first or full name here).
    const surnames = new Set([squash(user.lastName), squash(user.firstName), squash(user.fullName), names.slice(1).join(" "), ...names].filter(Boolean));
    const dob = storedBirthDate(user.dateOfBirth);
    const postcode = compactCode(user.address?.postcode);
    const mismatched = [!surnames.has(squash(input.surname)) && "surname", (!dob || dob !== input.dateOfBirth) && "dateOfBirth", (!postcode || postcode !== compactCode(input.postcode)) && "postcode"].filter(Boolean);
    if (mismatched.length) {
      if (process.env.NODE_ENV !== "production") console.warn(`[goshorty-auth] retrieve: customer found but these details did not match the saved profile: ${mismatched.join(", ")}`);
      return { kind: "invalid" };
    }
  }
  const token = randomBytes(32).toString("base64url");
  const session: Session = { _id: tokenHash(token), userId: user._id, passwordVersion: tokenHash(user.password), authVersion: user.authVersion || 0, createdAt: now, expiresAt: new Date(now.getTime() + SESSION_SECONDS * 1000) };
  if (validToken(previousToken)) await db.collection<Session>("goshorty_sessions").deleteOne({ _id: tokenHash(previousToken) });
  await db.collection<Session>("goshorty_sessions").insertOne(session);
  return { kind: "ok", token };
}
