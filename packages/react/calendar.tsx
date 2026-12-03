"use client";

// AUTO-GENERATED from src/components/calendar/calendar.recipe.ts. Do not edit by hand.
import * as React from "react";
import { defineCustomElement as defineCustomElementNCalendar } from "../web-components/n-calendar.js";
import { useElementHost } from "./element-host.js";

export type CalendarAppearance = "neutral" | "brand";
export type CalendarSurface = "outlined" | "transparent";
export type CalendarHeaderLayout = "centered" | "split";
export type CalendarNumberOfMonths = "1" | "2";
export type CalendarCaptionLayout = "label" | "dropdown";
export type CalendarSize = "14" | "16" | "18";
export type CalendarWeekStartsOn = "0" | "1" | "2" | "3" | "4" | "5" | "6";

export type CalendarProps = React.HTMLAttributes<HTMLElement> & {
  appearance?: CalendarAppearance;
  fixedWeeks?: boolean;
  locale?: string;
  min?: string;
  max?: string;
  today?: string;
  rangeStart?: string;
  rangeEnd?: string;
  surface?: CalendarSurface;
  headerLayout?: CalendarHeaderLayout;
  numberOfMonths?: CalendarNumberOfMonths;
  captionLayout?: CalendarCaptionLayout;
  size?: CalendarSize;
  value?: string;
  month?: string;
  weekStartsOn?: CalendarWeekStartsOn;
  showOutsideDays?: boolean;
  dayMarkers?: string;
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  onCalendarChange?: (event: CustomEvent<{ value: string }>) => void;
};

export const Calendar = React.forwardRef<HTMLElement, CalendarProps>(
  ({ appearance, fixedWeeks, locale, min, max, today, rangeStart, rangeEnd, surface, headerLayout, numberOfMonths, captionLayout, size, value, month, weekStartsOn, showOutsideDays, dayMarkers, label, previousLabel, nextLabel, onCalendarChange, children, ...props }, forwardedRef) => {
    const { host, ref } = useElementHost(defineCustomElementNCalendar, forwardedRef);
    React.useEffect(() => {
      const node = host.current;
      if (!node) return;
      const cleanups: Array<() => void> = [];
      if (onCalendarChange) {
        const handler = onCalendarChange as EventListener;
        node.addEventListener("calendar-change", handler);
        cleanups.push(() => node.removeEventListener("calendar-change", handler));
      }
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }, [onCalendarChange]);
    return React.createElement("n-calendar", { ...props, ref, "defer-hydration": "", appearance, "fixed-weeks": fixedWeeks === false ? "false" : fixedWeeks, locale, min, max, today, "range-start": rangeStart, "range-end": rangeEnd, surface, "header-layout": headerLayout, "number-of-months": numberOfMonths, "caption-layout": captionLayout, size, value, month, "week-starts-on": weekStartsOn, "show-outside-days": showOutsideDays === false ? "false" : showOutsideDays, "day-markers": dayMarkers, label, "previous-label": previousLabel, "next-label": nextLabel }, children);
  },
);

Calendar.displayName = "Calendar";
