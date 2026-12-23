import { db } from "@/server/db";
import { HttpError, route } from "@/server/http";
import { stateFor } from "@/server/service";
export const PUT = route<{ slug: string }>({}, async ({ user, params }) => {
  if (!(await db.career.findUnique({ where: { slug: params.slug }, select: { slug: true } }))) throw new HttpError(404, "We do not have that career.");
  const id = { userId: user.id, careerSlug: params.slug }; await db.savedCareer.upsert({ where: { userId_careerSlug: id }, create: id, update: {} }); return stateFor(user);
});
export const DELETE = route<{ slug: string }>({}, async ({ user, params }) => { await db.savedCareer.deleteMany({ where: { userId: user.id, careerSlug: params.slug } }); return stateFor(user); });
