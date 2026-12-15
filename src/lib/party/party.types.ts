export type Alliance = "LDF" | "UDF" | "NDA" | "NONE";

/** How a party chip is filled: an alliance token, or a stable automatic colour for a party with no alliance. */
export type PartyColour =
  | { kind: "alliance"; alliance: Alliance }
  | { kind: "auto"; fill: string; text: "white" | "ink" };
