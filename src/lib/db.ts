import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

/**
 * DATABASE_URL must use the provider's pooled PostgreSQL endpoint in
 * serverless deployments. Use DIRECT_URL only for Prisma migrations.
 *
 * Keep the per-instance pool deliberately small: Vercel can run many
 * instances concurrently, and each instance owns its own pool.
 */
const POOL_MAX = Math.max(1, Number.parseInt(process.env.DB_POOL_MAX ?? "1", 10) || 1);
const POOL_IDLE_TIMEOUT_MS = 5_000;
const POOL_CONNECTION_TIMEOUT_MS = 10_000;

type PrismaGlobals = typeof globalThis & {
    prisma?: PrismaClient;
    pgPool?: Pool;
};

const globalForPrisma = globalThis as PrismaGlobals;

function createPool(): Pool {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL must be set");
    }

    const pool = new Pool({
        connectionString,
        max: POOL_MAX,
        min: 0,
        idleTimeoutMillis: POOL_IDLE_TIMEOUT_MS,
        connectionTimeoutMillis: POOL_CONNECTION_TIMEOUT_MS,
        allowExitOnIdle: true,
        maxLifetimeSeconds: 300,
        keepAlive: true,
        keepAliveInitialDelayMillis: 10_000,
    });

    // A transient idle-socket failure should be logged, not become an
    // unhandled EventEmitter error that can terminate a server process.
    pool.on("error", (error) => {
        console.error("[db] idle PostgreSQL client error:", error);
    });

    return pool;
}

const pool = globalForPrisma.pgPool ?? createPool();
globalForPrisma.pgPool = pool;

const adapter = new PrismaPg(pool);

export const db =
    globalForPrisma.prisma ??
    new PrismaClient({
        adapter,
        log: ["error", "warn"],
        errorFormat: "pretty",
    });

// Reuse the Prisma client in every environment. This prevents hot reloads
// and warm serverless invocations from creating unnecessary pools/clients.
globalForPrisma.prisma = db;
