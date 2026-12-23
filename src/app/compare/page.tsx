import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { Compare } from "@/screens/compare";
export const metadata: Metadata = { title: "Compare" };
export default function Page() { return <Suspense fallback={<Loading />}><Compare /></Suspense>; }
