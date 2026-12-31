

import { DefaultAzureCredential } from "@azure/identity";
import {
  BlobServiceClient,
  ContainerClient,
} from "@azure/storage-blob";

const accountUrl = process.env.AZURE_STORAGE_ACCOUNT_URL;

if (!accountUrl) {
  throw new Error("AZURE_STORAGE_ACCOUNT_URL is not configured");
}

const credential = new DefaultAzureCredential();

const blobServiceClient = new BlobServiceClient(
  accountUrl,
  credential
);

export function getBlobContainer(
  containerName: string
): ContainerClient {
  return blobServiceClient.getContainerClient(containerName);
}

export async function uploadJson(
  containerName: string,
  blobName: string,
  data: unknown
): Promise<string> {
  const containerClient = getBlobContainer(containerName);

  await containerClient.createIfNotExists();

  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  const jsonData = JSON.stringify(data, null, 2);

  await blockBlobClient.upload(
    jsonData,
    Buffer.byteLength(jsonData),
    {
      blobHTTPHeaders: {
        blobContentType: "application/json",
      },
    }
  );

  return blockBlobClient.url;
}

export async function downloadJson<T>(
  containerName: string,
  blobName: string
): Promise<T> {
  const containerClient = getBlobContainer(containerName);
  const blobClient = containerClient.getBlobClient(blobName);

  const downloadResponse = await blobClient.download();

  const downloadedContent = await streamToString(
    downloadResponse.readableStreamBody
  );

  return JSON.parse(downloadedContent) as T;
}

async function streamToString(
  readableStream: NodeJS.ReadableStream | undefined
): Promise<string> {
  if (!readableStream) {
    throw new Error("Blob download stream is empty");
  }

  const chunks: Buffer[] = [];

  for await (const chunk of readableStream) {
    chunks.push(
      Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    );
  }

  return Buffer.concat(chunks).toString("utf-8");
}
