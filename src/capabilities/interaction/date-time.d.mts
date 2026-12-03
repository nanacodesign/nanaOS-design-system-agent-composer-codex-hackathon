export type MonthDisplay = "text" | "numeric";
export type DateOrder = "auto" | "ymd" | "dmy" | "mdy";
export interface TemporalOptions { monthDisplay?: MonthDisplay; dateOrder?: DateOrder; locale?: string; language?: string; context?: Element | null; min?: string; max?: string; required?: boolean; minuteStep?: number; }
export function isDate(value: string): boolean;
export function safeLocale(locale?: string, context?: Element | null): string;
export function parseDate(text: string, options?: TemporalOptions): string | null;
export function formatDate(value: string, options?: TemporalOptions): string;
export function parseTime(text: string): string | null;
export function formatTime(value: string, hourCycle?: string): string;
export function validateTemporal(kind: string, raw: string, options?: TemporalOptions): {value: string; valid: boolean; message: string; messageLang: string};
export function todayInZone(timeZone?: string): string;
export function zonedInstants(date: string, time: string, timeZone: string): string[];
