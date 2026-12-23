import { route } from "@/server/http";
import { completeAssessment, stateFor } from "@/server/service";
export const POST = route({ limit: ["complete", 40, 3600] }, async ({ user }) => { await completeAssessment(user.id); return stateFor(user); });
