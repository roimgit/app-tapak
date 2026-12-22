import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

dotenv.config();

import listingsRouter from "./modules/listings/listings.routes";
import authRouter from "./modules/auth/auth.routes";
import propertiesRouter from "./modules/properties/properties.routes";
import { prisma } from "./config/prisma";

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Middlewares
app.use(helmet());

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
  : ["http://localhost:5173", "http://localhost:3000", "https://tapak-three.vercel.app"];

app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (seperti Postman, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked for origin: ${origin}`));
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health Check Endpoint
app.get("/health", async (_req: Request, res: Response) => {
  try {
    // Verifikasi koneksi database aktif
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: "healthy",
      service: "tapak-backend-api",
      timestamp: new Date().toISOString(),
      database: "connected",
    });
  } catch {
    res.status(503).json({
      status: "degraded",
      service: "tapak-backend-api",
      timestamp: new Date().toISOString(),
      database: "disconnected",
    });
  }
});

// Mount Routes (Dukungan penuh untuk rute legacy /api/... dan rute versioned /api/v1/...)
app.use("/api/v1/listings", listingsRouter);
app.use("/api/listings", listingsRouter);

app.use("/api/v1/auth", authRouter);
app.use("/api/auth", authRouter);

app.use("/api/v1/properties", propertiesRouter);
app.use("/api/properties", propertiesRouter);

// 404 Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Endpoint API tidak ditemukan.",
  });
});

// Global Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[ServerError]", err);
  const statusCode =
    typeof err?.status === "number"
      ? err.status
      : typeof err?.statusCode === "number"
        ? err.statusCode
        : 500;
  const safeMessage =
    statusCode >= 500
      ? "Terjadi kesalahan internal pada server backend."
      : err?.message || "Permintaan tidak dapat diproses.";

  res.status(statusCode).json({
    success: false,
    error: safeMessage,
  });
});

// Start Server
const server = app.listen(PORT, () => {
  console.log(`🚀 [Tapak. Backend] Server aktif berjalan di http://localhost:${PORT}`);
  console.log(`📡 [Tapak. Backend] Mode: ${process.env.NODE_ENV || "development"}`);
});

// Graceful Shutdown
async function gracefulShutdown(signal: string) {
  console.log(`\n[Tapak. Backend] Menerima sinyal ${signal}, menutup koneksi server...`);
  server.close(async () => {
    await prisma.$disconnect();
    console.log("[Tapak. Backend] Koneksi database ditutup. Server berhenti.");
    process.exit(0);
  });
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

export default app;
