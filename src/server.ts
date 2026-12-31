

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { cosmosDatabase } from "./config/cosmos.js";
import identitiesRoutes from "./modules/identities/identities.routes.js";
import integrationsRoutes from "./modules/integrations/integrations.routes.js";
import entraRoutes from "./modules/entra/entra.routes.js";
import storageRoutes from "./modules/storage/storage.routes.js";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);

app.use(express.json());
app.use("/api/identities", identitiesRoutes);
app.use("/api/integrations", integrationsRoutes);
app.use("/api/entra", entraRoutes);
app.use("/api/storage", storageRoutes);


app.get("/api/health/cosmos", async (_req, res) => {
  try {
    const { resource } = await cosmosDatabase.read();

    res.status(200).json({
      success: true,
      database: resource?.id,
      status: "connected",
    });
  } catch (error) {
    console.error("Cosmos DB connection failed:", error);

    res.status(500).json({
      success: false,
      status: "disconnected",
      message: "Cosmos DB connection failed",
    });
  }
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    service: "NexusIQ Backend API",
    status: "healthy",
    timestamp: new Date().toISOString(),
  });
});

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to NexusIQ Backend API",
    version: "1.0.0",
  });
});

app.listen(PORT, () => {
  console.log(`NexusIQ API running at http://localhost:${PORT}`);
});
