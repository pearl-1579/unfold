import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { Consultant } from "@/screens/talk";
export const metadata: Metadata = { title: "Consultant" };
export default function Page() { return <Suspense fallback={<Loading />}><Consultant /></Suspense>; }
