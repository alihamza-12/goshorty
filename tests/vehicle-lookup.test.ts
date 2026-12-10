import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId, type Db } from "mongodb";
import { lookupVehicle } from "../src/lib/vehicle-lookup/service";
import { normalizeRegistration, LookupError, type VehicleDetails } from "../src/lib/vehicle-lookup/types";
import { parseRegCheckResponse } from "../src/lib/vehicle-lookup/regcheck";

let server: MongoMemoryServer;
let client: MongoClient;
let db: Db;
const owner = new ObjectId();
const vehicle = (registration: string): VehicleDetails => ({ registration, make: "Ford", model: "Fiesta", year: 2018, fuelType: "PETROL", colour: "Blue", vehicleIdentificationNumber: "TESTVIN123", engineNumber: "TESTENGINE", numberOfDoors: 5, regCheckData: { CarMake: { CurrentTextValue: "Ford" }, privateProviderField: "not-public" } });
let calls = 0;
const provider = async (registration: string) => { calls++; await new Promise((r) => setTimeout(r, 50)); return vehicle(registration); };
const beforeTest = async () => {
  await db.dropDatabase();
  await db.collection("vehicles").createIndex({ registration: 1 }, { unique: true });
  await db.collection("users").insertOne({ _id: owner, role: "Super Admin", status: "Active" });
  calls = 0;
};

before(async () => {
  server = await MongoMemoryServer.create({ instance: { dbName: "goshorty_test" } });
  client = await MongoClient.connect(server.getUri());
  db = client.db("goshorty_test");
});
after(async () => { await client?.close(); await server?.stop(); });

test("registration validation rejects invalid input before database access", () => {
  assert.equal(normalizeRegistration(" bw68 lkf "), "BW68LKF");
  for (const bad of ["", "   ", "!!", "A/B", "12345678901", {}, null]) assert.throws(() => normalizeRegistration(bad), LookupError);
});

test("RegCheck XML is parsed and validated, not blindly trusted", () => {
  const payload = JSON.stringify({ CarMake: { CurrentTextValue: "Ford" }, CarModel: { CurrentTextValue: "Fiesta" }, RegistrationYear: "2018", FuelType: { CurrentTextValue: "Petrol" }, Colour: "Blue" });
  const xml = `<Vehicle xmlns="urn:regcheck"><vehicleJson>${payload}</vehicleJson></Vehicle>`;
  assert.deepEqual(parseRegCheckResponse(xml, "ABC123").make, "Ford");
  assert.throws(() => parseRegCheckResponse("<!DOCTYPE foo><x/>", "ABC123"), LookupError);
  assert.throws(() => parseRegCheckResponse("<x><vehicleJson>{}</vehicleJson></x>", "ABC123"), LookupError);
});

test("new lookup writes to existing vehicles registry and later uses verified snapshot", async () => {
  await beforeTest();
  const first = await lookupVehicle(db, "bw68 lkf", provider, owner.toHexString());
  const second = await lookupVehicle(db, "BW68LKF", provider, owner.toHexString());
  assert.equal(first.source, "regcheck"); assert.equal(second.source, "database"); assert.equal(calls, 1);
  const stored = await db.collection("vehicles").findOne({ registration: "BW68LKF" });
  assert.equal(stored?.goShortyVerifiedLookup?.verified, true);
  assert.equal(stored?.lookupSource, "regcheck"); assert.equal(stored?.regCheckData?.CarMake?.CurrentTextValue, "Ford");
  assert.equal(stored?.vehicleIdentificationNumber, "TESTVIN123");
  assert.equal("regCheckData" in second.vehicle, false); assert.equal("vehicleIdentificationNumber" in second.vehicle, false);
  assert.equal(String(stored?.createdBy), String(owner));
  assert.equal(await db.collection("vehicles").countDocuments(), 1);
  assert.equal("createdBy" in second.vehicle, false);
});

test("existing manual record is reverified, updates Cuvva fields and retains ownership", async () => {
  await beforeTest();
  const id = new ObjectId();
  await db.collection("vehicles").insertOne({ _id: id, registration: "AB 12 CDE", make: "Manual", model: "Old", year: 2010, fuelType: "DIESEL", lookupSource: "manual", regCheckData: { untrusted: true }, createdBy: owner, associatedAdmins: [owner] });
  const result = await lookupVehicle(db, "ab12cde", provider);
  const stored = await db.collection("vehicles").findOne({ _id: id });
  assert.equal(result.source, "regcheck"); assert.equal(calls, 1); assert.equal(stored?.make, "Ford");
  assert.equal(stored?.regCheckData?.CarMake?.CurrentTextValue, "Ford"); assert.equal(stored?.lookupSource, "regcheck"); assert.equal(String(stored?.createdBy), String(owner));
  assert.equal(stored?.goShortyVerifiedLookup?.vehicle.make, "Ford");
});


