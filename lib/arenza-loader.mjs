// No script is created until load() is called by an explicit activation.
export function createArenzaLoader({ getSDK, document, timers, src, timeout = 8000 }) {
  let pending = null;
  return function load() {
    const sdk = getSDK();
    if (typeof sdk?.init === 'function') return Promise.resolve(sdk);
    if (pending) return pending;
    pending = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.dataset.arenzaLoader = 'true';
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        timers.clearTimeout(timer);
        script.onload = script.onerror = null;
        const sdk = getSDK();
        if (error || typeof sdk?.init !== 'function') {
          script.remove();
          // Reset after settlement, including synchronous mock append failures.
          queueMicrotask(() => { pending = null; });
          reject(error ?? new Error('sdk_unavailable'));
        } else resolve(sdk);
      };
      const timer = timers.setTimeout(() => finish(new Error('load_timeout')), timeout);
      script.onload = () => finish();
      script.onerror = () => finish(new Error('load_failed'));
      try { document.body.appendChild(script); }
      catch { finish(new Error('load_failed')); }
    });
    return pending;
  };
}
