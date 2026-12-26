export const LABEL_COLORS = ["violet", "blue", "teal", "green", "yellow", "orange", "red", "gray"] as const;

export type LabelColor = (typeof LABEL_COLORS)[number];

export interface LabelDto {
  id: string;
  name: string;
  color: LabelColor;
}
