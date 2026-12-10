import "server-only";
import mongoose from "mongoose";
import { LookupError } from "./types";

type ConnectionCache = { promise?: Promise<typeof mongoose> };
const globalForMongo = globalThis as typeof globalThis & { goShortyMongo?: ConnectionCache };
const cache = globalForMongo.goShortyMongo ?? (globalForMongo.goShortyMongo = {});

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  // Match Cuvva's mongoose.connect behavior: without a database name the
  // MongoDB driver selects its default `test` database. Explicit names are
  // still honored, and the caller must ensure the target is non-production.
  if (!uri || !/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    throw new LookupError("Vehicle lookup is not configured. Please contact support.", 503, "DATABASE_NOT_CONFIGURED");
  }
  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { autoIndex: false, maxPoolSize: 10, serverSelectionTimeoutMS: 8000 }).catch((error) => {
      cache.promise = undefined;
      throw error;
    });
  }
  const connection = await cache.promise;
  if (!connection.connection.db) throw new LookupError("Vehicle lookup is temporarily unavailable.", 503, "DATABASE_UNAVAILABLE");
  return connection.connection.db;
}
