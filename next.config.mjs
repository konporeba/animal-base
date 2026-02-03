/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Avoid embedding S3 env values into build output (Netlify secrets scan).
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
    ],
  },
};

export default nextConfig;
