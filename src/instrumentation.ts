/** Run a safe connection check once per Next.js Node server instance. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;

  // Load Node/MongoDB dependencies only in the Node server runtime.
  const { connectDatabase } = await import("./lib/vehicle-lookup/database");
  const { classifyDatabaseFailure } = await import("./lib/vehicle-lookup/diagnostics");
  const { LookupError } = await import("./lib/vehicle-lookup/types");

  console.log("[database] Checking MongoDB connection...");
  try {
    const db = await connectDatabase();
    // Do not print URI, host, credentials, queries, or a specially crafted name.
    const name = /^[A-Za-z0-9_-]{1,64}$/.test(db.databaseName) ? db.databaseName : "configured database";
    console.log(`[database] Connected to MongoDB. Database: ${name}`);
  } catch (error) {
    // Keep the website available and allow the next lookup to retry the connection.
    const code = error instanceof LookupError ? error.code : classifyDatabaseFailure(error);
    console.error(`[database] Connection failed. Code: ${code}`);
  }
}
