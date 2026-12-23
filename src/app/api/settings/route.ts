import { settingsSchema } from "@/core/app-state";
import { db } from "@/server/db";
import { route } from "@/server/http";
import { stateFor } from "@/server/service";
export const PATCH = route({ body: settingsSchema }, async ({ user, body }) => stateFor(await db.user.update({ where: { id: user.id }, data: body })));
