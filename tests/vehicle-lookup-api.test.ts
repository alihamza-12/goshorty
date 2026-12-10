import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { MongoMemoryServer } from "mongodb-memory-server";
import { MongoClient, ObjectId } from "mongodb";

const getPort = () => new Promise<number>((resolve, reject) => {
  const server = createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    if (!address || typeof address === "string") return reject(new Error("No test port"));
    const port = address.port;
    server.close(() => resolve(port));
  });
});

test("real Next API returns only verified public data and handles missing provider safely", { timeout: 90_000 }, async () => {
  const mongo = await MongoMemoryServer.create({ instance: { dbName: "api_test" } });
  const dbClient = await MongoClient.connect(mongo.getUri());
  const db = dbClient.db("api_test");
  const owner = new ObjectId();
  await db.collection("users").insertOne({ _id: owner, role: "Super Admin", status: "Active" });
  await db.collection("vehicles").createIndex({ registration: 1 }, { unique: true });
  await db.collection("vehicles").insertOne({ registration: "ABC123", createdBy: owner, secretAdminField: "not for clients", goShortyVerifiedLookup: {
    verified: true, provider: "regcheck", verifiedAt: new Date(), vehicle: { registration: "ABC123", make: "Ford", model: "Fiesta", year: 2018, fuelType: "PETROL", privateField: "do-not-expose" },
  } });
  await db.collection("vehicles").insertOne({ registration: "OLDVER1", createdBy: owner, lookupSource: "regcheck", make: "Cuvva", model: "Legacy", year: 2018, fuelType: "PETROL", vehicleIdentificationNumber: "PRIVATE-VIN", regCheckData: { providerSecret: "private" } });
  const port = await getPort();
  const proc = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(port), "--hostname", "127.0.0.1"], {
    cwd: process.cwd(), env: { ...process.env, MONGODB_URI: mongo.getUri("api_test"), VEHICLE_REGISTRY_OWNER_ID: owner.toHexString(), REGCHECK_USERNAME: "" }, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = ""; proc.stdout.on("data", (d) => { output += d; }); proc.stderr.on("data", (d) => { output += d; });
  try {
    const start = Date.now();
    while (!output.includes("Ready")) {
      if (proc.exitCode !== null || Date.now() - start > 20_000) throw new Error(`Test server did not start: ${output}`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const post = (registration: string) => fetch(`http://127.0.0.1:${port}/api/vehicle-lookup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registration }) });
    const good = await post("abc 123");
    assert.equal(good.status, 200); assert.equal(good.headers.get("cache-control"), "no-store");
    const data = await good.json();
    assert.equal(data.source, "database"); assert.equal(data.verified, true); assert.equal(data.vehicle.make, "Ford");
    assert.equal(JSON.stringify(data).includes("privateField"), false); assert.equal(JSON.stringify(data).includes("secretAdminField"), false);
    const legacy = await post("OLDVER1"); assert.equal(legacy.status, 200); const legacyBody = await legacy.json();
    assert.equal(legacyBody.source, "database"); assert.equal(legacyBody.vehicle.make, "Cuvva");
    assert.equal(JSON.stringify(legacyBody).includes("PRIVATE-VIN"), false); assert.equal(JSON.stringify(legacyBody).includes("providerSecret"), false);
    const bad = await post("!!"); assert.equal(bad.status, 400);
    const missingProvider = await post("NEW123"); assert.equal(missingProvider.status, 503);
    assert.equal((await missingProvider.json()).code, "PROVIDER_NOT_CONFIGURED");
    assert.equal(await db.collection("vehicles").countDocuments(), 2);
  } finally {
    proc.kill("SIGTERM");
    await new Promise<void>((resolve) => { if (proc.exitCode !== null) resolve(); else { proc.once("exit", () => resolve()); setTimeout(resolve, 3000).unref(); } });
    await dbClient.close(); await mongo.stop();
  }
});

test("real API checks DB first, verifies an existing manual vehicle and a new vehicle, then reuses verified results", { timeout: 90_000 }, async () => {
  const mongo = await MongoMemoryServer.create({ instance: { dbName: "api_flow" } });
  const client = await MongoClient.connect(mongo.getUri());
  const db = client.db("api_flow");
  const owner = new ObjectId();
  await db.collection("users").insertOne({ _id: owner, role: "Super Admin", status: "Active" });
  await db.collection("vehicles").createIndex({ registration: 1 }, { unique: true });
  await db.collection("vehicles").insertOne({ registration: "MANUAL1", createdBy: owner, make: "Old", model: "Manual", lookupSource: "manual" });
  const port = await getPort();
  const fixture = `${process.cwd()}/tests/fixtures/mock-regcheck.cjs`;
  const proc = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(port), "--hostname", "127.0.0.1"], {
    cwd: process.cwd(), env: { ...process.env, MONGODB_URI: mongo.getUri("api_flow"), VEHICLE_REGISTRY_OWNER_ID: owner.toHexString(), REGCHECK_USERNAME: "test-account", GOSHORTY_TEST_MOCK_REGCHECK: "1", NODE_OPTIONS: `--require=${fixture}` }, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = ""; proc.stdout.on("data", (d) => { output += d; }); proc.stderr.on("data", (d) => { output += d; });
  try {
    const start = Date.now();
    while (!output.includes("Ready")) {
      if (proc.exitCode !== null || Date.now() - start > 20_000) throw new Error(`Test server did not start: ${output}`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const post = (registration: string) => fetch(`http://127.0.0.1:${port}/api/vehicle-lookup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registration }) });
    for (const plate of ["MANUAL1", "NEW123"]) {
      const first = await post(plate); assert.equal(first.status, 200); const firstBody = await first.json();
      assert.equal(firstBody.source, "regcheck"); assert.equal(firstBody.verified, true); assert.equal(firstBody.vehicle.make, "Ford");
      const saved = await db.collection("vehicles").findOne({ registration: plate });
      assert.equal(saved?.goShortyVerifiedLookup?.verified, true);
      if (plate === "MANUAL1") assert.equal(saved?.make, "Ford");
      assert.equal(saved?.lookupSource, "regcheck");
      assert.equal(saved?.regCheckData?.CarMake?.CurrentTextValue, "Ford");
      const second = await post(plate); assert.equal(second.status, 200); const secondBody = await second.json();
      assert.equal(secondBody.source, "database"); assert.equal(secondBody.vehicle.make, "Ford");
    }
    assert.equal(await db.collection("vehicles").countDocuments(), 2);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal((output.match(/MOCK_REGCHECK_REQUEST/g) || []).length, 2);
  } finally {
    proc.kill("SIGTERM");
    await new Promise<void>((resolve) => { if (proc.exitCode !== null) resolve(); else { proc.once("exit", () => resolve()); setTimeout(resolve, 3000).unref(); } });
    await client.close(); await mongo.stop();
  }
});

test("unreachable database emits only safe diagnostics and returns a generic 503", { timeout: 30_000 }, async () => {
  const port = await getPort();
  const deadPort = await getPort();
  const secret = "never-log-this-test-password";
  const proc = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(port), "--hostname", "127.0.0.1"], {
    cwd: process.cwd(), env: { ...process.env, MONGODB_URI: `mongodb://tester:${secret}@127.0.0.1:${deadPort}/test` }, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = ""; proc.stdout.on("data", (d) => { output += d; }); proc.stderr.on("data", (d) => { output += d; });
  try {
    const start = Date.now();
    while (!output.includes("Ready")) {
      if (proc.exitCode !== null || Date.now() - start > 20_000) throw new Error("Test server did not start");
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const res = await fetch(`http://127.0.0.1:${port}/api/vehicle-lookup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registration: "TEST123" }) });
    assert.equal(res.status, 503); const body = await res.text();
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.match(output, /\[vehicle-lookup\] stage=database-connect code=MONGO_(NETWORK|CONNECTION|UNKNOWN)/);
    assert.equal(output.includes(secret), false); assert.equal(body.includes(secret), false);
  } finally {
    proc.kill("SIGTERM");
    await new Promise<void>((resolve) => { if (proc.exitCode !== null) resolve(); else { proc.once("exit", () => resolve()); setTimeout(resolve, 3000).unref(); } });
  }
});
