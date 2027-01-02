import { createApp } from "./app.js";
import { createPool } from "./db.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is required (see backend/.env.example)");
  process.exit(1);
}
const taxIdPepper = process.env.TAX_ID_PEPPER;
if (!taxIdPepper || taxIdPepper.length < 16 || taxIdPepper.includes("CHANGE_ME")) {
  console.error("TAX_ID_PEPPER must be set to a random value of at least 16 characters");
  process.exit(1);
}

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "127.0.0.1";
const pool = createPool(databaseUrl);
const server = createApp({
  pool,
  taxIdPepper,
  sessionHours: Number(process.env.SESSION_HOURS ?? 12),
  corsOrigins: (process.env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
});

server.listen(port, host, () => {
  console.log(`SANDI pilot API listening on http://${host}:${port} (health: /health)`);
  console.log("Pilot only: no ZATCA/ETA connection. Do not expose publicly without HTTPS + backup drill.");
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void pool.end().finally(() => process.exit(0));
    });
  });
}
