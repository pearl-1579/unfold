import type { Metadata } from "next";
import { Auth } from "@/screens/auth";
export const metadata: Metadata = { title: "Create an account" };
export default function Page() { return <Auth mode="signup" />; }
