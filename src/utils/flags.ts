import {storage} from "./storage";

// Device-level flags (same keys the RN app used).
const ONBOARDED = "isOnboarding";
const TERMS_KEY = "acceptedEulaVersion";
export const TERMS_VERSION = "ugc-2026-11-17";

export const flags = {
  isOnboarded: () => storage.get(ONBOARDED) === "true",
  setOnboarded: () => storage.set(ONBOARDED, "true"),
  hasAcceptedTerms: () => storage.get(TERMS_KEY) === TERMS_VERSION,
  acceptTerms: () => {
    storage.set(TERMS_KEY, TERMS_VERSION);
    storage.set("acceptedEulaAt", new Date().toISOString());
  },
};
