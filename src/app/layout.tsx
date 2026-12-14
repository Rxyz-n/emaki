import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";

import "./globals.css";

import { AccentFavicon } from "@/components/widget/accent-favicon";
import { Footer } from "@/layout/footer";
import { Header } from "@/layout/header";
import { themeScript } from "@/lib/theme";
import { openGraph, reloadScript, siteUrl } from "@/lib/utils";
import { QueryClientProvider } from "@/providers/query-client-provider";

const beVietnamPro = Be_Vietnam_Pro({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "vietnamese"],
  variable: "--font-be-vietnam-pro",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Emaki",
  description: "Anime image board powered by Danbooru",
  // The page's own path, without `?tab=` and `?page=`.
  alternates: { canonical: "./" },
  openGraph,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${beVietnamPro.variable} ${jetBrainsMono.variable} dark antialiased`}
      // `themeScript` can remove `dark` before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: reloadScript }} />
      </head>
      <body>
        <AccentFavicon />
        <QueryClientProvider>
          {/* `w-full`: flex items with `mx-auto` are otherwise only as wide as their content. */}
          <div className="flex min-h-dvh flex-col *:w-full">
            <Header />
            {children}
            <Footer />
          </div>
        </QueryClientProvider>
      </body>
    </html>
  );
}
