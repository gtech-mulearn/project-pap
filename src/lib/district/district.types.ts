/** The glance figures as display strings, ready for the card illustrations. */
export type GlanceValues = {
  district: string;
  reps: string;
  mp: string;
  mla: string;
  works: string;
  seats: string;
  funds: string;
  mlaFunds: string;
  mpFunds: string;
  plan: string;
};

export type GlanceField = keyof GlanceValues;
