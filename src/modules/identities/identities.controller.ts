
import type { Request, Response } from "express";

import {
  getAllIdentities,
  getIdentityById,
  createIdentity,
  deleteIdentity,
  updateIdentity
} from "./identities.service.js";

import type { Identity } from "./identities.service.js";

export async function getIdentities(
  _req: Request,
  res: Response
) {
  try {
    const identities = await getAllIdentities();

    return res.status(200).json({
      success: true,
      count: identities.length,
      data: identities,
    });
  } catch (error) {
    console.error("Get identities error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch identities",
    });
  }
}

export async function getIdentity(
  req: Request,
  res: Response
) {
  try {
    // const { id, provider } = req.params;
    const id = String(req.params.id);
    const provider = String(req.params.provider);

    if (provider !== "entra" && provider !== "okta") {
      return res.status(400).json({
        success: false,
        message: "Provider must be entra or okta",
      });
    }

    const identity = await getIdentityById(
      id,
      provider as Identity["provider"]
    );

    if (!identity) {
      return res.status(404).json({
        success: false,
        message: "Identity not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: identity,
    });
  } catch (error) {
    console.error("Get identity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch identity",
    });
  }
}

export async function addIdentity(
  req: Request,
  res: Response
) {
  try {
    const {
      id,
      provider,
      tenantId,
      displayName,
      email,
      status,
      riskLevel,
    } = req.body;

    if (
      !id ||
      !provider ||
      !tenantId ||
      !displayName ||
      !email ||
      !status ||
      !riskLevel
    ) {
      return res.status(400).json({
        success: false,
        message: "All identity fields are required",
      });
    }

    if (provider !== "entra" && provider !== "okta") {
      return res.status(400).json({
        success: false,
        message: "Provider must be entra or okta",
      });
    }

    const identity = await createIdentity({
      id,
      provider,
      tenantId,
      displayName,
      email,
      status,
      riskLevel,
    });

    return res.status(201).json({
      success: true,
      message: "Identity created successfully",
      data: identity,
    });
  } catch (error) {
    console.error("Create identity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create identity",
    });
  }
}

export async function removeIdentity(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const provider = String(req.params.provider);

    if (provider !== "entra" && provider !== "okta") {
      return res.status(400).json({
        success: false,
        message: "Provider must be entra or okta",
      });
    }

    const deleted = await deleteIdentity(
      id,
      provider as Identity["provider"]
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Identity not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Identity deleted successfully",
    });
  } catch (error) {
    console.error("Delete identity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete identity",
    });
  }
}


export async function editIdentity(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const provider = String(req.params.provider);

    if (provider !== "entra" && provider !== "okta") {
      return res.status(400).json({
        success: false,
        message: "Provider must be entra or okta",
      });
    }

    const {
      displayName,
      email,
      status,
      riskLevel,
    } = req.body;

    const allowedUpdates = {
      displayName,
      email,
      status,
      riskLevel,
    };

    const updates = Object.fromEntries(
      Object.entries(allowedUpdates).filter(
        ([, value]) => value !== undefined
      )
    );

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid field is required",
      });
    }

    if (
      status !== undefined &&
      !["active", "disabled"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    if (
      riskLevel !== undefined &&
      !["low", "medium", "high", "critical"].includes(riskLevel)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid risk level",
      });
    }

    const identity = await updateIdentity(
      id,
      provider as Identity["provider"],
      updates
    );

    if (!identity) {
      return res.status(404).json({
        success: false,
        message: "Identity not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Identity updated successfully",
      data: identity,
    });
  } catch (error) {
    console.error("Update identity error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update identity",
    });
  }
}

