import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "./prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
    // Registering the seed here is what lets `prisma migrate reset` (npm run
    // db:reset) leave a usable database behind. Without this the reset replays
    // every migration and stops, leaving no accounts to sign in with.
    seed: "tsx prisma/seed.ts",
  },

  datasource: {
    // Prisma CLI operations (migrations, introspection, and Studio) must use
    // Neon's direct endpoint. Fail fast if DIRECT_URL is missing instead of
    // silently routing schema operations through the pooled runtime endpoint.
    url: env("DIRECT_URL"),
  },
});
