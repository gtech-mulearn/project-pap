/** District slugs, as the /district/<slug> routes use them. */
export type DistrictSlug =
  | "kasaragod"
  | "kannur"
  | "wayanad"
  | "kozhikode"
  | "malappuram"
  | "palakkad"
  | "thrissur"
  | "ernakulam"
  | "idukki"
  | "kottayam"
  | "alappuzha"
  | "pathanamthitta"
  | "kollam"
  | "thiruvananthapuram";

export type District = {
  slug: DistrictSlug;
  /** In the pilot: its records are live. */
  live: boolean;
};
