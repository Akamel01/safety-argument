import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import "../styles/tokens.css";
import "./globals.css";

export const metadata = { title: "Safety argument for an illustrative robotaxi fleet (prototype)" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* the text faces load with the page (font-display: optional): no late swap that moves the layout or restarts LCP */}
        {["source-serif-4", "hanken-grotesk", "geist-mono"].map((f) => (
          <link key={f} rel="preload" as="font" type="font/woff2" crossOrigin="anonymous" href={`/fonts/${f}-latin-wght-normal.woff2`} />
        ))}
      </head>
      <body>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
          <defs>
            <symbol id="i-supported" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M5 8.2l2.2 2.2L11 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></symbol>
            <symbol id="i-unsupported" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2.4" /><path d="M5.5 8h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></symbol>
            <symbol id="i-undeveloped" viewBox="0 0 16 16"><path d="M8 1.5L14.5 8L8 14.5L1.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></symbol>
          </defs>
        </svg>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
