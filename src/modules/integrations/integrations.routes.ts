

import { Router } from "express";

import {
  getIntegrations,
  getIntegration,
  addIntegration,
  editIntegration,
  removeIntegration,
} from "./integrations.controller.js";

const router = Router();

router.get("/", getIntegrations);
router.get("/:tenantId/:id", getIntegration);
router.post("/", addIntegration);
router.put("/:tenantId/:id", editIntegration);
router.delete("/:tenantId/:id", removeIntegration);

export default router;
