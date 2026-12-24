const { Pool } = require("pg");
require("dotenv").config();

function shouldUseSsl(connectionString) {
  if (String(process.env.DB_SSL || "").toLowerCase() === "true") return true;
  if (String(process.env.DB_SSL || "").toLowerCase() === "false") return false;
  if (!connectionString) return false;
  return /sslmode=require|sslmode=verify-full|neon\.tech|supabase\.co|render\.com/i.test(
    connectionString,
  );
}

function buildPoolConfig() {
  const databaseUrl = (process.env.DATABASE_URL || "").trim();
  const shared = {
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    max: 10,
  };

  if (databaseUrl) {
    return {
      ...shared,
      connectionString: databaseUrl,
      ssl: shouldUseSsl(databaseUrl) ? { rejectUnauthorized: true } : undefined,
    };
  }

  return {
    ...shared,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl:
      String(process.env.DB_SSL || "").toLowerCase() === "true"
        ? { rejectUnauthorized: true }
        : undefined,
  };
}

const pool = new Pool(buildPoolConfig());

module.exports = pool;
