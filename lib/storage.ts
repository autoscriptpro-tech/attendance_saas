import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const UPLOADS_BUCKET = "uploads";

let cachedS3: S3Client | null = null;

export function getStorageClient(): S3Client {
  if (cachedS3) return cachedS3;

  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION || "us-east-1";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Missing Neon Object Storage env vars (AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)."
    );
  }

  cachedS3 = new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return cachedS3;
}

export async function uploadObject(
  key: string,
  body: string | Uint8Array | Buffer,
  contentType: string
) {
  const s3 = getStorageClient();
  await s3.send(
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return { bucket: UPLOADS_BUCKET, key };
}

export async function getPresignedDownloadUrl(
  key: string,
  expiresInSeconds: number = 300
): Promise<string> {
  const s3 = getStorageClient();
  return await getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    }),
    { expiresIn: expiresInSeconds }
  );
}

export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresInSeconds: number = 300
): Promise<string> {
  const s3 = getStorageClient();
  return await getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: expiresInSeconds }
  );
}

export async function deleteObject(key: string) {
  const s3 = getStorageClient();
  await s3.send(
    new DeleteObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
    })
  );
}

export async function checkStorageHealth() {
  const s3 = getStorageClient();
  await s3.send(new HeadBucketCommand({ Bucket: UPLOADS_BUCKET }));
  return { ok: true, bucket: UPLOADS_BUCKET };
}
