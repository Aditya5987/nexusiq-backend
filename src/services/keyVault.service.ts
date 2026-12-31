
import { DefaultAzureCredential } from "@azure/identity";
import { SecretClient } from "@azure/keyvault-secrets";

let secretClient: SecretClient | null = null;

function getSecretClient(): SecretClient {
  if (secretClient) {
    return secretClient;
  }

  const vaultUrl = process.env.AZURE_KEY_VAULT_URL;

  if (!vaultUrl) {
    throw new Error("AZURE_KEY_VAULT_URL is not configured");
  }

  secretClient = new SecretClient(
    vaultUrl,
    new DefaultAzureCredential()
  );

  return secretClient;
}

export async function getKeyVaultSecret(
  secretName: string
): Promise<string> {
  const secret = await getSecretClient().getSecret(secretName);

  if (!secret.value) {
    throw new Error(`Secret "${secretName}" has no value`);
  }

  return secret.value;
}

export async function setKeyVaultSecret(
  secretName: string,
  secretValue: string
): Promise<void> {
  await getSecretClient().setSecret(secretName, secretValue);
}

export async function deleteKeyVaultSecret(
  secretName: string
): Promise<void> {
  const poller = await getSecretClient().beginDeleteSecret(secretName);
  await poller.pollUntilDone();
}

export async function verifyKeyVaultSecret(
  secretName: string
): Promise<boolean> {
  const secret = await getSecretClient().getSecret(secretName);
  return Boolean(secret.value);
}
