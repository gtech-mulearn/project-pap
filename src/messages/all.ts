import en from "./en.json";
import ml from "./ml.json";

/** Both languages, for the server and the tests. A browser build gets browser.ts instead (next.config.ts). */
export const loaded: { en: Partial<typeof en>; ml: Partial<typeof ml> } = { en, ml };
