"use client";
import { Btn, Empty, LinkBtn, Page } from "@/components/ui";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <Page title="This page stopped working"><Empty title="Your saved work is safe" action={<><Btn onClick={reset}>Try again</Btn><LinkBtn href="/" kind="ghost">Go to the start</LinkBtn></>}>Reloading usually fixes it.</Empty></Page>; }
