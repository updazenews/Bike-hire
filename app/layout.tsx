import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./auth-provider";

export const metadata: Metadata = {
  title: "Updaze Mobility | Motorcycle Rentals for Riders",
  description: "Motorcycle rentals and rider support from Updaze Mobility in South Africa.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-ZA">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
