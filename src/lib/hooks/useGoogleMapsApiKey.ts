import { useCallback, useEffect, useState } from 'react';

export type MapsKeyLoadError = 'network' | 'unavailable' | null;

function sanitizeCandidateKey(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (
    lower === 'undefined' ||
    lower === 'null' ||
    lower === 'your_api_key' ||
    lower === 'replace_me' ||
    trimmed.length < 15
  ) {
    return '';
  }
  return trimmed;
}

const BUILD_TIME_MAPS_KEY = sanitizeCandidateKey(
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ||
    (import.meta.env.VITE_MAPS_API_KEY as string | undefined)
);

interface KeyFetchOutcome {
  apiKey: string;
  error: MapsKeyLoadError;
}

let cachedRuntimeKey: string | null = BUILD_TIME_MAPS_KEY || null;
let lastOutcome: KeyFetchOutcome | null = cachedRuntimeKey
  ? { apiKey: cachedRuntimeKey, error: null }
  : null;
let pendingKeyPromise: Promise<KeyFetchOutcome> | null = null;

async function fetchRuntimeMapsApiKey(forceRefresh = false): Promise<KeyFetchOutcome> {
  if (!forceRefresh && cachedRuntimeKey !== null) {
    return { apiKey: cachedRuntimeKey, error: null };
  }

  if (forceRefresh) {
    pendingKeyPromise = null;
  }

  if (!pendingKeyPromise) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId =
      controller !== null
        ? window.setTimeout(() => {
            controller.abort();
          }, 5000)
        : null;

    pendingKeyPromise = fetch('/api/maps-config', {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    })
      .then(async (res): Promise<KeyFetchOutcome> => {
        if (!res.ok) {
          return {
            apiKey: '',
            error: res.status === 404 ? 'unavailable' : 'network',
          };
        }
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          return { apiKey: '', error: 'unavailable' };
        }
        const data = (await res.json().catch(() => null)) as { apiKey?: unknown } | null;
        const resolved = sanitizeCandidateKey(
          typeof data?.apiKey === 'string' ? data.apiKey : ''
        );
        return resolved
          ? { apiKey: resolved, error: null }
          : { apiKey: '', error: 'unavailable' };
      })
      .catch((): KeyFetchOutcome => ({ apiKey: '', error: 'network' }))
      .finally(() => {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
      });
  }

  const outcome = await pendingKeyPromise;
  lastOutcome = outcome;
  if (outcome.apiKey) {
    cachedRuntimeKey = outcome.apiKey;
  } else {
    pendingKeyPromise = null;
  }
  return outcome;
}

export function useGoogleMapsApiKey(): {
  apiKey: string;
  isResolving: boolean;
  error: MapsKeyLoadError;
  retry: () => void;
} {
  const [apiKey, setApiKey] = useState<string>(cachedRuntimeKey ?? '');
  const [error, setError] = useState<MapsKeyLoadError>(
    cachedRuntimeKey ? null : (lastOutcome?.error ?? null)
  );
  const [isResolving, setIsResolving] = useState<boolean>(cachedRuntimeKey === null);
  const [retryCount, setRetryCount] = useState<number>(0);

  const retry = useCallback(() => {
    setError(null);
    setIsResolving(true);
    setRetryCount((c) => c + 1);
  }, []);

  useEffect(() => {
    if (cachedRuntimeKey !== null) {
      setApiKey(cachedRuntimeKey);
      setError(null);
      setIsResolving(false);
      return;
    }

    let cancelled = false;
    setIsResolving(true);
    void fetchRuntimeMapsApiKey(retryCount > 0).then((outcome) => {
      if (cancelled) return;
      setApiKey(outcome.apiKey);
      setError(outcome.error);
      setIsResolving(false);
    });

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  return { apiKey, isResolving, error, retry };
}
