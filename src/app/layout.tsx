import type { Metadata, Viewport } from "next";
import "@fontsource-variable/sora/index.css";
import "@fontsource-variable/manrope/index.css";
import "./globals.css";
import { AppProvider } from "@/lib/app";
import { Shell } from "@/components/shell";

export const metadata: Metadata = { title: { default: "Unfold: discover the career where you truly belong", template: "%s | Unfold" }, description: "A career companion that weighs your strengths, priorities and real circumstances, in your country, and shows its working." };
export const viewport: Viewport = { themeColor: "#070919", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><AppProvider><Shell>{children}</Shell></AppProvider></body></html>;
}
