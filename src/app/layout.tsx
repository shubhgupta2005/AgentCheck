import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentCheck — jobs that actually reply",
  description:
    "Stop applying to 600 jobs. AgentCheck ranks startup jobs by how likely the company is to reply, flags ghost listings, and shows how long each application takes.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1012" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <SiteHeader />
        {children}
        <footer className="mx-auto max-w-5xl px-4 pb-10 text-xs text-muted">
          Sources: Hacker News “Who is hiring?”, <a className="underline" href="https://remoteok.com">Remote OK</a>,
          Remotive, company boards on Ashby / Greenhouse / Lever, the YC directory and Inc42 funding news. Scores are
          heuristics — every point is explained.
        </footer>
      </body>
    </html>
  );
}
