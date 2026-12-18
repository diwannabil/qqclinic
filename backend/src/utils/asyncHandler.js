// Membungkus handler async agar error diteruskan ke errorHandler terpusat.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
