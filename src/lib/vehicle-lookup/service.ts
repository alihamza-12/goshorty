import { randomUUID } from "node:crypto";
import { MongoServerError, ObjectId, type Db } from "mongodb";
import { isVehicleDetails, LookupError, normalizeRegistration, type VehicleDetails, type VerifiedLookup } from "./types";

// Business data stays in Cuvva's existing vehicles collection. This separate
// collection holds only short-lived operational locks, never vehicle records.
const LOCKS = "goshorty_lookup_locks";
const LEASE_MS = 45_000;
const WAIT_MS = 15_000;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
type VehicleDoc = Partial<VehicleDetails> & {
  _id: ObjectId;
  registration: string;
  lookupSource?: string;
  updatedAt?: Date;
  goShortyVerifiedLookup?: VerifiedLookup;
};

function toPublicVehicle(v: VehicleDetails): VehicleDetails {
  return { registration: v.registration, make: v.make, model: v.model, year: v.year, fuelType: v.fuelType,
    colour: typeof v.colour === "string" ? v.colour : undefined,
    description: typeof v.description === "string" ? v.description : undefined,
    bodyStyle: typeof v.bodyStyle === "string" ? v.bodyStyle : undefined,
    transmission: typeof v.transmission === "string" ? v.transmission : undefined,
    engineCapacityCC: typeof v.engineCapacityCC === "number" ? v.engineCapacityCC : undefined,
    variant: typeof v.variant === "string" ? v.variant : undefined,
    numberOfDoors: typeof v.numberOfDoors === "number" ? v.numberOfDoors : undefined,
    numberOfSeats: typeof v.numberOfSeats === "number" ? v.numberOfSeats : undefined,
    vehicleInsuranceGroup: typeof v.vehicleInsuranceGroup === "number" ? v.vehicleInsuranceGroup : undefined,
    vehicleInsuranceGroupOutOf: typeof v.vehicleInsuranceGroupOutOf === "number" ? v.vehicleInsuranceGroupOutOf : undefined,
    immobiliser: typeof v.immobiliser === "string" ? v.immobiliser : undefined,
    indicativeValue: typeof v.indicativeValue === "number" ? v.indicativeValue : undefined,
    driverSide: typeof v.driverSide === "string" ? v.driverSide : undefined };
  // VIN, engine identifiers, ownership details, and raw provider data stay server-side.
}
async function findVehicle(db: Db, registration: string): Promise<VehicleDoc | null> {
  // Matches Cuvva's legacy records containing spaces/separators without rewriting them.
  const pattern = `^${registration.split("").join("[^A-Za-z0-9]*")}$`;
  const matches = await db.collection<VehicleDoc>("vehicles").find({ registration: { $regex: pattern, $options: "i" } }).limit(2).toArray();
  if (matches.length > 1) throw new LookupError("Vehicle records need review before this registration can be checked.", 409, "DUPLICATE_REGISTRATION");
  return matches[0] ?? null;
}
function verifiedVehicle(doc: VehicleDoc | null, registration: string): VehicleDetails | null {
  if (!doc) return null;
  const snapshot = doc.goShortyVerifiedLookup;
  const changedSinceSnapshot = snapshot?.verifiedAt instanceof Date && doc.updatedAt instanceof Date && doc.updatedAt.getTime() > snapshot.verifiedAt.getTime();
  if (!changedSinceSnapshot && snapshot?.verified === true && snapshot.provider === "regcheck" && snapshot.verifiedAt instanceof Date && isVehicleDetails(snapshot.vehicle, registration)) {
    return toPublicVehicle(snapshot.vehicle);
  }

  // Cuvva calls records automatic when lookupSource is regcheck OR provider
  // data exists. Its administrators can supply those fields: this is legacy
  // compatibility, not independently proven provider provenance. Explicitly
  // manual rows are not returned as verified, per GoShorty's requirements.
  const payload = doc.regCheckData;
  const hasProviderData = !!payload && typeof payload === "object" && !Array.isArray(payload) && Object.keys(payload).length > 0;
  if (doc.lookupSource === "manual" || (doc.lookupSource !== "regcheck" && !hasProviderData)) return null;
  const vehicle = { ...doc, registration };
  return isVehicleDetails(vehicle, registration) ? toPublicVehicle(vehicle) : null;
}
/** Read an already-verified vehicle for logo lookup; never call RegCheck or write records here. */
export async function getVerifiedCachedVehicle(db: Db, input: unknown): Promise<VehicleDetails | null> {
  const registration = normalizeRegistration(input);
  return verifiedVehicle(await findVehicle(db, registration), registration);
}
async function getOwner(db: Db, ownerId: string | undefined): Promise<ObjectId> {
  if (!ownerId || !ObjectId.isValid(ownerId) || ownerId.length !== 24) {
    throw new LookupError("Vehicle lookup is not configured. Please contact support.", 503, "REGISTRY_OWNER_NOT_CONFIGURED");
  }
  const id = new ObjectId(ownerId);
  const user = await db.collection("users").findOne({ _id: id, role: { $in: ["Super Admin", "Sub Admin"] }, status: { $ne: "Suspended" } }, { projection: { _id: 1 } });
  if (!user) throw new LookupError("Vehicle lookup is not configured. Please contact support.", 503, "REGISTRY_OWNER_INVALID");
  return id;
}
async function ensureUniqueIndex(db: Db) {
  let indexes;
  try { indexes = await db.collection("vehicles").listIndexes().toArray(); }
  catch { throw new LookupError("The vehicle registry is not ready for safe writes.", 503, "REGISTRY_INDEX_REQUIRED"); }
  const safe = indexes.some((index) => index.unique === true && Object.keys(index.key || {}).length === 1 && index.key?.registration === 1 && !index.partialFilterExpression && !index.sparse);
  if (!safe) throw new LookupError("The vehicle registry is not ready for safe writes.", 503, "REGISTRY_INDEX_REQUIRED");
}
async function acquireLease(db: Db, registration: string, owner: string): Promise<boolean> {
  const now = new Date();
  try {
    const result = await db.collection(LOCKS).updateOne(
      { _id: registration as unknown as ObjectId, $or: [{ expiresAt: { $lte: now } }, { owner }] },
      { $set: { owner, expiresAt: new Date(now.getTime() + LEASE_MS) } },
      { upsert: true },
    );
    return result.upsertedCount === 1 || result.modifiedCount === 1 || result.matchedCount === 1;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) return false;
    throw error;
  }
}
// Same Cuvva vehicle fields; do not overwrite admin ownership, policy links,
// or existing fields with empty values from an incomplete provider response.
function cuvvaVehicleFields(vehicle: VehicleDetails): Partial<VehicleDetails> & { lookupSource: "regcheck" } {
  const result: Partial<VehicleDetails> & { lookupSource: "regcheck" } = {
    make: vehicle.make, model: vehicle.model, year: vehicle.year, fuelType: vehicle.fuelType, lookupSource: "regcheck",
  };
  const keys = ["description", "colour", "vehicleIdentificationNumber", "engineCapacityCC", "bodyStyle", "variant", "transmission", "numberOfDoors", "numberOfSeats", "vehicleInsuranceGroup", "vehicleInsuranceGroupOutOf", "abiCode", "engineCode", "engineNumber", "immobiliser", "indicativeValue", "driverSide", "imageUrl", "regCheckData"] as const;
  for (const key of keys) {
    const value = vehicle[key];
    if (value !== undefined && value !== null && value !== "") Object.assign(result, { [key]: value });
  }
  return result;
}

