"use client";

import { proposalEvent, proposalOrigin } from "@/lib/shared-quote";
import { FormEvent, ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./LeadValidation.module.css";
import { requestOrigin } from "./RequestLink";
import { BaristaAccessories } from "./BaristaAccessories";
import { SITE_EMAIL, SITE_MAILTO } from "@/lib/site-contact";

declare global { interface Window { ym?: (...args: unknown[]) => void } }

export function LeadForm({ form, children, className, style, submitLabel }: { form: "contacts" | "service"; children: ReactNode; className?: string; style?: React.CSSProperties; submitLabel?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [ticket, setTicket] = useState("");
  // Native GET submission before hydration would expose the form in the URL.
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const reportingInvalid = useRef(false);
  const hintId = useId();
  const [invalidHint, setInvalidHint] = useState<{ field: HTMLElement; message: string } | null>(null);
  useEffect(() => {
    if (!invalidHint) return;
    const { field } = invalidHint;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-errormessage", hintId);
    return () => {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-errormessage");
    };
  }, [invalidHint, hintId]);
  const started = useRef(false);
  const edited = useRef(false);
  const pending = useRef(false);
  const failureRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === "sent") resultRef.current?.focus();
    if (state === "error") failureRef.current?.focus();
  }, [state]);
  const measure = useCallback((stage: "view" | "start" | "edit" | "submit" | "invalid" | "error" | "accepted") => {
    const id = process.env.NEXT_PUBLIC_METRIKA_ID;
    if (!id || location.hostname !== "sanremomachines.ru") return;
    // Fixed funnel labels only. No form values, query strings or tickets.
    const source = location.pathname === "/cart/" ? (proposalOrigin()) : location.pathname.startsWith("/parts/") ? (new URLSearchParams(location.search).has("drawing") ? "drawing" : "parts") : location.pathname === "/leasing/" ? "leasing"
      : location.pathname.startsWith("/solutions/") ? "solution"
      : location.pathname.startsWith("/products/") ? "product"
      : location.pathname.startsWith("/dealers/") ? "dealer"
      : location.pathname === "/documents/" ? "documents"
      : location.pathname === "/contacts/" ? requestOrigin() || "contacts" : form;
    try { window.ym?.(Number(id), "params", { lead_form: { [source]: { [stage]: 1 } } }); }
    catch { /* Measurement must not interrupt the request. */ }
  }, [form]);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Count exposure when the actual response field enters the viewport.
    const contact = formRef.current?.querySelector('input[name="contact"]');
    if (!contact || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) return;
      observer.disconnect();
      measure("view");
    }, { threshold: 0.5 });
    observer.observe(contact);
    return () => observer.disconnect();
  }, [measure]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    if (pending.current) return;
    for (const field of element.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[required]:not([type=checkbox]),textarea[required]")) {
      if (!field.value.trim()) field.setCustomValidity("Введите текст вместо пробелов.");
    }
    const contact = element.elements.namedItem("contact");
    if (contact instanceof HTMLInputElement && contact.value.trim()) {
      const value = contact.value.trim();
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      const number = value.replace(/\s*(?:доб\.?|доп\.?|ext\.?|#)\s*\d+$/iu, "");
      const digits = number.replace(/\D/g, "");
      const phone = /^\+?[\d\s().‐‑–—-]+$/.test(number) && digits.length >= 7 && digits.length <= 15;
      if (!phone && !(email && contact.type !== "tel")) {
        contact.setCustomValidity(contact.type === "tel" ? "Проверьте номер телефона." : "Укажите телефон с кодом города или e-mail, например name@example.ru.");
      }
    }
    if (!element.reportValidity()) return;
    setInvalidHint(null);
    pending.current = true;
    measure("submit");
    const data = Object.fromEntries(new FormData(element).entries());
    setState("sending");
    let failure: "network" | "http" | "response" = "network";
    try {
      const endpoint = process.env.NEXT_PUBLIC_LEAD_API_URL || "https://api.carbomapro.ru/v1/contact-leads";
      const response = await fetch(endpoint, { signal: AbortSignal.timeout?.(25000), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, form, page: location.href }) });
      failure = "http";
      if (!response.ok) throw new Error("request failed");
      failure = "response";
      const result = await response.json();
      if (!result || result.ok === false || result.error || !(result.requestId || result.id || result.ok === true)) {
        throw new Error("request rejected");
      }
      setTicket(result.requestId || result.id || ""); setState("sent"); measure("accepted");
      const sharedLease = location.pathname === "/cart/" && String(data.task).startsWith("Расчёт лизинга.");
      if (location.pathname === "/cart/") proposalEvent(proposalOrigin(),sharedLease?"lease_accepted":"invoice_accepted");
      const id = process.env.NEXT_PUBLIC_METRIKA_ID;
      try {
        if (id && location.hostname === "sanremomachines.ru" && window.ym) {
          const origin = form === "contacts" && location.pathname === "/contacts/" ? requestOrigin() : undefined;
          if (origin) window.ym(Number(id), "reachGoal", "lead_sent", { request_origin: origin });
          else window.ym(Number(id), "reachGoal", "lead_sent");
          if (sharedLease || location.pathname === "/leasing/" || data.task === "Лизинг кофемашины Sanremo") window.ym(Number(id), "reachGoal", "leasing_sent");
        }
      } catch { /* A tracking failure must not prompt a duplicate submission. */ }
    } catch (error) {
      setState("error");
      measure("error");
      const id = process.env.NEXT_PUBLIC_METRIKA_ID;
      const reason = error instanceof DOMException && error.name === "TimeoutError" ? "timeout" : failure;
      if (id && location.hostname === "sanremomachines.ru") {
        try { window.ym?.(Number(id), "params", { lead_failure: { [form]: { [reason]: 1 } } }); }
        catch { /* Do not transmit server messages or entered values. */ }
      }
    }
    finally { pending.current = false; }
  }
  if (state === "sent") return <div className="form-result" ref={resultRef} tabIndex={-1} role="status"><p className="eyebrow">{ticket ? `Обращение № ${ticket}` : "Обращение принято"}</p><h3>Заявка отправлена</h3><p>Ответим в рабочее время. Если вопрос срочный, позвоните: <a href="tel:+74953633801">8 (495) 363-38-01</a>.</p><BaristaAccessories placement="lead-success" inset /></div>;
  const hint = invalidHint && <span role="alert" id={hintId} className={styles.hint}>{invalidHint.message}</span>;
  const label = invalidHint?.field.closest("label");
  return <form ref={formRef} method="post" className={className} style={style} onSubmit={submit} aria-busy={state === "sending"}
    onFocus={event => { if (event.target.closest("[data-quote-pdf],[data-share-proposal]")) return; if (!started.current) { started.current = true; measure("start"); } }}
    onInvalid={(event) => {
      const field = event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
      if (field.validity.valueMissing) field.setCustomValidity(field.type === "checkbox" ? "Подтвердите согласие на обработку персональных данных." : `Заполните поле «${field.closest("label")?.querySelector("span")?.textContent || field.name}».`);
      // A single submit can invalidate several fields. Report the first only.
      if (!reportingInvalid.current) {
        reportingInvalid.current = true;
        // Native validation may run microtasks between individual invalid events.
        setTimeout(() => { reportingInvalid.current = false; }, 0);
        measure("invalid");
        setInvalidHint({ field, message: field.validationMessage });
        const reason = field.name === "contact" ? "contact" : field.name === "consent" ? "consent" : "other";
        const id = process.env.NEXT_PUBLIC_METRIKA_ID;
        if (id && location.hostname === "sanremomachines.ru") {
          try { window.ym?.(Number(id), "params", { lead_validation: { [form]: { [reason]: 1 } } }); }
          catch { /* No input data or validation messages in analytics. */ }
        }
      }
    }}
    onInput={(event) => {
      const field = event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
      // Preserve start (focus) for comparison. Track actual entry separately.
      if (!edited.current && (field.name === "contact" || field.name === "name") && field.value.trim()) {
        edited.current = true;
        measure("edit");
      }
      if (field === invalidHint?.field) setInvalidHint(null);
      field.setCustomValidity("");
    }}
    onChange={(event) => (event.target as unknown as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).setCustomValidity("")}
  >{children}{label ? createPortal(hint, label) : hint}<input className="hp-field" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />{state === "error" ? <div className="form-error" ref={failureRef} tabIndex={-1} role="alert">Не удалось подтвердить отправку. Данные остались в форме. Чтобы проверить заявку, позвоните по номеру <a href="tel:+74953633801">8 (495) 363-38-01</a> или напишите на <a href={SITE_MAILTO}>{SITE_EMAIL}</a>. <button type="button" onClick={() => setState("idle")}>Скрыть сообщение</button></div> : null}<button className="btn btn-solid lead-submit" type="submit" disabled={!ready || state === "sending"}>{state === "sending" ? "Отправляем…" : submitLabel ?? (form === "service" ? "Отправить обращение" : "Отправить запрос")}</button></form>;
}
