import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({ variable: "--font-sans", subsets: ["latin"] });
const titulo = Space_Grotesk({ variable: "--font-titulo", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Jovens Talentos", template: "%s · Jovens Talentos" },
  description: "Frequência e simulados do treinamento olímpico Jovens Talentos do Maranhão.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${titulo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
