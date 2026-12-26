import { z } from "zod";
import { LABEL_COLORS } from "@/domain/types/label.types";

export const labelSchema = z.object({
  name: z.string().trim().min(1, "Naziv oznake je obavezan").max(40, "Naziv oznake je predugačak"),
  color: z.enum(LABEL_COLORS),
});
export type LabelInput = z.infer<typeof labelSchema>;

/** At most this many labels on one task. */
export const labelIdsSchema = z.array(z.string().min(1)).max(10, "Najviše 10 oznaka po zadatku");
