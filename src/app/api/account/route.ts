import { z } from "zod";
import { checkPassword, endSession } from "@/server/auth";
import { db } from "@/server/db";
import { HttpError, limit, route } from "@/server/http";
import { stateFor } from "@/server/service";
/** Everything we hold about the person, in one file. */
export const GET = route({}, async ({ user }) => new Response(JSON.stringify({ exportedAt: new Date().toISOString(), ...(await stateFor(user)) }, null, 2), { headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="unfold-data.json"', "cache-control": "no-store" } }));
export const DELETE = route({ body: z.object({ scope: z.enum(["assessments", "conversations", "account"]), password: z.string().max(200).optional() }) }, async ({ user, body }) => {
  if (body.scope === "assessments") { await db.$transaction([db.assessment.deleteMany({ where: { userId: user.id } }), db.userProfile.deleteMany({ where: { userId: user.id } }), db.careerPriority.deleteMany({ where: { userId: user.id } }), db.careerRoadmap.deleteMany({ where: { userId: user.id } })]); return stateFor(user); }
  if (body.scope === "conversations") { await db.conversation.deleteMany({ where: { userId: user.id } }); return stateFor(user); }
  if (user.passwordHash) { await limit(`delete:${user.id}`, 6, 900); if (!(await checkPassword(body.password ?? "", user.passwordHash))) throw new HttpError(401, "That password is not right, so nothing was deleted.", "password"); }
  await endSession(); await db.user.delete({ where: { id: user.id } }); return stateFor(null);
});
