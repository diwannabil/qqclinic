import fs from "node:fs/promises";
import { getPool, closeDatabase } from "../config/db.js";

// Utilitas kecil: node src/scripts/run-sql.js <file.sql>
const file = process.argv[2];
if (!file) {
  console.error("Pemakaian: node src/scripts/run-sql.js <file.sql>");
  process.exit(1);
}

try {
  const sql = await fs.readFile(file, "utf8");
  await getPool().query(sql);
  console.log("[qqclinic] SQL berhasil dijalankan:", file);
} catch (error) {
  console.error("[qqclinic] Gagal menjalankan SQL:", error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
