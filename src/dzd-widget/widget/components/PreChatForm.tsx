import * as React from "react";
import { ArrowRight, Check, ChevronDown, Mail, Search, UserRound, X } from "lucide-react";
import { callingCode, countries, countryFlag, validateContact, validateWhatsAppNumber } from "../contact-validation.mjs";
import { renderRobot } from "../robot.mjs";
import dzdMark from "../../assets/dzd-mark.png";
import "../prechat.css";

export type Contact = { name: string; email: string; phone: string; country: string };
type Props = { initial?: Contact | null; onComplete: (contact: Contact) => void | Promise<void>; onCancel?: () => void };
type Errors = Partial<Record<"name" | "email" | "phone", string>>;
const robotSvg = renderRobot(0);
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const aliases: Record<string, string> = { GB: "uk britain", US: "usa america", AE: "uae", LK: "sri lanka" };
const regions = countries.map((code: string) => ({
  code, name: regionNames.of(code) || code, dial: callingCode(code),
})).sort((a: {name:string}, b: {name:string}) => a.name.localeCompare(b.name));

function CountryPicker({ country, onChange }: { country: string; onChange: (country: string) => void }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const [position, setPosition] = React.useState<React.CSSProperties>({});
  const wrap = React.useRef<HTMLDivElement>(null);
  const trigger = React.useRef<HTMLButtonElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const selected = regions.find((r: {code:string}) => r.code === country) || regions[0];
  const term = query.trim().toLowerCase();
  const filtered = regions.filter((r: { name:string; code:string; dial:string }) =>
    [r.name, r.code, "+" + r.dial, aliases[r.code] || ""].some(s => s.toLowerCase().includes(term)));

  const place = React.useCallback(() => {
    const rect = trigger.current?.getBoundingClientRect();
    const panel = trigger.current?.closest("[data-dzd-widget-panel]")?.getBoundingClientRect();
    if (!rect) return;
    const bounds = panel || { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth, width: window.innerWidth };
    const above = rect.top - bounds.top - 58;
    const below = bounds.bottom - rect.bottom - 38;
    const up = below < 250 && above > below;
    const height = Math.max(80, Math.min(280, up ? above : below));
    const width = Math.min(340, bounds.width - 24);
    const next = { position: "fixed" as const, width, maxHeight: height,
      left: Math.max(bounds.left + 12, Math.min(rect.left, bounds.right - width - 12)),
      top: up ? rect.top - height - 5 : rect.bottom + 5 };
    setPosition(previous => previous.left === next.left && previous.top === next.top &&
      previous.width === next.width && previous.maxHeight === next.maxHeight ? previous : next);
  }, []);

  React.useLayoutEffect(() => {
    if (!open) return;
    place();
    search.current?.focus();
    const outside = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  React.useEffect(() => {
    const container = list.current;
    const option = container?.children[active] as HTMLElement | undefined;
    if (!container || !option) return;
    if (option.offsetTop < container.scrollTop) container.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > container.scrollTop + container.clientHeight)
      container.scrollTop = option.offsetTop + option.offsetHeight - container.clientHeight;
  }, [active, query, open, position.maxHeight]);

  function choose(code: string) {
    onChange(code); setOpen(false); setQuery(""); trigger.current?.focus();
  }
  function toggle() {
    if (open) { setOpen(false); return; }
    setQuery("");
    setActive(Math.max(0, regions.findIndex((r: {code:string}) => r.code === country)));
    setOpen(true);
  }
  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); trigger.current?.focus(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); setActive(i => Math.max(0, Math.min(filtered.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === "Enter") {
      e.preventDefault(); if (filtered[active]) choose(filtered[active].code);
    } else if (e.key === "Tab") setOpen(false);
  }
  return <div className="dzd-country" ref={wrap}>
    <button ref={trigger} type="button" className="dzd-country-trigger" aria-label={`Country code, ${selected.name}, +${selected.dial}`}
      aria-expanded={open} aria-controls={open ? id + "-list" : undefined} onClick={toggle}>
      <span className="dzd-flag" aria-hidden="true">{countryFlag(country)}</span>
      <span>+{selected.dial}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {open && <div className="dzd-country-menu" style={position}>
      <div className="dzd-country-search"><Search size={16} aria-hidden="true" />
        <input ref={search} role="combobox" aria-label="Search countries" aria-expanded="true"
          aria-controls={id + "-list"} aria-activedescendant={filtered[active] ? id + "-" + filtered[active].code : undefined}
          value={query} placeholder="Search country or code" onChange={e => { setQuery(e.target.value); setActive(0); }} onKeyDown={handleKey} />
      </div>
      <div className="dzd-country-list" role="listbox" id={id + "-list"} aria-label="Countries" ref={list}>
        {filtered.length === 0 ? <div className="dzd-country-empty">No countries found</div> : filtered.map((r: {code:string; name:string; dial:string}, i: number) =>
          <div key={r.code} id={id + "-" + r.code} role="option" aria-selected={r.code === country}
            className={"dzd-country-option" + (active === i ? " active" : "")}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(r.code)}>
            <span className="dzd-flag" aria-hidden="true">{countryFlag(r.code)}</span>
            <span className="dzd-country-name">{r.name}</span><span className="dzd-dial">+{r.dial}</span>
            {r.code === country && <Check size={15} aria-hidden="true" />}
          </div>)}
      </div>
    </div>}
  </div>;
}

