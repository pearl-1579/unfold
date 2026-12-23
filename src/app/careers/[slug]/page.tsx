import type { Metadata } from "next";
import { CAREERS } from "@/data/careers";
import { CareerDetail } from "@/screens/career";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params, career = CAREERS.find((c) => c.slug === slug);
  return career ? { title: career.title, description: career.what } : { title: "Career not found" };
}
export default function Page() { return <CareerDetail />; }
