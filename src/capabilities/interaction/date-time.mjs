/** Calendar dates and wall-clock times remain independent of the viewer's time zone. */
import { validationMessage } from "./validation-messages.mjs";

const pad = value => String(value).padStart(2, "0");
const dateOrders = new Set(["ymd", "dmy", "mdy"]);
export function isDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match || Number(match[1]) < 1) return false;
  const date = new Date(0);
  date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() + 1 === Number(match[2]) && date.getUTCDate() === Number(match[3]);
}
export function safeLocale(locale = "en-AU", context) {
  const requested = typeof locale === "string" ? locale.trim() : "";
  if (requested && requested !== "auto") {
    try { return new Intl.DateTimeFormat(requested).resolvedOptions().locale; } catch { return "en-AU"; }
  }
  const doc = context?.ownerDocument ?? (typeof globalThis.document === "undefined" ? undefined : globalThis.document);
  const candidates = [];
  let current = context;
  while (current && typeof current.getAttribute === "function") {
    const inherited = current.getAttribute("lang")?.trim();
    if (inherited) { candidates.push(inherited); break; }
    current = current.parentElement;
  }
  const pageLocale = doc?.documentElement?.getAttribute("lang")?.trim();
  if (pageLocale) candidates.push(pageLocale);
  const userNavigator = doc?.defaultView?.navigator ?? (typeof globalThis.navigator === "undefined" ? undefined : globalThis.navigator);
  candidates.push(...(userNavigator?.languages || []), userNavigator?.language, "en-AU");
  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "string") continue;
    try { return new Intl.DateTimeFormat(candidate).resolvedOptions().locale; } catch { /* Try the next locale source. */ }
  }
  return "en-AU";
}
function normalizeLocaleDigits(text, locale) {
  let normalized = String(text).normalize("NFKC").replace(/[\u061c\u200e\u200f\u2066-\u2069]/g, "");
  const formatter = new Intl.NumberFormat(locale, { useGrouping: false });
  for (let digit = 0; digit <= 9; digit++) {
    const localized = formatter.formatToParts(digit).filter(part => part.type === "integer").map(part => part.value).join("");
    if (localized && localized !== String(digit)) normalized = normalized.split(localized).join(String(digit));
  }
  return normalized;
}
function localeDateOrder(locale) {
  return new Intl.DateTimeFormat(locale, { calendar: "gregory", year: "numeric", month: "2-digit", day: "2-digit", timeZone: "UTC" })
    .formatToParts(new Date(Date.UTC(2026, 6, 20)))
    .filter(part => ["year", "month", "day"].includes(part.type))
    .map(part => part.type[0]).join("");
}
function explicitDateOrder(dateOrder) {
  return dateOrders.has(dateOrder) ? dateOrder : "";
}
export function parseDate(text, { dateOrder = "auto", locale = "en-AU", context } = {}) {
  const resolvedLocale = safeLocale(locale, context);
  const raw = normalizeLocaleDigits(String(text).trim().replace(/^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일$/, "$1-$2-$3").replace(/\.$/, ""), resolvedLocale);
  if (!raw) return "";
  if (isDate(raw)) return raw;
  let year, month, day;
  const eastAsianNumeric = /^(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日$/.exec(raw);
  if (eastAsianNumeric) [year, month, day] = eastAsianNumeric.slice(1).map(Number);
  const numeric = /^(\d{1,4})[/.\-\s]+(\d{1,2})[/.\-\s]+(\d{1,4})$/.exec(raw);
  if (!eastAsianNumeric && numeric) {
    const order = numeric[1].length === 4 ? "ymd" : explicitDateOrder(dateOrder) || localeDateOrder(resolvedLocale);
    const parts = Object.fromEntries([...order].map((key, i) => [key, Number(numeric[i + 1])]));
    [year, month, day] = [parts.y, parts.m, parts.d];
    if ((order[0] === "y" ? numeric[1] : numeric[3]).length !== 4) return null;
  } else if (!eastAsianNumeric) {
    const clean = raw.toLocaleLowerCase(resolvedLocale).replace(/[,\.]/g, "").trim();
    for (let index = 0; index < 12; index++) {
      for (const style of ["short", "long"]) {
        const parts = new Intl.DateTimeFormat(resolvedLocale, { calendar: "gregory", year: "numeric", month: style, day: "numeric", timeZone: "UTC" }).formatToParts(new Date(Date.UTC(2026, index, 20)));
        const name = parts.find(part => part.type === "month")?.value.toLocaleLowerCase(resolvedLocale).replace(/\./g, "");
        const tokens = clean.split(/\s+/);
        const at = tokens.indexOf(name);
        if (!name || at < 0) continue;
        const rest = tokens.filter((_, i) => i !== at);
        const yearValue = rest.find(token => /^\d{4}$/.test(token));
        const dayValue = rest.find(token => /^\d{1,2}$/.test(token));
        if (yearValue && dayValue) [year, month, day] = [Number(yearValue), index + 1, Number(dayValue)];
      }
    }
  }
  const iso = `${String(year).padStart(4, "0")}-${pad(month)}-${pad(day)}`;
  return isDate(iso) ? iso : null;
}
export function formatDate(value, { monthDisplay = "text", dateOrder = "auto", locale = "en-AU", context } = {}) {
  if (!isDate(value)) return value || "";
  const [year, month, day] = value.split("-");
  const order = explicitDateOrder(dateOrder);
  if (order === "ymd") return `${year}/${month}/${day}`;
  if (order === "mdy") return `${month}/${day}/${year}`;
  if (order === "dmy") return `${day}/${month}/${year}`;
  return new Intl.DateTimeFormat(safeLocale(locale, context), { calendar: "gregory", year: "numeric", month: monthDisplay === "numeric" ? "numeric" : "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}
export function parseTime(text) {
  const raw = String(text).trim();
  if (!raw) return "";
  const match = /^(\d{1,2})(?::(\d{2}))?\s*([ap](?:m)?)?$/i.exec(raw);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] || 0);
  if (minutes > 59 || (match[3] ? hours < 1 || hours > 12 : hours > 23)) return null;
  if (match[3]) hours = hours % 12 + (match[3][0].toLowerCase() === "p" ? 12 : 0);
  return `${pad(hours)}:${pad(minutes)}`;
}
export function formatTime(value, hourCycle = "12") {
  if (!/^\d{2}:\d{2}$/.test(value) || parseTime(value) !== value) return value || "";
  const [hour, minute] = value.split(":");
  return String(hourCycle) === "24" ? value : `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "AM" : "PM"}`;
}
// The message is written in options.language (validation-messages.mjs),
// English when the caller names none; messageLang says which language that is.
export function validateTemporal(kind, raw, options = {}) {
  const fail = (value, key, values) => {
    const { text, lang } = validationMessage(`${kind}-${key}`, options.language, values);
    return { value, valid: false, message: text, messageLang: lang };
  };
  const value = kind === "date" ? parseDate(raw, options) : parseTime(raw);
  if (value === null) return fail("", "invalid");
  if (!value) return options.required ? fail("", "required") : { value: "", valid: true, message: "", messageLang: "" };
  const min = options.min || "", max = options.max || "";
  const crossesMidnight = kind === "time" && min && max && min > max;
  if (crossesMidnight ? value < min && value > max : (min && value < min) || (max && value > max)) return fail(value, min && max ? "between" : min ? "from" : "through", { min, max });
  if (kind === "time" && Number(options.minuteStep) > 1) {
    const minutes = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
    if ((minutes(value) - (min ? minutes(min) : 0) + 1440) % Number(options.minuteStep)) return fail(value, "step", { step: options.minuteStep });
  }
  return { value, valid: true, message: "", messageLang: "" };
}
export function todayInZone(timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}
/** Return every matching instant; no match is a DST gap, two matches a repeated hour. */
export function zonedInstants(date, time, timeZone) {
  if (!isDate(date) || parseTime(time) !== time) return [];
  const local = Date.parse(`${date}T${time}:00Z`);
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const localStamp = instant => {
    const p = Object.fromEntries(formatter.formatToParts(new Date(instant)).map(part => [part.type, part.value]));
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
  };
  const offsets = new Set();
  for (const delta of [-36, -12, 0, 12, 36]) {
    const instant = local + delta * 3600000;
    offsets.add(Date.parse(`${localStamp(instant)}:00Z`) - instant);
  }
  return [...offsets].map(offset => local - offset).filter(instant => localStamp(instant) === `${date}T${time}`).sort((a, b) => a - b).map(instant => new Date(instant).toISOString());
}
