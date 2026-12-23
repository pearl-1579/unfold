import type { Metadata } from "next";
import { Results } from "@/screens/results";
export const metadata: Metadata = { title: "Your matches" };
export default function Page() { return <Results />; }
