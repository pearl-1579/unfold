import { currentUser, startSession } from "@/server/auth";
import { db } from "@/server/db";
import { limit, route } from "@/server/http";
import { stateFor } from "@/server/service";
export const POST = route({ open: true }, async ({ ip }) => {
  let user = await currentUser();
  if (!user) { await limit(`guest:${ip}`, 30, 3600); user = await db.user.create({ data: {} }); await startSession(user.id); }
  return stateFor(user);
});
