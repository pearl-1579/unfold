import type { Metadata } from "next";
import { Assessment } from "@/screens/assessment";
export const metadata: Metadata = { title: "Assessment" };
export default function Page() { return <Assessment />; }
