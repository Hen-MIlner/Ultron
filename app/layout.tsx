import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "ULTRON | System Command", description: "Personal AI and defensive cybersecurity computing system." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
