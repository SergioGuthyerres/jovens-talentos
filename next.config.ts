import type { NextConfig } from "next";

// cacheComponents fica desligado: as páginas leem a sessão e o banco a cada
// requisição (renderização dinâmica), o que simplifica a autenticação.
const nextConfig: NextConfig = {
  // Bibliotecas de PDF e planilha rodam só no servidor (Route Handler de relatórios).
  serverExternalPackages: ["@react-pdf/renderer", "exceljs"],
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