async function saveSnapshot(db: Db, registration: string, vehicle: VehicleDetails, ownerId?: ObjectId) {
  const verified: VerifiedLookup = { verified: true, provider: "regcheck", verifiedAt: new Date(), vehicle: toPublicVehicle(vehicle) };
  const fields = { ...cuvvaVehicleFields(vehicle), goShortyVerifiedLookup: verified, updatedAt: verified.verifiedAt };
  let existing = await findVehicle(db, registration);
  if (existing) {
    const result = await db.collection<VehicleDoc>("vehicles").updateOne(
      { _id: existing._id, registration: existing.registration }, { $set: fields },
    );
    if (result.matchedCount !== 1) throw new LookupError("Vehicle record changed during lookup. Please try again.", 409, "REGISTRY_CHANGED");
    return;
  }
  if (!ownerId) throw new LookupError("Vehicle lookup is not configured. Please contact support.", 503, "REGISTRY_OWNER_NOT_CONFIGURED");
  try {
    await db.collection("vehicles").insertOne({ registration, ...fields, createdBy: ownerId, associatedAdmins: [ownerId], removedForAdmins: [], createdAt: new Date() });
  } catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    existing = await findVehicle(db, registration);
    if (!existing) throw new LookupError("Vehicle record changed during lookup. Please try again.", 409, "REGISTRY_CHANGED");
    const result = await db.collection<VehicleDoc>("vehicles").updateOne({ _id: existing._id, registration: existing.registration }, { $set: fields });
    if (result.matchedCount !== 1) throw new LookupError("Vehicle record changed during lookup. Please try again.", 409, "REGISTRY_CHANGED");
  }
}

export async function lookupVehicle(db: Db, input: unknown, provider: (registration: string) => Promise<VehicleDetails>, registryOwnerId?: string) {
  const registration = normalizeRegistration(input);
  let existing = await findVehicle(db, registration);
  let cached = verifiedVehicle(existing, registration);
  if (cached) return { vehicle: cached, source: "database" as const, verified: true as const };
  const leaseOwner = randomUUID();
  const deadline = Date.now() + WAIT_MS;
  while (!(await acquireLease(db, registration, leaseOwner))) {
    await delay(250);
    existing = await findVehicle(db, registration);
    cached = verifiedVehicle(existing, registration);
    if (cached) return { vehicle: cached, source: "database" as const, verified: true as const };
    if (Date.now() >= deadline) throw new LookupError("Vehicle lookup is in progress. Please try again shortly.", 503, "LOOKUP_BUSY");
  }
  try {
    existing = await findVehicle(db, registration);
    cached = verifiedVehicle(existing, registration);
    if (cached) return { vehicle: cached, source: "database" as const, verified: true as const };
    // Existing entries retain ownership while verified vehicle fields are refreshed. New ones
    // need an existing Cuvva admin and its existing unique registration index.
    let owner: ObjectId | undefined;
    if (!existing) { owner = await getOwner(db, registryOwnerId); await ensureUniqueIndex(db); }
    const vehicle = await provider(registration);
    if (!isVehicleDetails(vehicle, registration)) throw new LookupError("Vehicle details were incomplete and could not be verified.", 502, "PROVIDER_RESPONSE_INCOMPLETE");
    await saveSnapshot(db, registration, vehicle, owner);
    return { vehicle: toPublicVehicle(vehicle), source: "regcheck" as const, verified: true as const };
  } finally {
    await db.collection(LOCKS).deleteOne({ _id: registration as unknown as ObjectId, owner: leaseOwner }).catch(() => {});
  }
}
