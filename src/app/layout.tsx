import type { Metadata } from "next";
import { Cinzel, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuctionProvider } from "@/context/AuctionContext";
import { AppShell } from "@/components/AppShell";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Cine Auction – Build Your Dream Cinema Team",
  description:
    "Live IPL-style multiplayer Indian Cinema Fantasy Auction across Tollywood, Bollywood, Kollywood, Mollywood, and Sandalwood.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cinzel.variable} ${jakarta.variable} ${jetbrains.variable} dark h-full antialiased`}
    >
      <body className="min-h-full font-sans text-zinc-100 bg-zinc-950">
        <AuctionProvider>
          <AppShell>{children}</AppShell>
        </AuctionProvider>
      </body>
    </html>
  );
}
