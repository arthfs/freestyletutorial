
import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import BasicMenu from "./components/menu/page";
import { SessionProvider } from "next-auth/react";
import ContextProvider from "./context";
import { siteUrl } from "./lib/site";


const sourceSans = Source_Sans_3({
  variable: "--font-sans",
  subsets: ["latin"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Freestyle", template: "%s | Freestyle" },
  description: "Three-step freestyle football tutorials for beginners and improving freestylers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="en">
      <body 
        className={`${sourceSans.variable} ${sourceSerif.variable}`}
      > 
      <SessionProvider>
      <ContextProvider>
      
      <BasicMenu />
        {children}
      
      </ContextProvider>
      </SessionProvider>
      </body>
    </html>
  );
}
