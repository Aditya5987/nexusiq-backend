

import { Router } from "express";

import {
  getEntraUsers,
} from "./entra.controller.js";

const router = Router();

router.get(
  "/:tenantId/:integrationId/users",
  getEntraUsers
);

export default router;
