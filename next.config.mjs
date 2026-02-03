/** @type {import('next').NextConfig} */
const remotePatterns = [];

const endpoint = process.env.NEXT_PUBLIC_S3_ENDPOINT || process.env.S3_ENDPOINT;
if (endpoint) {
  try {
    const url = new URL(endpoint);
    remotePatterns.push({
      protocol: url.protocol.replace(':', ''),
      hostname: url.hostname,
      port: url.port || '',
    });
  } catch {
    // Ignore invalid URL at build time
  }
}

if (process.env.S3_BUCKET_NAME && process.env.S3_REGION) {
  remotePatterns.push({
    protocol: 'https',
    hostname: `${process.env.S3_BUCKET_NAME}.s3.${process.env.S3_REGION}.amazonaws.com`,
  });
  remotePatterns.push({
    protocol: 'https',
    hostname: `s3.${process.env.S3_REGION}.amazonaws.com`,
  });
}

const nextConfig = {
  images: {
    remotePatterns,
  },
};

export default nextConfig;
