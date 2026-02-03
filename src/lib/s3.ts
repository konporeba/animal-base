// src/lib/s3.ts
import { S3Client } from '@aws-sdk/client-s3';

const {
    S3_REGION,
    S3_ENDPOINT,
    S3_ACCESS_KEY,
    S3_SECRET_KEY,
    S3_FORCE_PATH_STYLE
} = process.env;

if (!S3_REGION || !S3_ENDPOINT || !S3_ACCESS_KEY || !S3_SECRET_KEY) {
  // In a real app, you might not throw an error here but have a fallback
  // for environments where S3 is not configured (e.g., local dev without MinIO).
  // However, for this project, file storage is a core feature.
  console.warn("S3 environment variables are not fully configured.");
}

// The S3 client configuration.
const s3Client = new S3Client({
  region: S3_REGION,
  endpoint: S3_ENDPOINT,
  credentials: {
    accessKeyId: S3_ACCESS_KEY!,
    secretAccessKey: S3_SECRET_KEY!,
  },
  // Avoid adding checksum headers/query params to presigned PUTs.
  requestChecksumCalculation: 'WHEN_REQUIRED',
  // This is required for MinIO and other S3-compatible services
  forcePathStyle: S3_FORCE_PATH_STYLE === 'true',
});

export default s3Client;
