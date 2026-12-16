import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../src/css/index.css";
import "../src/css/style.css";
import "./nutriplan.css";
import "react-toastify/dist/ReactToastify.css";
import { AppProviders } from "../src/components/app-providers";

export const metadata: Metadata = {
  title: "NutriPlan — Food, Nutrition & Wellness",
  description: "Plan nourishing meals, explore recipes, and understand your nutrition patterns.",
  icons: { icon: "/favicon/favicon.svg", apple: "/favicon/apple-touch-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
