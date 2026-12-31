
import type { Request, Response } from "express";

import { discoverEntraUsers } from "./entraUsers.service.js";

import {
  syncEntraIdentities,
} from "../identities/identities.service.js";

export async function getEntraUsers(
  req: Request,
  res: Response
) {
  try {
    const integrationId = String(req.params.integrationId);
    const tenantId = String(req.params.tenantId);

    if (!integrationId || !tenantId) {
      return res.status(400).json({
        success: false,
        message: "Integration ID and tenant ID are required",
      });
    }

    // 1. Discover users from Microsoft Graph
    const users = await discoverEntraUsers(
      integrationId,
      tenantId
    );

    // 2. Synchronize discovered users into Cosmos DB
    const syncResult = await syncEntraIdentities(
        users.map((user) => ({
            id: user.id,
            tenantId,
            displayName: user.displayName,
            userPrincipalName: user.userPrincipalName,
            mail: user.mail,
            accountEnabled: user.accountEnabled,
        })),
        tenantId
        );

    // 3. Return discovery and synchronization summary
    return res.status(200).json({
      success: true,
      message: "Entra user discovery and synchronization completed",
      discovery: {
        totalUsers: users.length,
      },
      synchronization: syncResult,
      data: users,
    });

  } catch (error: any) {
    console.error(
      "Entra user discovery error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to discover and synchronize Entra users",
    });
  }
}
