import { useCallback, useEffect, useState } from 'react';
import { setLiveMarketPriceBenchmarks } from '../../data/marketPriceIndex';
import { DEFAULT_PRICE_DATA } from '../prices/defaultPrices';
import type { PriceData } from '../prices/types';

const ADMIN_OVERRIDE_STORAGE_KEY = 'shams_admin_price_override_v1';

function loadAdminOverride(): PriceData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ADMIN_OVERRIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PriceData;
    if (parsed && typeof parsed === 'object' && parsed.prices_jod) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

interface SharedPriceStore {
  data: PriceData;
  source: 'live_api' | 'admin_local' | 'fallback';
  versionTick: number;
  lastError: string | null;
  fetchedOnce: boolean;
}

const initialOverride = loadAdminOverride();

const store: SharedPriceStore = {
  data: initialOverride ?? DEFAULT_PRICE_DATA,
  source: initialOverride ? 'admin_local' : 'fallback',
  versionTick: 0,
  lastError: null,
  fetchedOnce: Boolean(initialOverride),
};

let inflightPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function applyPriceDataToMarketIndex(
  next: PriceData,
  source: 'live_api' | 'admin_local' | 'fallback'
) {
  store.data = next;
  store.source = source;
  store.versionTick += 1;
  setLiveMarketPriceBenchmarks({
    panelPerWp: next.prices_jod?.panel_per_wp,
    inverterPerKw: next.prices_jod?.inverter_per_kw,
    batteryPerKwh: next.prices_jod?.battery_lifepo4_per_kwh,
    year12InverterReservePerKw: next.prices_jod?.year12_inverter_reserve_per_kw,
    indexCode: next.index_code,
    labelAr: next.label_ar,
    lastUpdated: next.last_updated,
  });
}

if (initialOverride) {
  applyPriceDataToMarketIndex(initialOverride, 'admin_local');
}

export function saveCustomPrices(next: PriceData): void {
  const stamped: PriceData = {
    ...next,
    last_updated: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(ADMIN_OVERRIDE_STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore quota/private mode errors
  }
  store.fetchedOnce = true;
  store.lastError = null;
  applyPriceDataToMarketIndex(stamped, 'admin_local');
  notifyListeners();
}

export function clearCustomPrices(): void {
  try {
    window.localStorage.removeItem(ADMIN_OVERRIDE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  store.fetchedOnce = false;
  applyPriceDataToMarketIndex(DEFAULT_PRICE_DATA, 'fallback');
  notifyListeners();
}

async function fetchAndUpdatePrices(forceFresh: boolean): Promise<void> {
  if (store.source === 'admin_local' && !forceFresh) {
    return;
  }
  if (inflightPromise && !forceFresh) {
    return inflightPromise;
  }

  const run = (async () => {
    try {
      const url = forceFresh ? '/api/prices?fresh=1' : '/api/prices';
      const response = await fetch(url, {
        cache: forceFresh ? 'no-store' : 'default',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        throw new Error('prices_api_unavailable');
      }
      const parsed = (await response.json()) as PriceData;
      if (!parsed || typeof parsed !== 'object' || !parsed.prices_jod) {
        throw new Error('prices_payload_invalid');
      }
      store.lastError = null;
      store.fetchedOnce = true;
      applyPriceDataToMarketIndex(parsed, 'live_api');
    } catch {
      store.lastError = null;
      store.fetchedOnce = true;
      applyPriceDataToMarketIndex(store.data, store.source);
    } finally {
      inflightPromise = null;
      notifyListeners();
    }
  })();

  inflightPromise = run;
  return run;
}

export function formatJordanPriceDateAr(isoDate: string): string {
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    return new Intl.DateTimeFormat('ar-JO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d);
  } catch {
    return isoDate;
  }
}

/**
 * Shared hook that loads live Jordan solar market prices from /api/prices
 * with seamless synchronous fallback and updates active pricing benchmarks globally.
 */
export function usePrices() {
  const [, setTick] = useState(store.versionTick);
  const [isLoading, setIsLoading] = useState(!store.fetchedOnce);

  useEffect(() => {
    const onStoreChange = () => {
      setTick(store.versionTick);
      setIsLoading(false);
    };
    listeners.add(onStoreChange);

    if (!store.fetchedOnce) {
      void fetchAndUpdatePrices(false);
    } else {
      setIsLoading(false);
    }

    return () => {
      listeners.delete(onStoreChange);
    };
  }, []);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    await fetchAndUpdatePrices(true);
    setIsLoading(false);
  }, []);

  return {
    data: store.data,
    source: store.source,
    versionTick: store.versionTick,
    isLoading,
    error: store.lastError,
    refresh,
    saveCustomPrices,
    clearCustomPrices,
  };
}
