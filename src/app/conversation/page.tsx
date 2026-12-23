import type { Metadata } from "next";
import { Talk } from "@/screens/talk";
export const metadata: Metadata = { title: "Talk it through" };
export default function Page() { return <Talk />; }
