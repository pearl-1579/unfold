import { endSession } from "@/server/auth";
import { route } from "@/server/http";
import { stateFor } from "@/server/service";
export const POST = route({ open: true }, async () => { await endSession(); return stateFor(null); });
