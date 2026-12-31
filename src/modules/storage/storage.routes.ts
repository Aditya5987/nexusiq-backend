
import { Router } from "express";
import {
  testBlobUpload,
  testBlobDownload,
} from "./storage.controller.js";

const router = Router();

router.post("/test-upload", testBlobUpload);
router.get("/test-download", testBlobDownload);

export default router;
