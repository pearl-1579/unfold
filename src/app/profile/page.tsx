import type { Metadata } from "next";
import { Profile } from "@/screens/account";
export const metadata: Metadata = { title: "Profile and preferences" };
export default function Page() { return <Profile />; }
