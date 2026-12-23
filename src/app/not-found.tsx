import { Empty, LinkBtn, Page } from "@/components/ui";
export default function NotFound() { return <Page title="That page is not here"><Empty title="Let's get you back" action={<LinkBtn href="/">Go to the start</LinkBtn>}>The link may be old, or the address may have a typo.</Empty></Page>; }
