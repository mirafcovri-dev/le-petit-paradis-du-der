import ICAL from "ical.js";
import { addDays, addMonths, today, toParisDate, type IsoDate } from "../dates";
import { AppError } from "../errors";
import { sha256 } from "../security/crypto";

export interface CalendarEvent {
  /** Identifiant stable d'une occurrence. */
  key: string;
  kind: "RESERVATION" | "UNAVAILABLE";
  summary: string | null;
  start: IsoDate;
  /** Fin exclusive. */
  end: IsoDate;
}

const MAX_EVENTS = 2000;
const MAX_OCCURRENCES = 500;

const isCancelled = (c: ICAL.Component) => String(c.getFirstPropertyValue("status") ?? "").toUpperCase() === "CANCELLED";

function toDay(time: ICAL.Time): IsoDate {
  // Une date seule, ou une heure sans fuseau connu, se lit telle quelle.
  if (time.isDate || time.zone?.tzid === "floating") return time.toString().slice(0, 10);
  return toParisDate(time.toJSDate());
}

function toPeriod(start: ICAL.Time, end: ICAL.Time | null) {
  const from = toDay(start);
  const to = end ? toDay(end) : from;
  return { start: from, end: to > from ? to : addDays(from, 1) };
}

/** Airbnb nomme « Reserved » ses réservations et « Airbnb (Not available) » les dates fermées. */
function classify(summary: string | null): CalendarEvent["kind"] {
  return summary && /not available|unavailable|blocked|indisponible|ferm[ée]/i.test(summary) ? "UNAVAILABLE" : "RESERVATION";
}

/** Analyse un fichier .ics. Le résumé est tronqué et la description (parfois nominative) est ignorée. */
export function parseCalendar(text: string): CalendarEvent[] {
  let calendar: ICAL.Component;
  try {
    calendar = new ICAL.Component(ICAL.parse(text) as ConstructorParameters<typeof ICAL.Component>[0]);
    if (calendar.name !== "vcalendar") throw new Error("pas un VCALENDAR");
    for (const tz of calendar.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(tz);
  } catch {
    throw new AppError("EXTERNAL", "Le fichier du calendrier est illisible ou incomplet.");
  }

  const components = calendar.getAllSubcomponents("vevent");
  if (components.length > MAX_EVENTS) throw new AppError("EXTERNAL", "Le calendrier contient trop d'événements.");

  const horizon = addMonths(today(), 24);
  const masters = new Set(components.filter((c) => !c.hasProperty("recurrence-id")).map((c) => c.getFirstPropertyValue("uid")));
  const events = new Map<string, CalendarEvent>();

  for (const component of components) {
    if (!component.hasProperty("dtstart") || isCancelled(component)) continue;
    const event = new ICAL.Event(component);
    // Les exceptions d'une série sont déjà prises en compte avec leur événement principal.
    if (component.hasProperty("recurrence-id") && masters.has(event.uid)) continue;

    const add = (item: ICAL.Event, start: ICAL.Time, end: ICAL.Time | null, suffix = "") => {
      const period = toPeriod(start, end);
      const summary = item.summary?.trim().slice(0, 120) || null;
      const key = `${event.uid || sha256(`${period.start}|${period.end}|${summary}`)}${suffix}`;
      events.set(key, { key, kind: classify(summary), summary, ...period });
    };

    if (!event.isRecurring()) {
      add(event, event.startDate, event.endDate);
      continue;
    }
    const iterator = event.iterator();
    for (let i = 0; i < MAX_OCCURRENCES; i++) {
      const next = iterator.next();
      if (!next || toDay(next) > horizon) break;
      const occurrence = event.getOccurrenceDetails(next);
      if (!isCancelled(occurrence.item.component)) add(occurrence.item, occurrence.startDate, occurrence.endDate, `|${occurrence.recurrenceId.toString()}`);
    }
  }
  return [...events.values()].sort((a, b) => a.start.localeCompare(b.start));
}
