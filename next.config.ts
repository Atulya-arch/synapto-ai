import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfjs-dist", "@napi-rs/canvas"],
  // Manually lock the Turbopack root to the project directory
  // to avoid confusion with package lockfiles in the user home directory.
  turbopack: {
    root: process.cwd(),
  } as any,
};

export default nextConfig;
