import { loginSchema } from "@/core/app-state";
import { checkPassword, currentUser, endSession, startSession } from "@/server/auth";
import { db } from "@/server/db";
import { HttpError, limit, route } from "@/server/http";
import { stateFor } from "@/server/service";
export const POST = route({ open: true, body: loginSchema }, async ({ body, ip }) => {
  await limit(`login:${ip}`, 30, 900); await limit(`login:${body.email}`, 8, 900);
  const user = await db.user.findUnique({ where: { email: body.email } });
  if (!(await checkPassword(body.password, user?.passwordHash))) throw new HttpError(401, "That email and password do not match.");
  const guest = await currentUser(); await endSession(); await startSession(user!.id);
  if (guest && !guest.email && guest.id !== user!.id) await db.user.delete({ where: { id: guest.id } });
  return stateFor(user);
});
