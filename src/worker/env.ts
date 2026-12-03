import type { Actor } from '../shared/perm';

export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  ASSETS: Fetcher;
  /** Public address of the app, e.g. https://fleet.example.gy. Used for the same-origin check. */
  APP_URL: string;
  /** PBKDF2 iterations for new password hashes. Calibrated for the Workers Free 10 ms CPU limit. See docs/SECURITY.md. */
  PBKDF2_ITERATIONS?: string;
  /**
   * The home agency (default 'GEMA'). Its system administrators also run the whole site: they add and manage agencies, use backups
   * (which cover every agency) and switch site-wide features. Set in wrangler.jsonc, so it changes only with a code update.
   */
  HOME_AGENCY?: string;
  /** Old name of HOME_AGENCY, still read so an existing wrangler.jsonc keeps working. */
  SUPERUSER_AGENCY?: string;
  /**
   * "true" lets a site administrator turn photo and PDF uploads on (Setup > Features). Anything else keeps uploads off for everyone,
   * whatever the switch says, so this copy of the app never stores files in R2. Set in wrangler.jsonc.
   */
  UPLOADS_ALLOWED?: string;
  /** Secret (never in wrangler.jsonc): Resend API key. Set with `npx wrangler secret put RESEND_API_KEY`. See docs/EMAIL.md. */
  RESEND_API_KEY?: string;
  /** Sender shown on emails, e.g. "Fleet maintenance <no-reply@example.org>" (the same for every agency). An address on a domain verified in Resend. */
  MAIL_FROM?: string;
  /** DEVELOPMENT ONLY. "1" saves emails to R2 instead of sending them, and only when APP_URL is localhost. Never set in wrangler.jsonc. */
  MAIL_SINK?: string;
}

export interface AuthUser extends Actor {
  mustChangePassword: boolean;
  sessionId: string;
  /** Name of the agency the request works in (`agencyId`) and of the account's own agency. */
  agencyName: string;
  homeAgencyName: string;
}

export type AppEnv = { Bindings: Env; Variables: { user: AuthUser; ctx: ExecutionContext } };

/** The home agency code (upper case). */
export const homeAgency = (env: { HOME_AGENCY?: string; SUPERUSER_AGENCY?: string }): string =>
  (String(env.HOME_AGENCY ?? env.SUPERUSER_AGENCY ?? '').trim().toUpperCase() || 'GEMA');

/**
 * Is this account a site administrator: a system administrator whose account belongs to the home agency? Site administrators have
 * every permission and also manage agencies, backups and features. `agencyId` is the account's own agency (users.agency_id), never the
 * agency being viewed. A system administrator of any other agency has every permission in their own agency only.
 */
export function isSiteAdminAccount(env: { HOME_AGENCY?: string; SUPERUSER_AGENCY?: string }, role: string | null | undefined, agencyId: string | null | undefined): boolean {
  return role === 'system_admin' && String(agencyId ?? '').toUpperCase() === homeAgency(env);
}

/** May uploads be turned on in this copy of the app at all? Only when UPLOADS_ALLOWED is "true". */
export const uploadsAllowed = (env: { UPLOADS_ALLOWED?: string }): boolean => String(env.UPLOADS_ALLOWED ?? '').trim().toLowerCase() === 'true';
