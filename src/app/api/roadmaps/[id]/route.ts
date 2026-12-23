import { z } from "zod";
import { db } from "@/server/db";
import { HttpError, route } from "@/server/http";
import { stateFor } from "@/server/service";
export const PATCH = route<{ id: string }, z.ZodObject<{ key: z.ZodString; done: z.ZodBoolean }>>({ body: z.object({ key: z.string().max(10), done: z.boolean() }) }, async ({ user, params, body }) => {
  const r = await db.roadmapMilestone.updateMany({ where: { roadmapId: params.id, key: body.key, roadmap: { userId: user.id } }, data: { done: body.done, doneAt: body.done ? new Date() : null } }); if (!r.count) throw new HttpError(404, "That step no longer exists."); return stateFor(user);
});
export const DELETE = route<{ id: string }>({}, async ({ user, params }) => { await db.careerRoadmap.deleteMany({ where: { id: params.id, userId: user.id } }); return stateFor(user); });
