import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { careers } from "@/server/service";
export const GET = route({ open: true }, async () => NextResponse.json(await careers(), { headers: { "cache-control": "public, max-age=300, stale-while-revalidate=3600" } }));
