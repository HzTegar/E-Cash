import mysql, { type Pool } from "mysql2/promise";

const isProduction = process.env.NODE_ENV === "production";

function loadConfig() {
  const host = process.env.ECASH_DB_HOST;
  const user = process.env.ECASH_DB_USER;
  const database = process.env.ECASH_DB_NAME;

  // Di produksi, jangan pernah diam-diam jatuh ke localhost/root/ecash.
  if (isProduction && (!host || !user || !database)) {
    throw new Error(
      "Konfigurasi database produksi belum lengkap. Set ECASH_DB_HOST, ECASH_DB_PORT, ECASH_DB_USER, ECASH_DB_PASSWORD, dan ECASH_DB_NAME di environment hosting.",
    );
  }

  const useSsl = process.env.ECASH_DB_SSL === "true";

  return {
    host: host ?? "127.0.0.1",
    port: Number(process.env.ECASH_DB_PORT ?? 3306),
    user: user ?? "root",
    password: process.env.ECASH_DB_PASSWORD ?? "",
    database: database ?? "ecash",
    charset: "utf8mb4",
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    connectTimeout: 10000,
    // SSL disarankan untuk DB hosting (mis. PlanetScale/Railway/Aiven/MySQL cloud).
    ssl: useSsl ? { rejectUnauthorized: true } : undefined,
    // Hanya untuk MySQL 8 lokal tanpa TLS; jangan aktifkan di produksi.
    allowPublicKeyRetrieval: !isProduction && !useSsl,
  };
}

const globalForDb = globalThis as typeof globalThis & { ecashPool?: Pool };

export const db = globalForDb.ecashPool ?? mysql.createPool(loadConfig());
globalForDb.ecashPool = db;
