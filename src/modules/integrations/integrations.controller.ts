
import type { Request, Response } from "express";

import {
  getAllIntegrations,
  getIntegrationById,
  createIntegration,
  updateIntegration,
  deleteIntegration,
  type IntegrationProvider,
  type IntegrationStatus,
  type CreateIntegrationInput,
  type UpdateIntegrationInput,
} from "./integrations.service.js";
import { setKeyVaultSecret } from "../../services/keyVault.service.js";

const validProviders: IntegrationProvider[] = ["entra", "okta"];

const validStatuses: IntegrationStatus[] = [
  "connected",
  "disconnected",
  "error",
];

export async function getIntegrations(
  _req: Request,
  res: Response
) {
  try {
    const integrations = await getAllIntegrations();

    return res.status(200).json({
      success: true,
      count: integrations.length,
      data: integrations,
    });
  } catch (error) {
    console.error("Get integrations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve integrations",
    });
  }
}

export async function getIntegration(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const tenantId = String(req.params.tenantId);

    if (!id || !tenantId) {
      return res.status(400).json({
        success: false,
        message: "Integration ID and tenant ID are required",
      });
    }

    const integration = await getIntegrationById(id, tenantId);

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: "Integration not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: integration,
    });
  } catch (error) {
    console.error("Get integration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve integration",
    });
  }
}


export async function addIntegration(
  req: Request,
  res: Response
) {
  let generatedSecretName: string | undefined;
  let secretWasStored = false;

  try {
    const {
      id,
      provider,
      tenantId,
      displayName,
      directoryTenantId,
      clientId,
      clientSecret,
    } = req.body;

    if (
      !id ||
      !provider ||
      !tenantId ||
      !displayName
    ) {
      return res.status(400).json({
        success: false,
        message:
          "ID, provider, tenant ID and display name are required",
      });
    }

    if (!validProviders.includes(provider)) {
      return res.status(400).json({
        success: false,
        message: "Provider must be entra or okta",
      });
    }

    if (
      typeof id !== "string" ||
      typeof tenantId !== "string" ||
      typeof displayName !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid integration field types",
      });
    }

    if (
      provider === "entra" &&
      (
        typeof directoryTenantId !== "string" ||
        !directoryTenantId.trim() ||
        typeof clientId !== "string" ||
        !clientId.trim() ||
        typeof clientSecret !== "string" ||
        !clientSecret.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Entra requires directoryTenantId, clientId and clientSecret",
      });
    }

    if (
      provider === "okta"
    ) {
      return res.status(400).json({
        success: false,
        message: "Okta credential flow is not implemented yet",
      });
    }

    const cleanId = id.trim();
    const cleanTenantId = tenantId.trim();

    // Generate a Key Vault-compatible secret name.
    const safeId = cleanId
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    generatedSecretName =
      `nexusiq-entra-${safeId}-client-secret`;

    // Store the actual secret in Azure Key Vault.
    await setKeyVaultSecret(
      generatedSecretName,
      clientSecret
    );

    secretWasStored = true;

    // Store only the secret reference in Cosmos DB.
    const integration = await createIntegration({
      id: cleanId,
      provider,
      tenantId: cleanTenantId,
      displayName: displayName.trim(),
      status: "disconnected",
      directoryTenantId: directoryTenantId.trim(),
      clientId: clientId.trim(),
      secretName: generatedSecretName,
    });

    // Never return the secret reference or actual secret to frontend.
    const {
      secretName: _secretName,
      ...safeIntegration
    } = integration;

    return res.status(201).json({
      success: true,
      message: "Integration created successfully",
      data: safeIntegration,
    });

  } catch (error: any) {
    console.error(
      "Create integration error:",
      error.message
    );

    // Compensate if Cosmos DB creation fails after Key Vault write.
    if (secretWasStored && generatedSecretName) {
      try {
        const { deleteKeyVaultSecret } =
          await import("../../services/keyVault.service.js");

        await deleteKeyVaultSecret(generatedSecretName);
      } catch (cleanupError: any) {
        console.error(
          "Key Vault cleanup failed:",
          cleanupError.message
        );
      }
    }

    if (error.code === 409) {
      return res.status(409).json({
        success: false,
        message: "Integration already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create integration",
    });
  }
}

export async function editIntegration(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const tenantId = String(req.params.tenantId);

    const {
      displayName,
      status,
      directoryTenantId,
      clientId,
      secretName,
    } = req.body as UpdateIntegrationInput;

    if (
      displayName === undefined &&
      status === undefined &&
      directoryTenantId === undefined &&
      clientId === undefined &&
      secretName === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one field is required",
      });
    }

    const stringFields = {
      displayName,
      directoryTenantId,
      clientId,
      secretName,
    };

    for (const [field, value] of Object.entries(stringFields)) {
      if (
        value !== undefined &&
        (typeof value !== "string" || !value.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} must be a non-empty string`,
        });
      }
    }

    if (
      status !== undefined &&
      !validStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid integration status",
      });
    }

    const updates: UpdateIntegrationInput = {};

    if (displayName !== undefined) {
      updates.displayName = displayName.trim();
    }

    if (status !== undefined) {
      updates.status = status;
    }

    if (directoryTenantId !== undefined) {
      updates.directoryTenantId = directoryTenantId.trim();
    }

    if (clientId !== undefined) {
      updates.clientId = clientId.trim();
    }

    if (secretName !== undefined) {
      updates.secretName = secretName.trim();
    }

    const integration = await updateIntegration(
      id,
      tenantId,
      updates
    );

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: "Integration not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Integration updated successfully",
      data: integration,
    });
  } catch (error) {
    console.error("Update integration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update integration",
    });
  }
}

export async function removeIntegration(
  req: Request,
  res: Response
) {
  try {
    const id = String(req.params.id);
    const tenantId = String(req.params.tenantId);

    const deleted = await deleteIntegration(id, tenantId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Integration not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Integration deleted successfully",
    });
  } catch (error) {
    console.error("Delete integration error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete integration",
    });
  }
}
