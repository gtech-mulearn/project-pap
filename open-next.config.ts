import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache override: every page renders per request (cookie-based
// language), so there is no ISR/data cache to persist and no R2 bucket needed.
export default defineCloudflareConfig();
