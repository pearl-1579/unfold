import type { Metadata } from "next";
import { Auth } from "@/screens/auth";
export const metadata: Metadata = { title: "Log in" };
export default function Page() { return <Auth mode="login" />; }
