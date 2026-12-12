/** @type {import('next').NextConfig} */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig = {
  reactStrictMode: true,
  output: "export",
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  basePath,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
