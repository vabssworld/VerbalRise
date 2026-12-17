/**
 * Modular integration boundaries for future production credentials.
 * Currently, all features operate locally via LocalDataService and the
 * deterministic rule-based coaching engine without external API keys.
 */

export interface AuthProviderAdapter {
  readonly mode: "local-demo" | "oauth";
  getCurrentUserId(): Promise<string | null>;
}

export interface AICoachAdapter {
  readonly mode: "demo-rule-engine" | "openai" | "gemini";
  isConfiguredOnServer(): boolean;
}

export interface PaymentGatewayAdapter {
  readonly mode: "simulated-demo" | "razorpay" | "stripe";
  isLiveCheckoutEnabled(): boolean;
}

export interface DatabasePersistenceAdapter {
  readonly mode: "localStorage" | "postgres";
}

export const INTEGRATION_STATUS = {
  auth: {
    mode: "local-demo" as const,
    label: "Local Profile Storage (Demo Mode)",
    envRequired: ["AUTH_SECRET", "AUTH_URL"],
  },
  database: {
    mode: "localStorage" as const,
    label: "Browser localStorage (Zod-validated)",
    envRequired: ["DATABASE_URL"],
  },
  aiCoach: {
    mode: "demo-rule-engine" as const,
    label: "Deterministic Rule-Based Coaching Engine (Server fallback ready)",
    envRequired: ["OPENAI_API_KEY or GEMINI_API_KEY"],
  },
  payments: {
    mode: "simulated-demo" as const,
    label: "Simulated Pilot Checkout (No live charges)",
    envRequired: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"],
  },
  notifications: {
    mode: "local-preferences" as const,
    label: "Local Notification Preferences",
    envRequired: ["RESEND_API_KEY"],
  },
};
