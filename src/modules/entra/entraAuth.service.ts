
import {
  getIntegrationById,
} from "../integrations/integrations.service.js";

import {
  getKeyVaultSecret,
} from "../../services/keyVault.service.js";

interface EntraTokenResponse {
  token_type: string;
  expires_in: number;
  access_token: string;
}

export async function getEntraAccessToken(
  integrationId: string,
  tenantId: string
): Promise<EntraTokenResponse> {

  // 1. Get Entra configuration from Cosmos DB
  const integration = await getIntegrationById(
    integrationId,
    tenantId
  );

  if (!integration) {
    throw new Error("Entra integration not found");
  }

  if (integration.provider !== "entra") {
    throw new Error("Integration provider must be Entra");
  }

  const {
    directoryTenantId,
    clientId,
    secretName,
  } = integration;

  if (!directoryTenantId || !clientId || !secretName) {
    throw new Error("Entra integration configuration is incomplete");
  }

  // 2. Retrieve client secret from Azure Key Vault
  const clientSecret = await getKeyVaultSecret(secretName);

  // 3. Request Microsoft Graph access token
  const tokenUrl =
    `https://login.microsoftonline.com/${encodeURIComponent(directoryTenantId)}/oauth2/v2.0/token`;

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    scope: "https://graph.microsoft.com/.default",
    grant_type: "client_credentials",
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  if (!response.ok) {
    // Avoid logging request body or client secret.
    throw new Error(
      `Microsoft Entra authentication failed with HTTP ${response.status}`
    );
  }

  const tokenData =
    (await response.json()) as EntraTokenResponse;

  if (!tokenData.access_token) {
    throw new Error("Microsoft Entra did not return an access token");
  }

  return tokenData;
}
