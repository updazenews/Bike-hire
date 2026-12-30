import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./auth-provider";

export const metadata: Metadata = {
  title: "Updaze Mobility | Fleet & Rental Management",
  description: "Motorcycle rental, rider and financial management for Updaze Mobility.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
