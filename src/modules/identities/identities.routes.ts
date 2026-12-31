

import { Router } from "express";

import {
  getIdentities,
  getIdentity,
  addIdentity,
  removeIdentity,
  editIdentity
} from "./identities.controller.js";

const router = Router();

router.get("/", getIdentities);
router.get("/:provider/:id", getIdentity);
router.post("/", addIdentity);
router.put("/:provider/:id", editIdentity);
router.delete("/:provider/:id", removeIdentity);


export default router;
