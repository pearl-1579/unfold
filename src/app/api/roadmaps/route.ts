import { z } from "zod";
import { route } from "@/server/http";
import { createRoadmap, stateFor } from "@/server/service";
export const POST = route({ body: z.object({ slug: z.string().max(60), months: z.union([z.literal(3), z.literal(6), z.literal(12), z.literal(18)]) }), limit: ["roadmap", 40, 3600] }, async ({ user, body }) => { await createRoadmap(user.id, body.slug, body.months); return stateFor(user); });
