import { z } from "zod";

export const loginSearchSchema = z.object({
  next: z.string().optional(),
  recovery: z.preprocess(
    (value: unknown) => value === true || value === "true",
    z.boolean(),
  ).optional().catch(false),
});
