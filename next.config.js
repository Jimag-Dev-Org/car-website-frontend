/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Emits a self-contained server bundle with only the node_modules actually
  // imported. The runtime image then needs no devDependencies and no npm — it
  // drops the image from ~1.1GB to roughly 200MB and removes most of the CVE
  // surface that came with shipping the full dependency tree.
  output: 'standalone',
};

module.exports = nextConfig;
