import test from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { connectDatabase } from "../src/lib/vehicle-lookup/database";
import { LookupError } from "../src/lib/vehicle-lookup/types";

test("connection accepts a Cuvva-style URI with no database name and defaults to test", async () => {
  const oldUri = process.env.MONGODB_URI;
  const server = await MongoMemoryServer.create();
  try {
    delete process.env.MONGODB_URI;
    await assert.rejects(connectDatabase(), (error: unknown) => error instanceof LookupError && error.code === "DATABASE_NOT_CONFIGURED");
    process.env.MONGODB_URI = server.getUri().replace(/\/$/, "") + "/";
    const db = await connectDatabase();
    assert.equal(db.databaseName, "test");
    await db.collection("vehicles").insertOne({ registration: "TEST123" });
    assert.ok(await db.collection("vehicles").findOne({ registration: "TEST123" }));

    await mongoose.disconnect();
    const globalCache = globalThis as typeof globalThis & { goShortyMongo?: { promise?: Promise<typeof mongoose> } };
    if (globalCache.goShortyMongo) globalCache.goShortyMongo.promise = undefined;
    process.env.MONGODB_URI = server.getUri("other_test");
    const namedDb = await connectDatabase();
    assert.equal(namedDb.databaseName, "other_test");
  } finally {
    await mongoose.disconnect();
    await server.stop();
    if (oldUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = oldUri;
  }
});
