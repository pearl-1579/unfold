import type { Metadata } from "next";
import { Onboarding } from "@/screens/onboarding";
export const metadata: Metadata = { title: "Begin" };
export default function Page() { return <Onboarding />; }
