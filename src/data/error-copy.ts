/** The texts of the error view (PlaceError), which every page loads: apart from live-copy.ts, which is long (#239). */
export const errorCopy = {
  eyebrow: { en: "Data service", ml: "ഡാറ്റാ സേവനം" },
  title: { en: "This page could not be loaded", ml: "ഈ പേജ് ലോഡ് ചെയ്യാനായില്ല" },
  description: {
    en: "The data service did not answer as expected. Nothing is shown rather than old or sample figures. Please try again in a minute.",
    ml: "ഡാറ്റാ സേവനം പ്രതീക്ഷിച്ചതുപോലെ മറുപടി നൽകിയില്ല. പഴയതോ മാതൃകാ കണക്കുകളോ കാണിക്കുന്നില്ല. ഒരു മിനിറ്റിനു ശേഷം വീണ്ടും ശ്രമിക്കുക.",
  },
  details: { en: "Details", ml: "വിശദാംശങ്ങൾ" },
  retry: { en: "Try again", ml: "വീണ്ടും ശ്രമിക്കുക" },
} as const;
