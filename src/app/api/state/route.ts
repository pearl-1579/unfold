import { route } from "@/server/http";
import { stateFor } from "@/server/service";
export const GET = route({ open: true }, async ({ user }) => stateFor(user));
