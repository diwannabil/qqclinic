import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPool, closeDatabase } from "../config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.resolve(__dirname, "../../../database/seed.sql");

async function main() {
  const sql = await fs.readFile(seedPath, "utf8");
  const pool = getPool();
  console.log("[qqclinic] Menjalankan seeder data awal:", seedPath);
  await pool.query(sql);
  console.log("[qqclinic] Seeder selesai. Data dummy siap digunakan.");
}

try {
  await main();
} catch (error) {
  console.error("[qqclinic] Seeder gagal:", error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
