import app from "./app.js";
import { env } from "./config/env.js";
import { checkDatabaseConnection, closeDatabase } from "./config/db.js";

const server = app.listen(env.port, () => {
  console.log(
    `[qqclinic] Backend berjalan di http://localhost:${env.port} (${env.nodeEnv})`,
  );
  void logDatabaseStatus();
});

// Menampilkan status koneksi database saat startup tanpa menggagalkan server,
// sehingga endpoint non-database (mis. health check) tetap dapat diuji.
async function logDatabaseStatus() {
  if (!env.databaseUrl) {
    console.warn(
      "[qqclinic] DATABASE_URL belum diatur — koneksi database dilewati.",
    );
    return;
  }

  try {
    const info = await checkDatabaseConnection();
    console.log(`[qqclinic] Terhubung ke PostgreSQL: ${info.database}`);
  } catch (error) {
    console.error(
      `[qqclinic] Gagal terhubung ke database: ${error.message}`,
    );
  }
}

// Penghentian server yang rapi agar koneksi tidak menggantung saat restart.
const shutdown = (signal) => {
  console.log(`[qqclinic] Menerima ${signal}, menghentikan server...`);

  server.close(async () => {
    await closeDatabase();
    console.log("[qqclinic] Server dihentikan.");
    process.exit(0);
  });

  // Batas waktu darurat bila koneksi tidak kunjung selesai.
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
