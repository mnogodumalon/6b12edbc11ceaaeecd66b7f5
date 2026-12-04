import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface UmweltNewsletter {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    einwilligung?: boolean;
    angemeldet_am?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface BeschwerdenLaermUndGeruch {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    art?: LookupValue;
    zeitpunkt?: string; // Format: YYYY-MM-DD oder ISO String
    zeitpunkt_sekunden?: string;
    staerke?: LookupValue;
    laermquelle?: string;
    geruchsart?: string;
    beschreibung?: string;
    ort?: GeoLocation; // { lat, long, info }
    vorname?: string;
    nachname?: string;
    email?: string;
    newsletter_wunsch?: boolean;
  };
}

export const APP_IDS = {
  UMWELT_NEWSLETTER: '6b12edaaaf71efd4322ae11d',
  BESCHWERDEN_LAERM_UND_GERUCH: '6b12edace98342694b073fdf',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'beschwerden_laerm_und_geruch': {
    art: [{ key: "laerm", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'art', "laerm") ?? "Lärm"; } }, { key: "geruch", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'art', "geruch") ?? "Geruch"; } }],
    staerke: [{ key: "staerke_1", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'staerke', "staerke_1") ?? "1"; } }, { key: "staerke_2", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'staerke', "staerke_2") ?? "2"; } }, { key: "staerke_3", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'staerke', "staerke_3") ?? "3"; } }, { key: "staerke_4", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'staerke', "staerke_4") ?? "4"; } }, { key: "staerke_5", get label() { return lookupLabel('beschwerden_laerm_und_geruch', 'staerke', "staerke_5") ?? "5"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'umwelt_newsletter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'einwilligung': 'bool',
    'angemeldet_am': 'date/datetimeminute',
  },
  'beschwerden_laerm_und_geruch': {
    'art': 'lookup/radio',
    'zeitpunkt': 'date/datetimeminute',
    'zeitpunkt_sekunden': 'string/text',
    'staerke': 'lookup/radio',
    'laermquelle': 'string/text',
    'geruchsart': 'string/text',
    'beschreibung': 'string/textarea',
    'ort': 'geo',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'newsletter_wunsch': 'bool',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateUmweltNewsletter = StripLookup<UmweltNewsletter['fields']>;
export type CreateBeschwerdenLaermUndGeruch = StripLookup<BeschwerdenLaermUndGeruch['fields']>;