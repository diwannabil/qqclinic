// Vercel Serverless Function entrypoint (Subbab 8.3).
// Membungkus Express app backend agar bisa berjalan di Vercel.
import app from "../backend/src/app.js";

export default function handler(req, res) {
  return app(req, res);
}
