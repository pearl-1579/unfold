import type { Metadata } from "next";
import { HistoryScreen } from "@/screens/account";
export const metadata: Metadata = { title: "Assessment history" };
export default function Page() { return <HistoryScreen />; }
