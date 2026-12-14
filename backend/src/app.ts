import cors from "cors";
import express from "express";
import { prisma } from "./db.js";
import { apiRouter, errorHandler, notFound } from "./routes.js";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Liveness + DB connectivity check.
  app.get("/api/health", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ok", db: "up" });
    } catch {
      res.status(503).json({ status: "degraded", db: "down" });
    }
  });

  app.use("/api", apiRouter());
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
