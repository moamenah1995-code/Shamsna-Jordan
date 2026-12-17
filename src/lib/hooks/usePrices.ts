import { useCallback, useEffect, useState } from 'react';
import { setLiveMarketPriceBenchmarks } from '../../data/marketPriceIndex';
import { DEFAULT_PRICE_DATA } from '../prices/defaultPrices';
import type { PriceData } from '../prices/types';

interface SharedPriceStore {
  data: PriceData;
  source: 'live_api' | 'fallback';
  versionTick: number;
  lastError: string | null;
  fetchedOnce: boolean;
}

const store: SharedPriceStore = {
  data: DEFAULT_PRICE_DATA,
  source: 'fallback',
  versionTick: 0,
  lastError: null,
  fetchedOnce: false,
};

let inflightPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function applyPriceDataToMarketIndex(next: PriceData, source: 'live_api' | 'fallback') {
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

async function fetchAndUpdatePrices(forceFresh: boolean): Promise<void> {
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
        throw new Error('تعذر جلب الأسعار من الخادم');
      }
      const parsed = (await response.json()) as PriceData;
      if (!parsed || typeof parsed !== 'object' || !parsed.prices_jod) {
        throw new Error('صيغة بيانات الأسعار غير مكتملة');
      }
      store.lastError = null;
      store.fetchedOnce = true;
      applyPriceDataToMarketIndex(parsed, 'live_api');
    } catch (err) {
      store.fetchedOnce = true;
      store.lastError =
        err instanceof Error
          ? `${err.message} — تم استخدام الأسعار المرجعية الافتراضية.`
          : 'تعذر تحديث الأسعار — تم استخدام الأسعار المرجعية الافتراضية.';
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
  };
}
