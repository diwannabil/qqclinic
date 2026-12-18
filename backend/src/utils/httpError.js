export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    if (details !== undefined) this.details = details;
  }
}

export function badRequest(message = "Permintaan tidak valid.", details) {
  return new HttpError(400, message, details);
}
export function unauthorized(message = "Autentikasi diperlukan.") {
  return new HttpError(401, message);
}
export function forbidden(message = "Anda tidak memiliki akses ke sumber daya ini.") {
  return new HttpError(403, message);
}
export function notFound(message = "Data tidak ditemukan.") {
  return new HttpError(404, message);
}
export function conflict(message = "Terjadi konflik data.") {
  return new HttpError(409, message);
}
