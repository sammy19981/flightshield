import type { Metadata } from "next";
import { Suspense } from "react";

import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { TopNav } from "@/components/layout/topnav";
import { Footer } from "@/components/layout/footer";
import { LiveStatusBar } from "@/components/layout/live-status-bar";
import { getCarriers } from "@/lib/api";

export const metadata: Metadata = {
  title: "FlightShield · AI disruption intelligence for airlines",
  description:
    "Multi-tenant AI platform that predicts flight disruption risk before departure. Plug in as a standalone control tower product for any carrier's Operations Control Center.",
};

/** Fallback skeleton for the top-nav while the client bundle hydrates. */
function NavSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto h-14 max-w-[1440px] px-6" />
    </header>
  );
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const carriers = await getCarriers();
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 font-sans antialiased">
        <Providers>
          <a
            href="#main"
            className="sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:rounded-lg focus:bg-aero-500 focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus:shadow-aero-500/30 focus:outline-none"
          >
            Skip to main content
          </a>
          <div className="flex min-h-screen flex-col">
            <Suspense fallback={<NavSkeleton />}>
              <TopNav carriers={carriers} />
            </Suspense>
            <Suspense fallback={null}>
              <LiveStatusBar />
            </Suspense>
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
