import test from "node:test";
import assert from "node:assert/strict";
import { fetchRegCheck } from "../src/lib/vehicle-lookup/regcheck";
import { LookupError } from "../src/lib/vehicle-lookup/types";

const providerXml = () => `<Vehicle><vehicleJson>${JSON.stringify({ CarMake: { CurrentTextValue: "Ford" }, CarModel: { CurrentTextValue: "Fiesta" }, RegistrationYear: "2018", FuelType: { CurrentTextValue: "Petrol" } })}</vehicleJson></Vehicle>`;
const originalFetch = globalThis.fetch;
const origUser = process.env.REGCHECK_USERNAME;
const origUsers = process.env.REGCHECK_USERNAMES;
const reset = () => {
  globalThis.fetch = originalFetch;
  if (origUser === undefined) delete process.env.REGCHECK_USERNAME; else process.env.REGCHECK_USERNAME = origUser;
  if (origUsers === undefined) delete process.env.REGCHECK_USERNAMES; else process.env.REGCHECK_USERNAMES = origUsers;
};

test("single configured username succeeds and does not check credits on success", async () => {
  try {
    process.env.REGCHECK_USERNAME = "first-user"; delete process.env.REGCHECK_USERNAMES;
    let calls = 0;
    globalThis.fetch = async (input) => { calls++; const url = new URL(String(input)); assert.equal(url.searchParams.get("username"), "first-user"); return new Response(providerXml(), { status: 200 }); };
    const result = await fetchRegCheck("YY07XHH");
    assert.equal(result.make, "Ford"); assert.equal(calls, 1);
  } finally { reset(); }
});

test("on 500 with zero credits, explicit fallback account is tried once", async () => {
  try {
    process.env.REGCHECK_USERNAME = "first-user"; process.env.REGCHECK_USERNAMES = "second-user,first-user";
    const calls: string[] = [];
    globalThis.fetch = async (input) => {
      const url = new URL(String(input)); const u = url.searchParams.get("username"); calls.push(`${url.pathname}:${u}`);
      if (url.pathname.includes("getcredits")) return new Response("0", { status: 200 });
      return u === "first-user" ? new Response("provider detail", { status: 500 }) : new Response(providerXml(), { status: 200 });
    };
    assert.equal((await fetchRegCheck("YY07XHH")).make, "Ford");
    assert.deepEqual(calls, ["/api/reg.asmx/Check:first-user", "/ajax/getcredits.aspx:first-user", "/api/reg.asmx/Check:second-user"]);
  } finally { reset(); }
});

test("ambiguous 500 with unknown or positive balance does not falsely claim invalid plate or try another paid account", async () => {
  for (const balance of ["", "10", "service unavailable"]) {
    try {
      process.env.REGCHECK_USERNAME = "first-user"; process.env.REGCHECK_USERNAMES = "second-user";
      let lookupCalls = 0;
      globalThis.fetch = async (input) => {
        if (String(input).includes("getcredits")) return new Response(balance, { status: 200 });
        lookupCalls++; return new Response("sensitive upstream body", { status: 500 });
      };
      await assert.rejects(fetchRegCheck("YY07XHH"), (e: unknown) => e instanceof LookupError && e.code === "PROVIDER_REQUEST_FAILED" && !e.message.includes("registration"));
      assert.equal(lookupCalls, 1);
    } finally { reset(); }
  }
});

test("exhausted, rejected and rate-limited accounts produce distinct safe errors", async () => {
  for (const [status, credits, expected] of [[500, "0", "PROVIDER_CREDITS_EXHAUSTED"], [403, "", "PROVIDER_ACCOUNT_REJECTED"], [429, "", "PROVIDER_RATE_LIMITED"]] as const) {
    try {
      process.env.REGCHECK_USERNAME = "one"; delete process.env.REGCHECK_USERNAMES;
      globalThis.fetch = async (input) => String(input).includes("getcredits") ? new Response(credits) : new Response("secret", { status });
      await assert.rejects(fetchRegCheck("YY07XHH"), (e: unknown) => e instanceof LookupError && e.code === expected && !e.message.includes("secret"));
    } finally { reset(); }
  }
});

test("network errors are not retried against fallback accounts", async () => {
  try {
    process.env.REGCHECK_USERNAME = "one"; process.env.REGCHECK_USERNAMES = "two";
    let calls = 0; globalThis.fetch = async () => { calls++; throw new Error("sensitive url"); };
    await assert.rejects(fetchRegCheck("YY07XHH"), (e: unknown) => e instanceof LookupError && e.code === "PROVIDER_UNAVAILABLE");
    assert.equal(calls, 1);
  } finally { reset(); }
});
