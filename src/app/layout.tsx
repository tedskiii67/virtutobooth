import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Serif, VT323, Space_Grotesk } from "next/font/google";
import "./globals.css";
import CRTBackdrop from "@/components/CRTBackdrop";

const serif = Instrument_Serif({
  variable: "--font-instrument",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const pixel = VT323({
  variable: "--font-vt323",
  weight: "400",
  subsets: ["latin"],
});

const display = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const sans = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "virtutobooth — dreamy crt photobooth",
  description: "a dreamy crt photobooth & photostrip maker. neon rooms, blue heavens, stardust and static.",
};

export const viewport: Viewport = {
  themeColor: "#07061a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${pixel.variable} ${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <CRTBackdrop />
        {children}
      </body>
    </html>
  );
}
