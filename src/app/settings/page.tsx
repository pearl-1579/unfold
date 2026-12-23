import type { Metadata } from "next";
import { Settings } from "@/screens/account";
export const metadata: Metadata = { title: "Settings and privacy" };
export default function Page() { return <Settings />; }
