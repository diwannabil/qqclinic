import { checkDatabaseConnection, closeDatabase } from "../config/db.js";

// Utilitas verifikasi koneksi: `npm run db:check`
try {
  const info = await checkDatabaseConnection();
  console.log("[qqclinic] Koneksi database berhasil.");
  console.log(`  database : ${info.database}`);
  console.log(`  user     : ${info.user}`);
  console.log(`  versi    : ${info.version.split(" ").slice(0, 2).join(" ")}`);
} catch (error) {
  console.error("[qqclinic] Koneksi database gagal:", error.message);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
