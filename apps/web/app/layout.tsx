import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
export const metadata = { title: "Perch — Find student housing", description: "Student housing near campus, ranked by true weekly cost and PT time." };
export function Logo() {
  return (
    <span className="logo" aria-label="Perch home">
      <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true">
        <circle cx="15" cy="8" r="5" fill="#e8a33d"/><path d="M19 7l6 2-6 2z" fill="#e8a33d"/>
        <path d="M10 13c3 3 8 3 11 0l-2 5H12z" fill="#e8a33d"/>
        <rect x="3" y="20" width="28" height="4" rx="2" fill="#176b4a"/>
      </svg>
      <strong>perch.</strong>
    </span>
  );
}
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU"><body>
      <header className="banner">
        <Link href="/"><Logo /></Link>
        <nav aria-label="Main">
          <Link href="/search">All places</Link><Link href="/search">Shortlist</Link>
          <Link href="/search">Compare</Link><Link href="/#post">Post a listing</Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer>
        <Logo /><p>a place to land near campus</p>
        <nav aria-label="Site details">
          <Link href="/site-details">About Perch</Link><Link href="/site-details">Privacy policy</Link>
          <Link href="/site-details">Terms of use</Link><Link href="/site-details">Research</Link>
        </nav>
        <p className="muted">Phase 0 scaffolding. Seed listings are illustrative, not live inventory. Perch is a working name, not trademark cleared.</p>
      </footer>
    </body></html>
  );
}
