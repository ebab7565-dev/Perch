import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { Libre_Franklin } from "next/font/google";
const franklin = Libre_Franklin({ subsets: ["latin"], variable: "--font-franklin" });
import CompareTray from "./CompareTray";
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
    <html lang="en-AU" className={franklin.variable}><body>
      <header className="banner">
        <Link href="/" aria-label="Perch home"><Logo /></Link>
        <nav aria-label="Main">
          <Link href="/search">All places</Link><Link href="/shortlist">Shortlist</Link>
          <Link href="/compare">Compare</Link><Link href="/post">Post a listing</Link>
        </nav>
      </header>
      <main>{children}</main>
      <CompareTray />
      <footer>
        <Logo /><p>a place to land near campus</p>
        <nav aria-label="Site details">
          <Link href="/site-details#about">About Perch</Link><Link href="/site-details#privacy">Privacy policy</Link>
          <Link href="/site-details#terms">Terms of use</Link><Link href="/site-details#research">Research</Link>
          <Link href="/wanted">Room wanted</Link><Link href="/capture">Relay a listing</Link>
          <Link href="/moderate">Moderation</Link>
        </nav>
        <p className="muted">Illustrative seed listings are labelled and off by default. No payments through Perch.
          Perch is a working name, not trademark cleared. Hero and card artwork is an original illustration
          until a licensed photo is bought at commercial launch.</p>
      </footer>
    </body></html>
  );
}
