// useApi: loads data and reports one of three states every page needs:
// "loading", "success" or "error". "deps" works like a useEffect list:
// when a value in it changes, the data loads again.
import { useCallback, useEffect, useRef, useState } from 'react';

export function useApi(loader, deps) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const requestKey = `${JSON.stringify(deps)}#${attempt}`;

  // Always call the newest loader without restarting the request on every render.
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    let active = true;
    loaderRef
      .current()
      .then((data) => active && setResult({ key: requestKey, data, error: null }))
      .catch((error) => active && setResult({ key: requestKey, data: null, error }));
    return () => {
      active = false;
    };
  }, [requestKey]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Until the answer for the current request arrives, we are loading.
  if (result.key !== requestKey) return { status: 'loading', data: null, error: null, retry };
  if (result.error) return { status: 'error', data: null, error: result.error, retry };
  return { status: 'success', data: result.data, error: null, retry };
}
