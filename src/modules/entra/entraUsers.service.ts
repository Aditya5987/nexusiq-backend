
import { getEntraAccessToken } from "./entraAuth.service.js";

export interface EntraUser {
  id: string;
  displayName: string | null;
  userPrincipalName: string;
  mail: string | null;
  accountEnabled: boolean | null;
  jobTitle: string | null;
  department: string | null;
}

interface MicrosoftGraphUsersResponse {
  value: EntraUser[];
  "@odata.nextLink"?: string;
}

const GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0";

export async function discoverEntraUsers(
  integrationId: string,
  tenantId: string
): Promise<EntraUser[]> {

  // 1. Generate access token
  const tokenResponse = await getEntraAccessToken(
    integrationId,
    tenantId
  );

  const accessToken = tokenResponse.access_token;

  // 2. Initial Graph API URL
  let nextUrl =
    `${GRAPH_BASE_URL}/users` +
    "?$select=id,displayName,userPrincipalName,mail,accountEnabled,jobTitle,department" +
    "&$top=100";

  const allUsers: EntraUser[] = [];

  // 3. Fetch all pages
  while (nextUrl) {
    const response = await fetch(nextUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        `Microsoft Graph user discovery failed with HTTP ${response.status}`
      );
    }

    const data =
      (await response.json()) as MicrosoftGraphUsersResponse;

    allUsers.push(...data.value);

    nextUrl = data["@odata.nextLink"] ?? "";
  }

  // 4. Return complete user collection
  return allUsers;
}
