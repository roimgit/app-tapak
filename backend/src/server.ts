import { prisma } from "./config/prisma";
import { app } from "./app";

const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  const server = app.listen(PORT, () => {
    console.log(`🚀 [Tapak. Backend] Server aktif berjalan di http://localhost:${PORT}`);
    console.log(`📡 [Tapak. Backend] Mode: ${process.env.NODE_ENV || "development"}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`\n[Tapak. Backend] Menerima sinyal ${signal}, menutup koneksi server...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log("[Tapak. Backend] Koneksi database ditutup. Server berhenti.");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
}

export { app };
export default app;
