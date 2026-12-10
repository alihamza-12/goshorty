import test from "node:test";
import assert from "node:assert/strict";
import { classifyDatabaseFailure } from "../src/lib/vehicle-lookup/diagnostics";

test("MongoDB diagnostics return safe categories without secrets", () => {
  assert.equal(classifyDatabaseFailure({ code: 18, message: "secret password" }), "MONGO_AUTH");
  assert.equal(classifyDatabaseFailure({ code: 13 }), "MONGO_PERMISSION");
  assert.equal(classifyDatabaseFailure({ code: 8000 }), "MONGO_AUTH");
  assert.equal(classifyDatabaseFailure({ name: "MongooseServerSelectionError" }), "MONGO_CONNECTION");
  assert.equal(classifyDatabaseFailure({ name: "MongoParseError", message: "mongodb://secret" }), "MONGO_URI");
  assert.equal(classifyDatabaseFailure({ cause: { code: "ENOTFOUND" } }), "MONGO_DNS");
  assert.equal(classifyDatabaseFailure({ reason: { servers: new Map([["sensitive-host", { error: { code: "ECONNREFUSED" } }]]) } }), "MONGO_NETWORK");
  assert.equal(classifyDatabaseFailure({ reason: { servers: new Map([["sensitive-host", { error: { code: 18 } }]]) } }), "MONGO_AUTH");
  assert.equal(classifyDatabaseFailure({ code: "CERT_HAS_EXPIRED" }), "MONGO_TLS");
  assert.equal(classifyDatabaseFailure(new Error("mongodb://secret")), "MONGO_UNKNOWN");
});
