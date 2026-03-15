import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import NavigationProgress from "@/components/layout/NavigationProgress";
import AnalyticsTracker from "@/components/layout/AnalyticsTracker";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { LanguageProvider } from "@/contexts/LanguageContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Ticketify - Venda de Ingressos Online",
  description: "Plataforma completa para venda e gestão de ingressos online. Segura, rápida e fácil de usar.",
  manifest: "/manifest.json",
  themeColor: "#534AB7",
  icons: {
    icon: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Ticketify - Venda de Ingressos Online",
    description: "Plataforma completa para venda e gestão de ingressos online. Segura, rápida e fácil de usar.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ticketify",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${inter.className} flex flex-col min-h-screen bg-gray-50 dark:bg-gray-950`}>
        <LanguageProvider>
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
            <ToastProvider>
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-violet-600 focus:text-white focus:rounded-lg"
              >
                Pular para o conteúdo
              </a>
              <Suspense fallback={null}>
                <NavigationProgress />
                <AnalyticsTracker />
              </Suspense>
              <Navbar />
              <main id="main-content" className="flex-grow">
                {children}
              </main>
              <Footer />
            </ToastProvider>
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
