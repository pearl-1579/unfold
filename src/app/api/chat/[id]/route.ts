import { db } from "@/server/db";
import { route } from "@/server/http";
import { stateFor } from "@/server/service";
export const DELETE = route<{ id: string }>({}, async ({ user, params }) => { await db.conversation.deleteMany({ where: { id: params.id, userId: user.id } }); return stateFor(user); });
