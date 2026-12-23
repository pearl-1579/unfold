import { signupSchema } from "@/core/app-state";
import { currentUser, endSession, hashPassword, startSession } from "@/server/auth";
import { db } from "@/server/db";
import { HttpError, limit, route } from "@/server/http";
import { stateFor } from "@/server/service";
export const POST = route({ open: true, body: signupSchema }, async ({ body, ip }) => {
  await limit(`signup:${ip}`, 10, 3600);
  if (await db.user.findUnique({ where: { email: body.email } })) throw new HttpError(409, "There is already an account with this email. Log in instead.", "email");
  const now = await currentUser(), data = { email: body.email, name: body.name || null, passwordHash: await hashPassword(body.password) };
  // A guest keeps everything they have done. The session is replaced so the old cookie stops working.
  const user = now && !now.email ? await db.user.update({ where: { id: now.id }, data }) : await db.user.create({ data });
  await endSession(); await startSession(user.id);
  return stateFor(user);
});
