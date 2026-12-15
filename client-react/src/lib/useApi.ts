import { useCallback, useEffect, useState } from 'react';
import { ApiError, requestJson } from './http';

type Result<T> = { key: string; data: T | null; status: number };

// Loads JSON from the API when the component appears or the path changes.
export function useApi<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const key = `${attempt} ${path}`;

  useEffect(() => {
    const controller = new AbortController();
    requestJson<T>(path, { signal: controller.signal })
      .then((data) => setResult({ key, data, status: 200 }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ key, data: null, status: error instanceof ApiError ? error.status : 0 });
      });
    return () => controller.abort();
  }, [path, key]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  // A result for an earlier path counts as still loading.
  const current = result?.key === key ? result : null;
  return { data: current?.data ?? null, status: current?.status, loading: !current, reload };
}
