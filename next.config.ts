import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Solo para `npm run dev`: permite probar desde el celular en el Wi-Fi de casa
  // (http://192.168.1.15:3000). Sin esto, React no se hidrata y los botones no responden.
  allowedDevOrigins: ["192.168.1.15"],
  cacheComponents: true,
  partialPrefetching: true,

  // Encabezados de seguridad en todas las respuestas (igual que Mark I).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
        ],
      },
    ];
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
