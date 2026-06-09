import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { EditModeProvider } from "@/hooks/useEditMode";
import { AppDataProvider } from "@/hooks/useAppData";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "ARM Eventos 2026",
  description: "Centro de operación de eventos — Agencia Regional de Movilidad",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${inter.variable} font-sans`}>
        <EditModeProvider>
          <AppDataProvider>
            <AppShell>{children}</AppShell>
          </AppDataProvider>
        </EditModeProvider>
      </body>
    </html>
  );
}
