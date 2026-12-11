import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk, Pacifico } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/navbar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700"],
});

const pacifico = Pacifico({
  subsets: ["latin"],
  variable: "--font-retro",
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "Job Tracker",
  description: "Track your job applications effortlessly",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${jakarta.variable} ${spaceGrotesk.variable} ${pacifico.variable} ${jakarta.className} antialiased`}
      >
        <Navbar />
        {children}
      </body>
    </html>
  );
}