import mysql, { type Pool } from "mysql2/promise";

const globalForDb = globalThis as typeof globalThis & { ecashPool?: Pool };

export const db =
  globalForDb.ecashPool ??
  mysql.createPool({
    host: process.env.ECASH_DB_HOST ?? "127.0.0.1",
    port: Number(process.env.ECASH_DB_PORT ?? 3306),
    user: process.env.ECASH_DB_USER ?? "root",
    password: process.env.ECASH_DB_PASSWORD ?? "",
    database: process.env.ECASH_DB_NAME ?? "ecash",
    charset: "utf8mb4",
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.ecashPool = db;
}
