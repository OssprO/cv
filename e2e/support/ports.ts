// Not the development ports (1337, 5137), so the suite can run beside `pnpm dev`.
export const API_PORT = 1339;
export const WEB_PORT = 5139;

export const API_URL = `http://127.0.0.1:${String(API_PORT)}`;
export const BASE_URL = `http://127.0.0.1:${String(WEB_PORT)}`;

/** The one origin the test API lets browsers call it from (CORS_ORIGINS). */
export const ALLOWED_ORIGIN = 'https://allowed.example';
