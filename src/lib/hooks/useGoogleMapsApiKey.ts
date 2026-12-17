import { useEffect, useState } from 'react';

const BUILD_TIME_MAPS_KEY = (
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ||
  (import.meta.env.VITE_MAPS_API_KEY as string | undefined) ||
  ''
).trim();

let cachedRuntimeKey: string | null = BUILD_TIME_MAPS_KEY || null;
let pendingKeyPromise: Promise<string> | null = null;

async function fetchRuntimeMapsApiKey(): Promise<string> {
  if (cachedRuntimeKey !== null) {
    return cachedRuntimeKey;
  }

  if (!pendingKeyPromise) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId =
      controller !== null
        ? window.setTimeout(() => {
            controller.abort();
          }, 4500)
        : null;

    pendingKeyPromise = fetch('/api/maps-config', {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    })
      .then(async (res) => {
        if (!res.ok) return '';
        const data = (await res.json()) as { apiKey?: string };
        return typeof data?.apiKey === 'string' ? data.apiKey.trim() : '';
      })
      .catch(() => '')
      .finally(() => {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
      });
  }

  const resolved = await pendingKeyPromise;
  if (resolved) {
    cachedRuntimeKey = resolved;
  } else {
    pendingKeyPromise = null;
  }
  return resolved;
}

export function useGoogleMapsApiKey(): {
  apiKey: string;
  isResolving: boolean;
} {
  const [apiKey, setApiKey] = useState<string>(cachedRuntimeKey ?? '');
  const [isResolving, setIsResolving] = useState<boolean>(cachedRuntimeKey === null);

  useEffect(() => {
    if (cachedRuntimeKey !== null) {
      setApiKey(cachedRuntimeKey);
      setIsResolving(false);
      return;
    }

    let cancelled = false;
    setIsResolving(true);
    void fetchRuntimeMapsApiKey().then((resolved) => {
      if (cancelled) return;
      setApiKey(resolved);
      setIsResolving(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { apiKey, isResolving };
}