export function PreChatForm({ initial, onComplete, onCancel }: Props) {
  const [values, setValues] = React.useState<Contact>(() => initial || { name: "", email: "", phone: "", country: "LK" });
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitted, setSubmitted] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");
  const nameRef = React.useRef<HTMLInputElement>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const phoneRef = React.useRef<HTMLInputElement>(null);
  function update(key: keyof Contact, value: string) {
    setValues(v => ({ ...v, [key]: value }));
    const field = key === "country" ? "phone" : key as keyof Errors;
    setErrors(e => ({ ...e, [field]: undefined }));
  }
  function checkField(field: keyof Errors) {
    if (!values[field].trim() && !submitted) return;
    const result = validateContact(values);
    setErrors(e => ({ ...e, [field]: result.errors[field] }));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSubmitted(true);
    const result = validateContact(values);
    setErrors(result.errors);
    if (result.errors.name) { nameRef.current?.focus(); return; }
    if (result.errors.email) { emailRef.current?.focus(); return; }
    if (result.errors.phone) { phoneRef.current?.focus(); return; }
    setSaving(true); setSaveError("");
    try { await onComplete({ name: values.name.trim(), email: values.email.trim(), phone: result.number, country: values.country }); }
    catch (e) { setSaveError(e instanceof Error ? e.message : "Could not save details. Please try again."); }
    finally { setSaving(false); }
  }
  return <div className="dzd-prechat">
    <div className="dzd-prechat-scroll">
      <form className="dzd-prechat-form" noValidate onSubmit={submit}>
        <div className="dzd-prechat-robot" aria-hidden="true" dangerouslySetInnerHTML={{ __html: robotSvg }} />
        <h2>{onCancel ? "Edit contact details" : "Start a conversation"}</h2>
        <p className="dzd-prechat-subtitle">Enter your details to chat with DzD Marketing AI.</p>
        <div className="dzd-field">
          <label htmlFor="dzd-contact-name">Full name</label>
          <div className={"dzd-input" + (errors.name ? " invalid" : "")}><UserRound size={18} aria-hidden="true" />
            <input id="dzd-contact-name" ref={nameRef} autoComplete="name" placeholder="Your full name" maxLength={100}
              value={values.name} onChange={e => update("name", e.target.value)} onBlur={() => checkField("name")}
              aria-invalid={!!errors.name} aria-describedby={errors.name ? "dzd-name-error" : undefined} required />
          </div>
          {errors.name && <span className="dzd-field-error" id="dzd-name-error">{errors.name}</span>}
        </div>
        <div className="dzd-field">
          <label htmlFor="dzd-contact-email">Email address</label>
          <div className={"dzd-input" + (errors.email ? " invalid" : "")}><Mail size={18} aria-hidden="true" />
            <input id="dzd-contact-email" ref={emailRef} type="email" autoComplete="email" placeholder="you@example.com"
              value={values.email} onChange={e => update("email", e.target.value)} onBlur={() => checkField("email")}
              aria-invalid={!!errors.email} aria-describedby={errors.email ? "dzd-email-error" : undefined} required />
          </div>
          {errors.email && <span className="dzd-field-error" id="dzd-email-error">{errors.email}</span>}
        </div>
        <div className="dzd-field">
          <label htmlFor="dzd-contact-phone">WhatsApp number</label>
          <div className={"dzd-input dzd-phone-input" + (errors.phone ? " invalid" : "")}>
            <CountryPicker country={values.country} onChange={c => update("country", c)} />
            <input id="dzd-contact-phone" ref={phoneRef} type="tel" inputMode="tel" autoComplete="tel-national"
              maxLength={40} placeholder={values.country === "LK" ? "77 123 4567" : "Phone number"}
              value={values.phone} onChange={e => update("phone", e.target.value)} onBlur={() => checkField("phone")}
              aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "dzd-phone-error" : undefined} required />
          </div>
          {errors.phone && <span className="dzd-field-error" id="dzd-phone-error">{errors.phone}</span>}
        </div>
        <button className="dzd-start-chat" type="submit" disabled={saving}>{saving ? "Saving…" : onCancel ? "Save details" : "Start chat"} <ArrowRight size={18} aria-hidden="true" /></button>
        {saveError && <p role="alert" className="dzd-field-error">{saveError}</p>}
        {onCancel && <button className="dzd-cancel-contact" type="button" onClick={onCancel}><X size={15} aria-hidden="true" /> Cancel</button>}
      </form>
    </div>
    <div className="dzd-prechat-footer"><img src={dzdMark} alt="" /> Powered by DzD Marketing AI</div>
  </div>;
}
