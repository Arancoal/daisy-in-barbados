import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"]
});

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"]
});

export const metadata: Metadata = {
  title: {
    default: "Daisy in Barbados | Ocean-view home in Foul Bay",
    template: "%s | Daisy in Barbados"
  },
  description:
    "Book Daisy in Barbados directly — a 4-bedroom ocean-view gated home in Foul Bay, Saint Philip."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${displayFont.variable} ${bodyFont.variable} bg-brand-sand antialiased`}>
        {children}
      </body>
    </html>
  );
}
