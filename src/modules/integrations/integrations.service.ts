
import { integrationsContainer } from "../../config/cosmos.js";

export type IntegrationProvider = "entra" | "okta";

export type IntegrationStatus =
  | "connected"
  | "disconnected"
  | "error";

export interface Integration {
  id: string;
  provider: IntegrationProvider;

  // NexusIQ tenant / Cosmos DB partition key
  tenantId: string;

  displayName: string;
  status: IntegrationStatus;

  // External identity provider configuration
  directoryTenantId?: string;
  clientId?: string;
  secretName?: string;

  createdAt: string;
  updatedAt: string;
}

export interface CreateIntegrationInput {
  id: string;
  provider: IntegrationProvider;
  tenantId: string;
  displayName: string;
  status?: IntegrationStatus;

  directoryTenantId?: string;
  clientId?: string;
  secretName?: string;
}

export type UpdateIntegrationInput = Partial<
  Pick<
    Integration,
    | "displayName"
    | "status"
    | "directoryTenantId"
    | "clientId"
    | "secretName"
  >
>;

export async function getAllIntegrations(): Promise<Integration[]> {
  const { resources } = await integrationsContainer.items
    .query<Integration>("SELECT * FROM c")
    .fetchAll();

  return resources;
}

export async function getIntegrationById(
  id: string,
  tenantId: string
): Promise<Integration | null> {
  try {
    const { resource } = await integrationsContainer
      .item(id, tenantId)
      .read<Integration>();

    return resource ?? null;
  } catch (error: any) {
    if (error.code === 404) {
      return null;
    }

    throw error;
  }
}

export async function createIntegration(
  input: CreateIntegrationInput
): Promise<Integration> {
  const now = new Date().toISOString();

  const integration: Integration = {
    ...input,
    status: input.status ?? "disconnected",
    createdAt: now,
    updatedAt: now,
  };

  const { resource } =
    await integrationsContainer.items.create(integration);

  if (!resource) {
    throw new Error("Failed to create integration");
  }

  return resource;
}

export async function updateIntegration(
  id: string,
  tenantId: string,
  updates: UpdateIntegrationInput
): Promise<Integration | null> {
  try {
    const { resource } = await integrationsContainer
      .item(id, tenantId)
      .read<Integration>();

    if (!resource) {
      return null;
    }

    const updatedIntegration: Integration = {
      ...resource,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const { resource: savedIntegration } =
      await integrationsContainer
        .item(id, tenantId)
        .replace(updatedIntegration);

    return savedIntegration ?? null;
  } catch (error: any) {
    if (error.code === 404) {
      return null;
    }

    throw error;
  }
}

export async function deleteIntegration(
  id: string,
  tenantId: string
): Promise<boolean> {
  try {
    await integrationsContainer.item(id, tenantId).delete();
    return true;
  } catch (error: any) {
    if (error.code === 404) {
      return false;
    }

    throw error;
  }
}
