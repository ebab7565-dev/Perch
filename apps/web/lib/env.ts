/**
 * Environment validation (names only — never log values).
 *
 * Production mode is the explicit PERCH_PRODUCTION_MODE=1 flag, NOT
 * NODE_ENV=production: `next build` runs with NODE_ENV=production in CI and
 * must not require hosted secrets. A real deployment sets
 * PERCH_PRODUCTION_MODE=1 plus the required names below; missing names fail
 * loud at startup instead of silently falling back to the dev JSON store.
 */
export type EnvMap = Record<string, string | undefined>;

/** Required before any production-mode run. Values live in hosting secrets. */
export const REQUIRED_PRODUCTION_ENV = ["DATABASE_URL", "AUTH_SECRET"] as const;
/** Documented in .env.example; required only when their feature is enabled. */
export const OPTIONAL_ENV = [
  "SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY",
  "EMAIL_PROVIDER_API_KEY", "EMAIL_INBOUND_WEBHOOK_SECRET",
  "PTV_API_KEY", "SENTRY_DSN", "NEXT_PUBLIC_SITE_URL",
  "PERCH_PRODUCTION_MODE", "PERCH_STAGING", "PERCH_ALLOW_DEV_MODERATION", "PERCH_REPOSITORY",
  "PERCH_DEV_STORE",
] as const;

export function isProductionMode(env: EnvMap = process.env): boolean {
  return env.PERCH_PRODUCTION_MODE === "1";
}

/**
 * Staging is an explicit, safe preview mode (PERCH_STAGING=1), distinct
 * from production: noindex/robots blocked, in-memory store only (nothing
 * persists, no database, no secrets), dev moderation forced off, and the
 * labelled illustrative seed may be shown via the explicit toggle.
 * Staging and production together is a configuration error, never a
 * silent precedence rule.
 */
export function isStagingMode(env: EnvMap = process.env): boolean {
  return env.PERCH_STAGING === "1";
}

export interface EnvValidation { ok: boolean; missing: string[]; warnings: string[]; }

export function validateEnv(env: EnvMap = process.env): EnvValidation {
  const missing: string[] = [];
  const warnings: string[] = [];
  if (isStagingMode(env) && isProductionMode(env))
    missing.push("PERCH_STAGING and PERCH_PRODUCTION_MODE cannot both be 1");
  if (isStagingMode(env) && env.PERCH_ALLOW_DEV_MODERATION === "1")
    warnings.push("PERCH_ALLOW_DEV_MODERATION is set but ignored in staging mode");
  if (isProductionMode(env)) {
    for (const name of REQUIRED_PRODUCTION_ENV)
      if (!env[name]?.trim()) missing.push(name);
    if (env.PERCH_ALLOW_DEV_MODERATION === "1")
      warnings.push("PERCH_ALLOW_DEV_MODERATION is set but ignored in production mode");
  }
  if (!isStagingMode(env) && env.PERCH_REPOSITORY === "postgres" && !env.DATABASE_URL?.trim())
    missing.push("DATABASE_URL");
  if (env.PERCH_REPOSITORY && !["dev-json", "memory", "postgres"].includes(env.PERCH_REPOSITORY))
    warnings.push(`PERCH_REPOSITORY=${env.PERCH_REPOSITORY} is not a known adapter (dev-json|memory|postgres)`);
  return { ok: missing.length === 0, missing: [...new Set(missing)], warnings };
}

/** Throws with missing NAMES only (never values) in production mode. */
export function assertProductionEnv(env: EnvMap = process.env): void {
  const { ok, missing } = validateEnv(env);
  if (!ok)
    throw new Error(
      `Perch production mode is missing required environment variables: ${missing.join(", ")}. ` +
      "Set them in hosting secrets (see .env.example for names). Refusing to fall back to dev storage.",
    );
}
