import type { Career } from "../core/types";
import { attachPay } from "./countries";
import { CAREERS_A } from "./careers-a";
import { CAREERS_B } from "./careers-b";

/** Seed source. At runtime the server reads careers from Postgres; this file is what fills it. */
export const CAREERS: Career[] = [...CAREERS_A, ...CAREERS_B].map(attachPay);
