

import { Request, Response } from "express";
import {
  uploadJson,
  downloadJson,
} from "../../services/blobStorage.service.js";

const CONTAINER_NAME = "nexusiq-metadata";

export async function testBlobUpload(
  req: Request,
  res: Response
) {
  try {
    const sampleData = {
      project: "NexusIQ",
      service: "Azure Blob Storage",
      type: "metadata",
      message: "First JSON upload successful",
      createdAt: new Date().toISOString(),
    };

    const blobName = `test/metadata-${Date.now()}.json`;

    const blobUrl = await uploadJson(
      CONTAINER_NAME,
      blobName,
      sampleData
    );

    res.status(201).json({
      success: true,
      message: "JSON uploaded successfully",
      blobName,
      blobUrl,
    });
  } catch (error) {
    console.error("Blob upload failed:", error);

    res.status(500).json({
      success: false,
      message: "Blob upload failed",
    });
  }
}

export async function testBlobDownload(
  req: Request,
  res: Response
) {
  try {
    const blobName = String(req.query.blobName || "");
        if (!blobName) {
        return res.status(400).json({
            success: false,
            message: "blobName query parameter is required",
        });
        }

    const data = await downloadJson(
      CONTAINER_NAME,
      blobName
    );

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Blob download failed:", error);

    res.status(500).json({
      success: false,
      message: "Blob download failed",
    });
  }
}
