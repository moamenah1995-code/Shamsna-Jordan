import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface PriceLastmodState {
  hash: string;
  lastChangedDate: string; // YYYY-MM-DD
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Validates and extracts a strict YYYY-MM-DD date string if present. */
export function extractIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const candidate = value.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(candidate)) return null;
  const parsed = new Date(`${candidate}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : candidate;
}

/**
 * Computes a deterministic SHA-256 hash over the actual economic/pricing values
 * inside data/prices.json, intentionally ignoring volatile metadata fields such as
 * `last_updated`, `version`, `label_ar`, and `index_code` so cosmetic re-saves or
 * rebuilds without real value changes never bump sitemap <lastmod>.
 */
export function computeMarketPriceDataHash(parsed: Record<string, unknown>): string {
  const canonicalSubset = {
    prices_jod: parsed.prices_jod ?? null,
    turnkey_benchmarks_jod_per_wp: parsed.turnkey_benchmarks_jod_per_wp ?? null,
    financial_assumptions: parsed.financial_assumptions ?? null,
    tariff_brackets: parsed.tariff_brackets ?? null,
    inverter_brands: parsed.inverter_brands ?? null,
    battery_brands: parsed.battery_brands ?? null,
  };
  const serialized = JSON.stringify(canonicalSubset);
  return crypto.createHash('sha256').update(serialized).digest('hex');
}

function readStateFile(statePath: string): PriceLastmodState | null {
  try {
    const raw = fs.readFileSync(statePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PriceLastmodState>;
    const validDate = extractIsoDate(parsed.lastChangedDate);
    if (typeof parsed.hash === 'string' && parsed.hash.length === 64 && validDate) {
      return { hash: parsed.hash, lastChangedDate: validDate };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStateFileAtomic(statePath: string, state: PriceLastmodState): void {
  const dir = path.dirname(statePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${statePath}.tmp`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(state, null, 2)}\n`, 'utf-8');
  fs.renameSync(tmpPath, statePath);
}

/**
 * Resolves the genuine last-modified date (YYYY-MM-DD) for price-driven pages.
 * - If data/prices.json fails to load or is invalid: preserves the previous state date.
 * - If the pricing values hash matches the stored state: preserves the previous date
 *   (even if `last_updated` timestamp changed or the app was rebuilt).
 * - If the pricing values hash actually changed: updates and persists the new date
 *   (preferring the valid date in `parsed.last_updated`, else today's UTC YYYY-MM-DD).
 */
export function resolvePriceDrivenLastmod(
  pricesPath: string,
  statePath: string
): string | null {
  const existingState = readStateFile(statePath);

  let parsed: Record<string, unknown>;
  try {
    const raw = fs.readFileSync(pricesPath, 'utf-8');
    const json = JSON.parse(raw);
    if (!json || typeof json !== 'object' || !('prices_jod' in json)) {
      return existingState?.lastChangedDate ?? null;
    }
    parsed = json as Record<string, unknown>;
  } catch {
    return existingState?.lastChangedDate ?? null;
  }

  const nextHash = computeMarketPriceDataHash(parsed);
  if (existingState && existingState.hash === nextHash) {
    return existingState.lastChangedDate;
  }

  const sourceDate =
    extractIsoDate(parsed.last_updated) ?? new Date().toISOString().split('T')[0];

  const nextState: PriceLastmodState = {
    hash: nextHash,
    lastChangedDate: sourceDate,
  };

  try {
    writeStateFileAtomic(statePath, nextState);
  } catch {
    // Non-fatal in read-only runtimes; still return computed real source date.
  }

  return nextState.lastChangedDate;
}

/**
 * Returns the exact YYYY-MM-DD <lastmod> for a sitemap page entry:
 * - Price-driven pages use the later of `staticLastmod` and `priceLastmod`.
 * - Static pages strictly preserve their own `staticLastmod`.
 */
export function resolveEffectiveLastmod(
  page: { lastmod?: string; usesMarketPrices?: boolean },
  priceLastmod: string | null
): string | null {
  const staticDate = extractIsoDate(page.lastmod);
  if (!page.usesMarketPrices || !priceLastmod) {
    return staticDate;
  }
  const validPriceDate = extractIsoDate(priceLastmod);
  if (!validPriceDate) return staticDate;
  if (!staticDate) return validPriceDate;
  return validPriceDate > staticDate ? validPriceDate : staticDate;
}
