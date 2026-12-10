import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { MongoMemoryServer } from "mongodb-memory-server";

async function port(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer(); s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const address = s.address();
      if (!address || typeof address === "string") return reject(new Error("No port"));
      const n = address.port; s.close(() => resolve(n));
    });
  });
}

async function startAndInspect(uri: string, expected: RegExp, secret?: string) {
  const p = await port();
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(p), "--hostname", "127.0.0.1"], {
    cwd: process.cwd(), env: { ...process.env, MONGODB_URI: uri }, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (v) => { output += v; });
  child.stderr.on("data", (v) => { output += v; });
  try {
    const start = Date.now();
    while (!output.includes("Ready") || !expected.test(output)) {
      if (child.exitCode !== null || Date.now() - start > 25_000) throw new Error(`Expected startup status missing. Output: ${output}`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.match(output, /\[database\] Checking MongoDB connection/);
    assert.match(output, expected);
    if (secret) assert.equal(output.includes(secret), false);
    const res = await fetch(`http://127.0.0.1:${p}/`);
    assert.equal(res.status, 200);
  } finally {
    child.kill("SIGTERM");
    await new Promise<void>((resolve) => { if (child.exitCode !== null) resolve(); else { child.once("exit", () => resolve()); setTimeout(resolve, 3000).unref(); } });
  }
}

test("startup reports successful MongoDB connection without an HTTP request", { timeout: 40_000 }, async () => {
  const mongo = await MongoMemoryServer.create({ instance: { dbName: "startup_test" } });
  try { await startAndInspect(mongo.getUri("startup_test"), /\[database\] Connected to MongoDB\. Database: startup_test/); }
  finally { await mongo.stop(); }
});

test("startup reports a missing configuration and leaves the website available", { timeout: 40_000 }, async () => {
  await startAndInspect("", /\[database\] Connection failed\. Code: DATABASE_NOT_CONFIGURED/);
});

test("startup reports a failed connection without logging credentials", { timeout: 40_000 }, async () => {
  const deadPort = await port();
  const secret = "never-log-startup-test-password";
  await startAndInspect(`mongodb://tester:${secret}@127.0.0.1:${deadPort}/test`, /\[database\] Connection failed\. Code: MONGO_(NETWORK|CONNECTION|UNKNOWN)/, secret);
});
