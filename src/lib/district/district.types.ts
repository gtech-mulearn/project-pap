/** The glance figures as display strings, ready for the card illustrations. */
export type GlanceValues = {
  district: string;
  reps: string;
  mp: string;
  mla: string;
  works: string;
  /** "Not added yet" / "Could not load" when `works` is the dash, "" otherwise (so for funds and plan): see GlanceCard. */
  worksNote: string;
  seats: string;
  funds: string;
  fundsNote: string;
  mlaFunds: string;
  mpFunds: string;
  plan: string;
  planNote: string;
};

export type GlanceField = keyof GlanceValues;
