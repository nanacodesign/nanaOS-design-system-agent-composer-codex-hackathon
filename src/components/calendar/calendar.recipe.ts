import { html, nothing, type PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ifDefined } from "lit/directives/if-defined.js";
import { NanaosElement } from "../../capabilities/element/nanaos-element";
import { defineRecipe } from "../../capabilities/recipe";
import { isDate, safeLocale, todayInZone } from "../../capabilities/interaction/date-time.mjs";

export type CalendarChangeDetail = {
  value: string;
};

export type CalendarWeekStartsOn = "0" | "1" | "2" | "3" | "4" | "5" | "6";
export type CalendarMarkerStatus = "default" | "success" | "warning" | "error";
export type CalendarSize = "14" | "16" | "18";

const CALENDAR_SIZES: readonly CalendarSize[] = ["14", "16", "18"];

const calendarRecipe = defineRecipe({
  name: "Calendar",
  slug: "calendar",
  reconciliation: {
    signals: ["calendar", "month-grid", "month-view"],
  },
  tag: "n-calendar",
  description: "Month-view date grid for choosing a single day.",
  version: "2.0.0",
  source: "src/components/calendar/calendar.recipe.ts",
  summary:
    "Month grid with date selection, markers, and keyboard navigation.",
  props: [
    { name: "appearance", type: ["neutral", "brand"], default: "neutral", description: "neutral uses System dates; brand uses Brand action colors for selected dates and Brand surfaces. Focus and disabled paint remain System-owned." },
    { name: "fixedWeeks", type: "boolean", default: false, description: "Always render six weeks so changing months does not move the picker settings." },
    { name: "locale", type: "string", default: "en-AU", description: "Locale for month headings, weekday names and accessible date labels." },
    { name: "min", type: "string", default: "", description: "Earliest selectable ISO date." },
    { name: "max", type: "string", default: "", description: "Latest selectable ISO date." },
    { name: "today", type: "string", default: "", description: "Optional current date in the consuming product's time zone." },
    { name: "rangeStart", type: "string", default: "", description: "Inclusive start of a consumer-owned date range." },
    { name: "rangeEnd", type: "string", default: "", description: "Inclusive end of a consumer-owned date range." },
    { name: "surface", type: ["outlined", "transparent"], default: "outlined", description: "Use transparent when a parent picker panel already supplies the surface." },
    { name: "headerLayout", type: ["centered", "split"], default: "centered", description: "split places the heading first and navigation actions at the end." },
    { name: "numberOfMonths", type: ["1", "2"], default: "1", description: "Months rendered side by side. Use 2 for a date-range picker." },
    { name: "captionLayout", type: ["label", "dropdown"], default: "label", description: "label shows the month heading; dropdown adds month and year selects for distant dates such as a date of birth." },
    { name: "size", type: ["14", "16", "18"], default: "14", description: "Date-grid text, day target size, and rectangular corner radius: sizes 14/16/18 use semantic radii 6/8/8. An omitted size follows the nearest size context, else 14." },
    { name: "value", type: "string", default: "", description: "Selected date as ISO YYYY-MM-DD. Empty string means no selection." },
    { name: "month", type: "string", default: "", description: "Displayed month as ISO YYYY-MM. Defaults to the selected date's month, else the current month." },
    { name: "weekStartsOn", type: ["0", "1", "2", "3", "4", "5", "6"], default: "0", description: "First day of the week. 0 is Sunday, 1 is Monday, through 6 for Saturday." },
    { name: "showOutsideDays", type: "boolean", default: true, description: "Render leading/trailing days of adjacent months." },
    { name: "dayMarkers", type: "string", default: "", description: "Marked days as comma-separated YYYY-MM-DD entries with optional :success, :warning, or :error status; JSON arrays/objects with date/status are also accepted." },
    { name: "label", type: "string", default: "Calendar", description: "Accessible name for the calendar group." },
    { name: "previousLabel", type: "string", default: "Previous month", description: "Accessible label for the previous-month button." },
    { name: "nextLabel", type: "string", default: "Next month", description: "Accessible label for the next-month button." },
  ],
  variants: {
    appearance: ["neutral", "brand"],
    size: ["14", "16", "18"],
    surface: ["outlined", "transparent"],
    headerLayout: ["centered", "split"],
    numberOfMonths: ["1", "2"],
    captionLayout: ["label", "dropdown"],
    weekStartsOn: ["0", "1", "2", "3", "4", "5", "6"],
  },
  sizeRelations: {
    axis: "size",
    anchor: "dayTypography",
    relations: {
      dayTypography: {
        kind: "typography-style",
        family: "body",
        progression: "strict",
        values: { "14": "body-14-style", "16": "body-16-style", "18": "body-18-style" },
        note: "Weekday headers stay body-12 at 14 and take the day typography at 16 and 18.",
      },
      dayTarget: {
        kind: "semantic-token",
        family: "target-size/dimension",
        progression: "strict",
        values: { "14": "--target-size-32", "16": "--dimension-40", "18": "--target-size-44" },
        note: "Day and weekday cells keep the 32 target floor and grow to the size's frame; their inline size also tracks the container.",
      },
      cornerRadius: {
        kind: "semantic-token",
        family: "border-radius",
        progression: "nondecreasing",
        values: { "14": "--border-radius-6", "16": "--border-radius-8", "18": "--border-radius-8" },
        note: "The outlined exterior, date cells, navigation and caption controls, and exposed range ends share the control radius, which is 8 at both 16 and 18.",
      },
    },
    invariants: {
      activationTarget: "--target-size-32",
    },
    context: {
      participates: true,
      fallback: "14",
      governs: "the calendar: date grid text, day targets, corner radii and the header action slot",
      markers: ['.calendar[data-size="{size}"]'],
    },
  },
  defaults: {
    appearance: "neutral",
    size: "14",
    value: "",
    month: "",
    weekStartsOn: "0",
    numberOfMonths: "1",
    captionLayout: "label",
    showOutsideDays: "true",
    dayMarkers: "",
    label: "Calendar",
    previousLabel: "Previous month",
    nextLabel: "Next month",
  },
  slots: [{ name: "header-action", description: "Optional consumer action such as Today or Now, placed beside month navigation.", element: "span", className: "calendar__header-action" }],
  tokens: {},
  states: ["default", "hover", "active", "selected", "range-start", "range-middle", "range-end", "today", "outside-month", "marked", "marker-success", "marker-warning", "marker-error", "focus-visible"],
  capabilities: {
    surface: { surfaceState: { source: "src/capabilities/surface/state/_index.scss", states: ["hover", "pressing"], selection: "date keeps action-primary palette and today marker" } },
    interaction: {
      nativeControl: "button",
      keyboard: [
        "grid.ArrowLeft", "grid.ArrowRight", "grid.ArrowUp", "grid.ArrowDown",
        "grid.Home", "grid.End",
        "grid.PageUp", "grid.Shift+PageUp", "grid.PageDown", "grid.Shift+PageDown",
        "grid.Enter", "grid.Space",
      ],
      event: "calendar-change",
      stateSync: ["data-selected", "data-range-start", "data-range-middle", "data-range-end", "data-today", "data-outside-month", "data-marker", "data-marker-status", "aria-selected", "aria-current", "aria-label", "tabindex"],
    },
  },
  accessibility: {
    ariaRequirements: [
      "Root is a role='group' with an accessible name.",
      "The month grid is a table with role='grid' labelled by the live month heading (aria-live='polite').",
      "Weekday column headers carry the full day name in the abbr attribute.",
      "Only the selected day's gridcell carries aria-selected='true'.",
      "Today's button carries aria-current='date'.",
      "Day buttons use a roving tabindex: exactly one button is in the Tab sequence.",
      "Marked days expose the date label plus activity status in aria-label; the visual marker also changes shape so status never relies on color alone.",
      "Previous/next month controls are native buttons with explicit accessible labels.",
    ],
    minTargetSize: "{target-size.semantic.32}",
    requiresFocusVisible: true,
  },
  packageTypes: ["CalendarChangeDetail", "CalendarWeekStartsOn", "CalendarMarkerStatus", "CalendarSize"],
  constraints: [
    "appearance defaults to neutral. neutral uses System dates; brand uses Brand action colors for selected dates and Brand surfaces. Focus and disabled paint remain System-owned.",
    "Calendar semantics follow the W3C APG date-picker grid pattern.",
    "The outlined exterior, date cells, navigation controls, and caption controls use semantic corner radii 6/8/8 for sizes 14/16/18. Range interiors stay flat; exposed range ends follow size. Day-marker shapes retain their status semantics.",
    "Calendar emits one chosen date. The consumer owns range endpoints; rangeStart and rangeEnd render a range without changing that event contract. min/max prevent unavailable selections.",
    "Date Picker (input + popover + calendar) is a composition and belongs in catalog/patterns, not in this component.",
    "numberOfMonths='2' renders consecutive months with previous navigation on the first month and next navigation on the last; outside days stay out of the roving tab order.",
    "captionLayout='dropdown' renders native month and year selects. The year list spans min/max years, else 100 years back to 10 years ahead of today. The month heading stays as the grid's visually hidden accessible name.",
    "weekStartsOn rotates weekday headers, grid leading days, and Home/End keyboard movement together; use week-starts-on='1' for Monday-first calendars.",
    "dayMarkers is a lightweight activity-indicator hook for composition consumers. It renders a marker and data-marker-status, but product-specific task counts, labels, and summaries stay outside Calendar.",
    "Marker status colors reuse existing status semantics only: --status-success, --status-warning, and --status-error. Warning uses a diamond and error a square in addition to color; unknown or info-like markers fall back to the neutral circular marker. Do not add calendar-only color tokens.",
    "Chevron glyphs are the registered chevron_left / chevron_right Material Symbols, rendered through .icon.",
    "Components reference semantic tokens only — never primitives.",
  ],
  events: [
    { name: "calendar-change", detail: "{ value: string }", description: "Fires when the selected date changes." },
  ],
  examples: [
    {
      id: "default",
      title: "Default",
      group: "Calendar",
      props: { value: "2026-06-15", month: "2026-06", label: "Event date" },
      html: "<div class=\"calendar\" role=\"group\" aria-label=\"Event date\"><div class=\"calendar__header\"><button class=\"calendar__nav\" type=\"button\" aria-label=\"Previous month\"><span class=\"icon\" aria-hidden=\"true\">chevron_left</span></button><div class=\"calendar__heading\" id=\"calendar-heading-default\" aria-live=\"polite\">June 2026</div><button class=\"calendar__nav\" type=\"button\" aria-label=\"Next month\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></div><table class=\"calendar__grid\" role=\"grid\" aria-labelledby=\"calendar-heading-default\"><thead><tr><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Sunday\">Su</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Monday\">Mo</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Tuesday\">Tu</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Wednesday\">We</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Thursday\">Th</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Friday\">Fr</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Saturday\">Sa</th></tr></thead><tbody><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-outside-month tabindex=\"-1\">31</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">1</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">2</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">3</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">4</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">5</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">6</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">7</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">8</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">9</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">10</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-today aria-current=\"date\" tabindex=\"-1\">11</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">12</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">13</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">14</button></td><td class=\"calendar__cell\" aria-selected=\"true\"><button class=\"calendar__day\" type=\"button\" data-selected tabindex=\"0\">15</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">16</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">17</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">18</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">19</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">20</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">21</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">22</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">23</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">24</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">25</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">26</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">27</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">28</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">29</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">30</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-outside-month tabindex=\"-1\">1</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-outside-month tabindex=\"-1\">2</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-outside-month tabindex=\"-1\">3</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-outside-month tabindex=\"-1\">4</button></td></tr></tbody></table></div>",
      webComponentHtml: "<n-calendar value=\"2026-06-15\" month=\"2026-06\" label=\"Event date\"></n-calendar>",
    },
    {
      id: "without-outside-days",
      title: "Without outside days",
      previewLabel: "show-outside-days=false",
      group: "Calendar",
      props: { month: "2026-06", showOutsideDays: "false", label: "Booking month" },
      html: "<div class=\"calendar\" role=\"group\" aria-label=\"Booking month\"><div class=\"calendar__header\"><button class=\"calendar__nav\" type=\"button\" aria-label=\"Previous month\"><span class=\"icon\" aria-hidden=\"true\">chevron_left</span></button><div class=\"calendar__heading\" id=\"calendar-heading-no-outside\" aria-live=\"polite\">June 2026</div><button class=\"calendar__nav\" type=\"button\" aria-label=\"Next month\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></div><table class=\"calendar__grid\" role=\"grid\" aria-labelledby=\"calendar-heading-no-outside\"><thead><tr><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Sunday\">Su</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Monday\">Mo</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Tuesday\">Tu</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Wednesday\">We</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Thursday\">Th</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Friday\">Fr</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Saturday\">Sa</th></tr></thead><tbody><tr><td class=\"calendar__cell\" data-empty></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"0\">1</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">2</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">3</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">4</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">5</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">6</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">7</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">8</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">9</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">10</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">11</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">12</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">13</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">14</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">15</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">16</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">17</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">18</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">19</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">20</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">21</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">22</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">23</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">24</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">25</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">26</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">27</button></td></tr><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">28</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">29</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">30</button></td><td class=\"calendar__cell\" data-empty></td><td class=\"calendar__cell\" data-empty></td><td class=\"calendar__cell\" data-empty></td><td class=\"calendar__cell\" data-empty></td></tr></tbody></table></div>",
      webComponentHtml: "<n-calendar month=\"2026-06\" show-outside-days=\"false\" label=\"Booking month\"></n-calendar>",
    },
    {
      id: "monday-markers",
      title: "Monday first with markers",
      previewLabel: "week-starts-on=1",
      group: "Calendar",
      props: { value: "2026-06-15", month: "2026-06", weekStartsOn: "1", dayMarkers: "2026-06-03,2026-06-12:success,2026-06-18:warning,2026-06-25:error", label: "Task activity" },
      html: "<div class=\"calendar\" role=\"group\" aria-label=\"Task activity\"><div class=\"calendar__header\"><button class=\"calendar__nav\" type=\"button\" aria-label=\"Previous month\"><span class=\"icon\" aria-hidden=\"true\">chevron_left</span></button><div class=\"calendar__heading\" id=\"calendar-heading-markers\" aria-live=\"polite\">June 2026</div><button class=\"calendar__nav\" type=\"button\" aria-label=\"Next month\"><span class=\"icon\" aria-hidden=\"true\">chevron_right</span></button></div><table class=\"calendar__grid\" role=\"grid\" aria-labelledby=\"calendar-heading-markers\"><thead><tr><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Monday\">Mo</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Tuesday\">Tu</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Wednesday\">We</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Thursday\">Th</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Friday\">Fr</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Saturday\">Sa</th><th class=\"calendar__weekday\" scope=\"col\" abbr=\"Sunday\">Su</th></tr></thead><tbody><tr><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">1</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">2</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" data-marker data-marker-status=\"default\" tabindex=\"-1\"><span class=\"calendar__day-number\">3</span><span class=\"calendar__day-marker\" aria-hidden=\"true\"></span></button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">4</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">5</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">6</button></td><td class=\"calendar__cell\"><button class=\"calendar__day\" type=\"button\" tabindex=\"-1\">7</button></td></tr></tbody></table></div>",
      webComponentHtml: "<n-calendar value=\"2026-06-15\" month=\"2026-06\" week-starts-on=\"1\" day-markers=\"2026-06-03,2026-06-12:success,2026-06-18:warning,2026-06-25:error\" label=\"Task activity\"></n-calendar>",
    },
    {
      id: "brand-appearance", title: "brand", group: "Appearance",
      props: { appearance: "brand", value: "2026-09-18", month: "2026-09" },
      html: "<n-calendar appearance=\"brand\" value=\"2026-09-18\" month=\"2026-09\"></n-calendar>",
      webComponentHtml: "<n-calendar appearance=\"brand\" value=\"2026-09-18\" month=\"2026-09\"></n-calendar>",
    },
  ],
});

