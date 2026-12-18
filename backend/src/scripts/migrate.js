import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getPool, closeDatabase } from "../config/db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, "../../../database/schema.sql");

async function main() {
  const sql = await fs.readFile(schemaPath, "utf8");
  const pool = getPool();
  console.log("[qqclinic] Menjalankan migrasi schema:", schemaPath);
  await pool.query(sql);
  console.log("[qqclinic] Migrasi schema selesai. Tabel siap digunakan.");
}

try {
  await main();
} catch (error) {
  console.error("[qqclinic] Migrasi schema gagal:", error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
