
import { identitiesContainer } from "../../config/cosmos.js";

export interface Identity {
  id: string;
  provider: "entra" | "okta";
  tenantId: string;
  displayName: string;
  email: string;
  status: "active" | "disabled";
  riskLevel: "low" | "medium" | "high" | "critical";
  createdAt: string;
  updatedAt: string;
}

export interface EntraIdentityInput {
  id: string;
  tenantId: string;
  displayName: string | null;
  userPrincipalName: string;
  mail: string | null;
  accountEnabled: boolean | null;
}

export interface EntraSyncResult {
  created: number;
  updated: number;
  total: number;
}

export async function getAllIdentities(): Promise<Identity[]> {
  const { resources } = await identitiesContainer.items
    .query<Identity>("SELECT * FROM c")
    .fetchAll();

  return resources;
}

export async function getIdentityById(
  id: string,
  provider: Identity["provider"]
): Promise<Identity | null> {
  try {
    const { resource } = await identitiesContainer
      .item(id, provider)
      .read<Identity>();

    return resource ?? null;
  } catch (error: any) {
    if (error.code === 404) return null;
    throw error;
  }
}

export async function createIdentity(
  identity: Omit<Identity, "createdAt" | "updatedAt">
): Promise<Identity> {
  const now = new Date().toISOString();

  const newIdentity: Identity = {
    ...identity,
    createdAt: now,
    updatedAt: now,
  };

  const { resource } =
    await identitiesContainer.items.create(newIdentity);

  if (!resource) {
    throw new Error("Failed to create identity");
  }

  return resource;
}

export async function updateIdentity(
  id: string,
  provider: Identity["provider"],
  updates: Partial<
    Pick<
      Identity,
      "displayName" | "email" | "status" | "riskLevel"
    >
  >
): Promise<Identity | null> {
  try {
    const { resource } = await identitiesContainer
      .item(id, provider)
      .read<Identity>();

    if (!resource) return null;

    const updatedIdentity: Identity = {
      ...resource,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const { resource: savedIdentity } =
      await identitiesContainer
        .item(id, provider)
        .replace(updatedIdentity);

    return savedIdentity ?? null;
  } catch (error: any) {
    if (error.code === 404) return null;
    throw error;
  }
}

export async function deleteIdentity(
  id: string,
  provider: Identity["provider"]
): Promise<boolean> {
  try {
    await identitiesContainer.item(id, provider).delete();
    return true;
  } catch (error: any) {
    if (error.code === 404) return false;
    throw error;
  }
}

// Synchronize discovered Microsoft Entra users into Cosmos DB.
export async function syncEntraIdentities(
  users: EntraIdentityInput[],
  tenantId: string
): Promise<EntraSyncResult> {
  let created = 0;
  let updated = 0;

  for (const user of users) {
    const existing = await getIdentityById(user.id, "entra");

    const identity: Identity = {
      id: user.id,
      provider: "entra",
      tenantId,
      displayName:
        user.displayName || user.userPrincipalName,
      email: user.mail || user.userPrincipalName,
      status:
        user.accountEnabled === false ? "disabled" : "active",
      // Discovery does not calculate risk. Preserve existing assessment.
      riskLevel: existing?.riskLevel ?? "low",
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await identitiesContainer.items.upsert(identity);

    if (existing) {
      updated++;
    } else {
      created++;
    }
  }

  return {
    created,
    updated,
    total: users.length,
  };
}
