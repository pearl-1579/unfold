import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { User } from "@/generated/prisma/client";
import { currentUser } from "./auth";
import { db } from "./db";

export class HttpError extends Error { constructor(public status: number, message: string, public field?: string) { super(message); } }

/** Fixed window, counted in one atomic statement so parallel requests cannot slip through. */
export async function limit(key: string, max: number, seconds: number) {
  const rows = await db.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key","count","resetAt") VALUES (${key}, 1, now() + make_interval(secs => ${seconds}::int))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + make_interval(secs => ${seconds}::int) ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;
  if (Number(rows[0].count) > max) throw new HttpError(429, "That is a lot of requests. Wait a minute and try again.");
}
const ip = (r: Request) => (r.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();

type Ctx<P, B> = { req: Request; user: User; params: P; body: B; ip: string };
interface Options<S extends z.ZodType> { body?: S; open?: boolean; limit?: [string, number, number] }

/** Wraps every route: same-origin check, sign-in, validation, rate limit, and errors a person can read. */
export function route<P = Record<string, never>, S extends z.ZodType = z.ZodUndefined>(o: Options<S>, fn: (c: Ctx<P, z.infer<S>>) => Promise<unknown>) {
  return async (req: Request, ctx: { params: Promise<unknown> }) => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin"), host = req.headers.get("host");
        if (origin && new URL(origin).host !== host && origin !== process.env.APP_URL) throw new HttpError(403, "This request came from another site.");
      }
      const user = await currentUser(); if (!user && !o.open) throw new HttpError(401, "Sign in or continue as a guest first.");
      if (o.limit) await limit(`${o.limit[0]}:${user?.id ?? ip(req)}`, o.limit[1], o.limit[2]);
      let body: unknown;
      if (o.body) {
        const text = await req.text(); if (text.length > 200_000) throw new HttpError(413, "That is too much text to send at once.");
        let json: unknown; try { json = JSON.parse(text || "{}"); } catch { throw new HttpError(400, "The request was not valid JSON."); }
        const r = o.body.safeParse(json); if (!r.success) { const i = r.error.issues[0]; throw new HttpError(422, i.message, i.path.join(".")); } body = r.data;
      }
      const out = await fn({ req, user: user as User, params: (await ctx.params) as P, body: body as z.infer<S>, ip: ip(req) });
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message, field: e.field }, { status: e.status });
      console.error("[api]", req.method, new URL(req.url).pathname, e instanceof Error ? e.message : e);
      return NextResponse.json({ error: "Something went wrong on our side. Your saved work is safe. Try again." }, { status: 500 });
    }
  };
}