test("Cuvva automatic markers are reused from the database without provider calls", async () => {
  await beforeTest();
  for (const [plate, marker] of [["LEGACY1", { lookupSource: "regcheck" }], ["LEGACY2", { regCheckData: { CarMake: "Ford" } }]] as const) {
    await db.collection("vehicles").insertOne({ ...vehicle(plate), ...marker, regCheckData: "regCheckData" in marker ? marker.regCheckData : undefined, vehicleIdentificationNumber: "SECRET", createdBy: owner });
    const result = await lookupVehicle(db, plate, async () => { throw new Error("provider should not be called"); });
    assert.equal(result.source, "database"); assert.equal(result.vehicle.make, "Ford");
    assert.equal("regCheckData" in result.vehicle, false); assert.equal("vehicleIdentificationNumber" in result.vehicle, false);
  }
  assert.equal(await db.collection("vehicles").countDocuments(), 2);
});

test("explicit manual records with provider data are not treated as verified", async () => {
  await beforeTest();
  await db.collection("vehicles").insertOne({ ...vehicle("MANUAL2"), lookupSource: "manual", createdBy: owner });
  await assert.rejects(lookupVehicle(db, "MANUAL2", async () => { throw new Error("provider called"); }), /provider called/);
  const doc = await db.collection("vehicles").findOne({ registration: "MANUAL2" });
  assert.equal(doc?.lookupSource, "manual"); assert.equal(doc?.goShortyVerifiedLookup, undefined);
});

test("a later Cuvva update invalidates the old snapshot and uses the current automatic fields", async () => {
  await beforeTest();
  const id = new ObjectId();
  await db.collection("vehicles").insertOne({ _id: id, registration: "UPD123", make: "New", model: "Current", year: 2018, fuelType: "PETROL", lookupSource: "regcheck", createdBy: owner,
    updatedAt: new Date("2025-02-01"), goShortyVerifiedLookup: { verified: true, provider: "regcheck", verifiedAt: new Date("2025-01-01"), vehicle: { registration: "UPD123", make: "Old", model: "Snapshot", year: 2018, fuelType: "PETROL" } } });
  const result = await lookupVehicle(db, "UPD123", async () => { throw new Error("provider should not be called"); });
  assert.equal(result.source, "database"); assert.equal(result.vehicle.make, "New");
});

test("incomplete Cuvva automatic records are not returned as verified", async () => {
  await beforeTest();
  await db.collection("vehicles").insertOne({ registration: "NODATA1", lookupSource: "regcheck", make: "Ford", createdBy: owner });
  await assert.rejects(lookupVehicle(db, "NODATA1", async () => { throw new Error("provider called"); }), /provider called/);
});

test("parallel requests coalesce provider call and preserve one vehicle", async () => {
  await beforeTest();
  const results = await Promise.all(Array.from({ length: 8 }, () => lookupVehicle(db, "XY12ABC", provider, owner.toHexString())));
  assert.equal(calls, 1); assert.equal(await db.collection("vehicles").countDocuments(), 1);
  assert.equal(results.filter((r) => r.source === "regcheck").length, 1);
  assert.ok(results.every((r) => r.verified));
});

test("owner or unique index problems fail before spending a provider call", async () => {
  await beforeTest();
  await assert.rejects(lookupVehicle(db, "XY12ABC", provider), (e: unknown) => e instanceof LookupError && e.code === "REGISTRY_OWNER_NOT_CONFIGURED");
  await db.collection("vehicles").dropIndex("registration_1");
  await assert.rejects(lookupVehicle(db, "XY12ABC", provider, owner.toHexString()), (e: unknown) => e instanceof LookupError && e.code === "REGISTRY_INDEX_REQUIRED");
  assert.equal(calls, 0); assert.equal(await db.collection("vehicles").countDocuments(), 0);
});

test("provider failures and incomplete results never save verification", async () => {
  await beforeTest();
  await assert.rejects(lookupVehicle(db, "XY12ABC", async () => { throw new Error("simulated"); }, owner.toHexString()));
  await assert.rejects(lookupVehicle(db, "XY12ABC", async () => ({ ...vehicle("XY12ABC"), year: 0 }), owner.toHexString()));
  assert.equal(await db.collection("vehicles").countDocuments(), 0);
  assert.equal(await db.collection("goshorty_lookup_locks").countDocuments(), 0);
});

test("ambiguous legacy registrations block requests before contacting provider", async () => {
  await beforeTest();
  await db.collection("vehicles").insertMany([{ registration: "AB12CDE" }, { registration: "AB 12 CDE" }]);
  await assert.rejects(lookupVehicle(db, "AB12CDE", provider, owner.toHexString()), (e: unknown) => e instanceof LookupError && e.code === "DUPLICATE_REGISTRATION");
  assert.equal(calls, 0);
});

test("expired lookup leases can be recovered", async () => {
  await beforeTest();
  await db.collection("goshorty_lookup_locks").insertOne({ _id: "AB12CDE" as unknown as ObjectId, owner: "old-worker", expiresAt: new Date(0) });
  assert.equal((await lookupVehicle(db, "AB12CDE", provider, owner.toHexString())).source, "regcheck");
  assert.equal(calls, 1);
});