const DAY_MS = 86400000;
const WEEK_START_VALUES = ["0", "1", "2", "3", "4", "5", "6"] as const;
const MARKER_STATUSES = ["default", "success", "warning", "error"] as const;
const WEEKDAYS: Array<{ short: string; full: string }> = [
  { short: "Su", full: "Sunday" },
  { short: "Mo", full: "Monday" },
  { short: "Tu", full: "Tuesday" },
  { short: "We", full: "Wednesday" },
  { short: "Th", full: "Thursday" },
  { short: "Fr", full: "Friday" },
  { short: "Sa", full: "Saturday" },
];

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function toIso(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function parseIso(iso: string): Date | null {
  return isDate(iso) ? new Date(`${iso}T00:00:00Z`) : null;
}

function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

function isValidMonth(month: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

function addDays(iso: string, days: number): string {
  const date = parseIso(iso);
  if (!date) return iso;
  return toIso(new Date(date.getTime() + days * DAY_MS));
}

function addMonthsClamped(iso: string, months: number): string {
  const date = parseIso(iso);
  if (!date) return iso;
  const day = date.getUTCDate();
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return toIso(target);
}

type CalendarDayModel = { iso: string; day: number; inMonth: boolean };
type CalendarMarker = { status: CalendarMarkerStatus };

function normalizeWeekStartsOn(value: unknown): number {
  const stringValue = String(value ?? "0");
  return WEEK_START_VALUES.includes(stringValue as CalendarWeekStartsOn) ? Number(stringValue) : 0;
}

function orderedWeekdays(weekStartsOn: number): Array<{ short: string; full: string }> {
  return [...WEEKDAYS.slice(weekStartsOn), ...WEEKDAYS.slice(0, weekStartsOn)];
}

function normalizeMarkerStatus(value: unknown): CalendarMarkerStatus {
  const stringValue = String(value ?? "default").toLowerCase();
  return MARKER_STATUSES.includes(stringValue as CalendarMarkerStatus) ? stringValue as CalendarMarkerStatus : "default";
}

function addMarker(markers: Map<string, CalendarMarker>, date: unknown, status?: unknown): void {
  const iso = String(date ?? "");
  if (!parseIso(iso)) return;
  markers.set(iso, { status: normalizeMarkerStatus(status) });
}

function parseDayMarkers(value: string): Map<string, CalendarMarker> {
  const markers = new Map<string, CalendarMarker>();
  const text = String(value ?? "").trim();
  if (!text) return markers;

  if (text.startsWith("[") || text.startsWith("{")) {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (Array.isArray(parsed)) {
        parsed.forEach((entry) => {
          if (typeof entry === "string") addMarker(markers, entry);
          else if (entry && typeof entry === "object") {
            const record = entry as { date?: unknown; status?: unknown };
            addMarker(markers, record.date, record.status);
          }
        });
        return markers;
      }
      if (parsed && typeof parsed === "object") {
        Object.entries(parsed as Record<string, unknown>).forEach(([date, marker]) => {
          if (typeof marker === "string") addMarker(markers, date, marker);
          else if (marker && typeof marker === "object") addMarker(markers, date, (marker as { status?: unknown }).status);
          else if (marker) addMarker(markers, date);
        });
        return markers;
      }
    } catch {
      // Fall back to the compact comma-separated format below.
    }
  }

  text.split(/[,\s|]+/).forEach((entry) => {
    if (!entry) return;
    const [date, status] = entry.split(":");
    addMarker(markers, date, status);
  });
  return markers;
}

function markerAriaText(marker?: CalendarMarker): string {
  if (!marker) return "";
  if (marker.status === "default") return "has activity";
  return `has ${marker.status} activity`;
}

function dayAriaLabel(iso: string, marker?: CalendarMarker): string {
  const date = parseIso(iso);
  const formatted = new Intl.DateTimeFormat(undefined, {
    calendar: "gregory",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date ?? new Date());
  const markerText = markerAriaText(marker);
  return markerText ? `${formatted}, ${markerText}` : formatted;
}

function buildWeeks(month: string, weekStartsOn: number, fixedWeeks = false): CalendarDayModel[][] {
  const [year, monthIndex] = [Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1];
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const leadingDays = (first.getUTCDay() - weekStartsOn + 7) % 7;
  const gridStart = new Date(first.getTime() - leadingDays * DAY_MS);
  const weeks: CalendarDayModel[][] = [];
  let cursor = gridStart;
  do {
    const week: CalendarDayModel[] = [];
    for (let i = 0; i < 7; i += 1) {
      week.push({
        iso: toIso(cursor),
        day: cursor.getUTCDate(),
        inMonth: cursor.getUTCMonth() === monthIndex && cursor.getUTCFullYear() === year,
      });
      cursor = new Date(cursor.getTime() + DAY_MS);
    }
    weeks.push(week);
  } while ((cursor.getUTCMonth() === monthIndex && cursor.getUTCFullYear() === year) || (fixedWeeks && weeks.length < 6));
  return weeks;
}

let calendarInstanceCounter = 0;

export class NCalendar extends NanaosElement {
  static readonly tag = "n-calendar";

  @property({ reflect: true }) appearance: "neutral" | "brand" = "neutral";
  @property() locale = "en-AU";
  @property({ type: Boolean, attribute: "fixed-weeks" }) fixedWeeks = false;
  @property() min = "";
  @property() max = "";
  @property() today = "";
  @property({ attribute: "range-start" }) rangeStart = "";
  @property({ attribute: "range-end" }) rangeEnd = "";
  @property() surface: "outlined" | "transparent" = "outlined";
  @property({ attribute: "header-layout" }) headerLayout = "centered";
  /** Omitted follows the nearest size context, else the documented 14. A removed attribute (null) reads as omitted. */
  @property({ reflect: true }) size?: CalendarSize;
  @property({ attribute: "number-of-months" }) numberOfMonths = "1";
  @property({ attribute: "caption-layout" }) captionLayout = "label";

  @property({ reflect: true }) value = "";
  @property() month = "";
  @property({ attribute: "week-starts-on" }) weekStartsOn: CalendarWeekStartsOn = "0";
  @property({ type: Boolean, attribute: "show-outside-days" }) showOutsideDays = true;
  @property({ attribute: "day-markers" }) dayMarkers = "";
  @property() label = "Calendar";
  @property({ attribute: "previous-label" }) previousLabel = "Previous month";
  @property({ attribute: "next-label" }) nextLabel = "Next month";

  @state() private viewMonth = "";
  @state() private focusedDate = "";

  private headingId = `calendar-heading-${(calendarInstanceCounter += 1)}`;
  private pendingFocus = false;
  // value and month as of the last syncFromProps: it runs on load and
  // synchronously whenever either prop changed (the @Watch("value"/"month") watcher).
  private syncedValue?: string;
  private syncedMonth?: string;

  protected override willUpdate(_changed: PropertyValues<this>): void {
    if (this.value !== this.syncedValue || this.month !== this.syncedMonth) this.syncFromProps();
  }

  private syncFromProps(): void {
    this.syncedValue = this.value;
    this.syncedMonth = this.month;
    const selected = parseIso(this.value) ? this.value : "";
    const todayIso = isDate(this.today) ? this.today : todayInZone();
    this.viewMonth = isValidMonth(this.month)
      ? this.month
      : selected
        ? monthOf(selected)
        : monthOf(todayIso);
    const preferred = selected || todayIso;
    this.focusedDate = monthOf(preferred) === this.viewMonth ? preferred : `${this.viewMonth}-01`;
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (!this.pendingFocus) return;
    this.pendingFocus = false;
    const target = this.host.querySelector<HTMLButtonElement>(`.calendar__day[data-iso="${this.focusedDate}"]`);
    target?.focus();
  }

  private moveFocus(iso: string): void {
    this.focusedDate = iso;
    const count = this.monthCount();
    const last = monthOf(addMonthsClamped(`${this.viewMonth}-01`, count - 1));
    if (monthOf(iso) < this.viewMonth) this.viewMonth = monthOf(iso);
    else if (monthOf(iso) > last) this.viewMonth = monthOf(addMonthsClamped(`${monthOf(iso)}-01`, 1 - count));
    this.pendingFocus = true;
  }

  // An omitted size writes no data-size: the grid reads --size-context, else 14.
  private normalizedSize(): CalendarSize | undefined {
    if (this.size == null) return undefined;
    return CALENDAR_SIZES.includes(this.size) ? this.size : "14";
  }

  private monthCount(): number {
    return String(this.numberOfMonths) === "2" ? 2 : 1;
  }

  private navigateMonth(offset: number): void {
    this.showMonth(monthOf(addMonthsClamped(`${this.viewMonth}-01`, offset)));
  }

  private showMonth(month: string): void {
    if (!isValidMonth(month)) return;
    this.viewMonth = month;
    const last = monthOf(addMonthsClamped(`${month}-01`, this.monthCount() - 1));
    const focusedMonth = monthOf(this.focusedDate);
    if (focusedMonth < month || focusedMonth > last) this.focusedDate = `${month}-01`;
  }

  private yearOptions(): number[] {
    const current = Number(todayInZone().slice(0, 4));
    const start = isDate(this.min) ? Number(this.min.slice(0, 4)) : current - 100;
    const end = isDate(this.max) ? Number(this.max.slice(0, 4)) : current + 10;
    const viewYear = Number(this.viewMonth.slice(0, 4));
    const years: number[] = [];
    for (let year = Math.min(start, viewYear); year <= Math.max(end, viewYear); year += 1) years.push(year);
    return years;
  }

  private renderCaption(month: string, headingId: string) {
    const locale = safeLocale(this.locale, this.host);
    const heading = html`<div class="calendar__heading" id=${headingId} aria-live="polite">${this.headingText(month)}</div>`;
    if (this.captionLayout !== "dropdown") return heading;
    const monthNames = Array.from({ length: 12 }, (_, index) => ({
      short: new Intl.DateTimeFormat(locale, { calendar: "gregory", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, index, 1))),
      long: new Intl.DateTimeFormat(locale, { calendar: "gregory", month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, index, 1))),
    }));
    const monthIndex = Number(month.slice(5, 7)) - 1;
    const year = month.slice(0, 4);
    // option.selected binds as a property (no selected attribute).
    return html`<div class="calendar__dropdowns">${heading}<span class="calendar__dropdown"><select class="calendar__dropdown-select" aria-label="Choose the month" @change=${(event: Event) => this.showMonth(`${year}-${pad(Number((event.target as HTMLSelectElement).value) + 1)}`)}>${monthNames.map((name, index) => html`<option value=${String(index)} .selected=${index === monthIndex}>${name.long}</option>`)}</select><span class="calendar__dropdown-label" aria-hidden="true">${monthNames[monthIndex].short}<span class="icon">chevron_right</span></span></span><span class="calendar__dropdown"><select class="calendar__dropdown-select" aria-label="Choose the year" @change=${(event: Event) => this.showMonth(`${(event.target as HTMLSelectElement).value}-${month.slice(5, 7)}`)}>${this.yearOptions().map((option) => html`<option value=${String(option)} .selected=${String(option) === year}>${String(option)}</option>`)}</select><span class="calendar__dropdown-label" aria-hidden="true">${year}<span class="icon">chevron_right</span></span></span></div>`;
  }

  private selectDate(iso: string): void {
    if (!isDate(iso) || (this.min && iso < this.min) || (this.max && iso > this.max)) return;
    this.value = iso;
    // The value watcher runs here, before moveFocus.
    if (this.value !== this.syncedValue) this.syncFromProps();
    this.moveFocus(iso);
    this.emit<CalendarChangeDetail>("calendar-change", { value: iso });
  }

  private onGridKeyDown = (event: KeyboardEvent): void => {
    const handlers: Record<string, () => void> = {
      ArrowLeft: () => this.moveFocus(addDays(this.focusedDate, -1)),
      ArrowRight: () => this.moveFocus(addDays(this.focusedDate, 1)),
      ArrowUp: () => this.moveFocus(addDays(this.focusedDate, -7)),
      ArrowDown: () => this.moveFocus(addDays(this.focusedDate, 7)),
      Home: () => {
        const date = parseIso(this.focusedDate);
        if (date) this.moveFocus(addDays(this.focusedDate, -((date.getUTCDay() - normalizeWeekStartsOn(this.weekStartsOn) + 7) % 7)));
      },
      End: () => {
        const date = parseIso(this.focusedDate);
        if (date) this.moveFocus(addDays(this.focusedDate, 6 - ((date.getUTCDay() - normalizeWeekStartsOn(this.weekStartsOn) + 7) % 7)));
      },
      PageUp: () => this.moveFocus(addMonthsClamped(this.focusedDate, event.shiftKey ? -12 : -1)),
      PageDown: () => this.moveFocus(addMonthsClamped(this.focusedDate, event.shiftKey ? 12 : 1)),
      Enter: () => this.selectDate(this.focusedDate),
      " ": () => this.selectDate(this.focusedDate),
    };
    const handler = handlers[event.key];
    if (!handler) return;
    event.preventDefault();
    handler();
  };

  private headingText(month: string): string {
    const formatter = new Intl.DateTimeFormat(safeLocale(this.locale, this.host), { calendar: "gregory", month: "long", year: "numeric", timeZone: "UTC" });
    return formatter.format(parseIso(`${month}-01`) ?? new Date());
  }

  private renderMonth(month: string, index: number, count: number, weekdays: Array<{ short: string; full: string }>, markers: Map<string, CalendarMarker>, todayIso: string) {
    const weekStartsOn = normalizeWeekStartsOn(this.weekStartsOn);
    const weeks = buildWeeks(month, weekStartsOn, this.fixedWeeks);
    const headingId = `${this.headingId}-${index}`;
    const multiMonth = count > 1;
    const rangeStart = isDate(this.rangeStart) ? this.rangeStart : "";
    const rangeEnd = isDate(this.rangeEnd) ? this.rangeEnd : "";
    const navPlaceholder = html`<span class="calendar__nav-placeholder" aria-hidden="true"></span>`;
    const previous = index === 0
      ? html`<button class="calendar__nav" type="button" aria-label=${this.previousLabel} @click=${() => this.navigateMonth(-1)}><span class="icon" aria-hidden="true">chevron_left</span></button>`
      : navPlaceholder;
    const headerAction = index === 0 ? html`<span class="calendar__header-action">${this.slotted("header-action")}</span>` : nothing;
    const next = index === count - 1
      ? html`<button class="calendar__nav" type="button" aria-label=${this.nextLabel} @click=${() => this.navigateMonth(1)}><span class="icon" aria-hidden="true">chevron_right</span></button>`
      : navPlaceholder;
    const rows = weeks.map((week) => html`<tr>${week.map((day) => {
      if (!day.inMonth && (!this.showOutsideDays || (multiMonth && index > 0 && day.iso < month) || (multiMonth && index < count - 1 && day.iso > month))) {
        return html`<td class="calendar__cell" data-empty=""></td>`;
      }
      const isRangeStart = Boolean(rangeStart) && day.iso === rangeStart;
      const isRangeEnd = Boolean(rangeEnd) && day.iso === rangeEnd;
      const isRangeMiddle = Boolean(rangeStart && rangeEnd && day.iso > rangeStart && day.iso < rangeEnd);
      const selected = day.iso === this.value || isRangeStart || isRangeEnd;
      const inRange = isRangeStart || isRangeEnd || isRangeMiddle;
      const unavailable = Boolean((this.min && day.iso < this.min) || (this.max && day.iso > this.max));
      const marker = markers.get(day.iso);
      const focusable = day.iso === this.focusedDate && (!multiMonth || day.inMonth);
      const dayLabel = new Intl.DateTimeFormat(safeLocale(this.locale, this.host), { calendar: "gregory", dateStyle: "full", timeZone: "UTC" }).format(parseIso(day.iso)!) + (marker ? `, activity ${marker.status}` : "") + (isRangeStart ? ", range start" : "") + (isRangeEnd ? ", range end" : "");
      const content = marker
        ? html`<span class="calendar__day-number">${String(day.day)}</span><span class="calendar__day-marker" aria-hidden="true"></span>`
        : String(day.day);
      return html`<td class="calendar__cell" aria-selected=${ifDefined(selected || inRange ? "true" : undefined)} data-in-range=${ifDefined(inRange ? "" : undefined)} data-range-start=${ifDefined(isRangeStart ? "" : undefined)} data-range-end=${ifDefined(isRangeEnd ? "" : undefined)}><button class="calendar__day" type="button" tabindex=${focusable ? "0" : "-1"} data-iso=${day.iso} data-selected=${ifDefined(selected ? "" : undefined)} data-range-start=${ifDefined(isRangeStart ? "" : undefined)} data-range-middle=${ifDefined(isRangeMiddle ? "" : undefined)} data-range-end=${ifDefined(isRangeEnd ? "" : undefined)} aria-disabled=${ifDefined(unavailable ? "true" : undefined)} data-today=${ifDefined(day.iso === todayIso ? "" : undefined)} data-outside-month=${ifDefined(day.inMonth ? undefined : "")} data-marker=${ifDefined(marker ? "" : undefined)} data-marker-status=${ifDefined(marker ? marker.status : undefined)} aria-current=${ifDefined(day.iso === todayIso ? "date" : undefined)} aria-label=${dayLabel} @click=${() => this.selectDate(day.iso)}>${content}</button></td>`;
    })}</tr>`);

    return html`<div class="calendar__month"><div class="calendar__header">${previous}${this.renderCaption(month, headingId)}${headerAction}${next}</div><table class="calendar__grid" role="grid" aria-labelledby=${headingId}><thead><tr>${weekdays.map((weekday) => html`<th class="calendar__weekday" scope="col" abbr=${weekday.full}>${weekday.short}</th>`)}</tr></thead><tbody @keydown=${this.onGridKeyDown}>${rows}</tbody></table></div>`;
  }

  render() {
    const weekStartsOn = normalizeWeekStartsOn(this.weekStartsOn);
    const locale = safeLocale(this.locale, this.host);
    const weekdays = orderedWeekdays(weekStartsOn).map((day, index) => {
      const date = new Date(Date.UTC(2026, 0, 4 + (index + weekStartsOn) % 7));
      return { ...day, short: new Intl.DateTimeFormat(locale, { calendar: "gregory", weekday: "short", timeZone: "UTC" }).format(date).slice(0, 2), full: new Intl.DateTimeFormat(locale, { calendar: "gregory", weekday: "long", timeZone: "UTC" }).format(date) };
    });
    const markers = parseDayMarkers(this.dayMarkers);
    const todayIso = isDate(this.today) ? this.today : todayInZone();
    const count = this.monthCount();
    const months = Array.from({ length: count }, (_, index) => monthOf(addMonthsClamped(`${this.viewMonth}-01`, index)));

    return html`<div class="calendar" data-appearance=${this.appearance === "brand" ? "brand" : "neutral"} role="group" aria-label=${this.label} data-size=${ifDefined(this.normalizedSize())} data-container-surface=${this.surface} data-header-layout=${this.headerLayout} data-caption-layout=${this.captionLayout === "dropdown" ? "dropdown" : "label"} data-number-of-months=${String(count)}><div class="calendar__months">${months.map((month, index) => this.renderMonth(month, index, count, weekdays, markers, todayIso))}</div></div>`;
  }
}
