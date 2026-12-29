import { z } from "zod";

// Zod otherwise tests whether it may build code from a string, which the content policy forbids (#109).
z.config({ jitless: true });

export const searchSchema = z.object({
  q: z.string().trim().min(1),
});
