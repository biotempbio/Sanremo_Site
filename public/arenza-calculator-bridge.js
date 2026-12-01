// Runs only inside the sandboxed calculator; no access to the parent document/storage.
(() => {
  const token = new URLSearchParams(location.search).get("partner_token");
  let targetOrigin;
  try { targetOrigin = new URL(document.referrer).origin; } catch { return; }
  if (!/^https?:\/\//.test(targetOrigin)) return;
  let scheduled = false;
  let lastHeight = 0;
  const measure = () => {
    scheduled = false;
    const height = Math.min(5000, Math.max(200, Math.ceil(document.body.getBoundingClientRect().height)));
    if (height !== lastHeight) {
      lastHeight = height;
      window.parent.postMessage(["setHeight", height], targetOrigin);
    }
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(measure);
  };
  new ResizeObserver(schedule).observe(document.body);
  window.addEventListener("resize", schedule);
  document.fonts.ready.then(schedule);
  if (!token || typeof window.ArenzaPartnerWidget?.init !== "function") {
    const message = document.createElement("p");
    message.textContent = "Для расчёта заполните заявку на лизинг ниже.";
    document.body.appendChild(message);
  } else {
    window.ArenzaPartnerWidget.init({ token, url: new URL("/leasing/", targetOrigin).href });
  }
  schedule();
})();
