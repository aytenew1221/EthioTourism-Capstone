/** @type {import('next').NextConfig} */
const backendOrigin = (process.env.BACKEND_URL || 'http://localhost:3001').replace(/\/api\/?$/, '');

const nextConfig = {
  allowedDevOrigins: ['127.0.0.1'],
  experimental: {
    agentUpgrade: "security",
  },

  async rewrites() {
    return [{ source: '/api/:path*', destination: `${backendOrigin}/api/:path*` }];
  },
};

export default nextConfig;

