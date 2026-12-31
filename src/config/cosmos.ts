
import dotenv from "dotenv";

dotenv.config();

import { CosmosClient } from "@azure/cosmos";

const connectionString = process.env.COSMOS_CONNECTION_STRING;
const databaseName = process.env.COSMOS_DATABASE_NAME || "NexusIQ";

if (!connectionString) {
  throw new Error("COSMOS_CONNECTION_STRING is missing in .env");
}

export const cosmosClient = new CosmosClient(connectionString);

export const cosmosDatabase = cosmosClient.database(databaseName);

export const identitiesContainer =
  cosmosDatabase.container("identities");

export const integrationsContainer =
  cosmosDatabase.container("integrations");

export const findingsContainer =
  cosmosDatabase.container("findings");

export const cloudAccountsContainer =
  cosmosDatabase.container("cloudAccounts");

export const auditLogsContainer =
  cosmosDatabase.container("auditLogs");