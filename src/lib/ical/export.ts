import ICAL from "ical.js";
import type { IsoDate } from "../dates";

export interface BusyPeriod {
  uid: string;
  start: IsoDate;
  /** Fin exclusive, comme DTEND. */
  end: IsoDate;
  updatedAt: Date;
}

/** Calendrier conforme à la RFC 5545. Ne contient que des dates : aucun nom, montant ou motif. */
export function buildCalendar(periods: readonly BusyPeriod[]): string {
  const calendar = new ICAL.Component("vcalendar");
  calendar.addPropertyWithValue("version", "2.0");
  calendar.addPropertyWithValue("prodid", "-//Le petit Paradis du Der//Disponibilites//FR");
  calendar.addPropertyWithValue("calscale", "GREGORIAN");
  calendar.addPropertyWithValue("method", "PUBLISH");

  for (const period of periods) {
    const event = new ICAL.Component("vevent");
    event.addPropertyWithValue("uid", period.uid);
    event.addPropertyWithValue("dtstamp", ICAL.Time.fromJSDate(period.updatedAt, true));
    event.addPropertyWithValue("dtstart", ICAL.Time.fromDateString(period.start));
    event.addPropertyWithValue("dtend", ICAL.Time.fromDateString(period.end));
    event.addPropertyWithValue("summary", "Indisponible");
    event.addPropertyWithValue("transp", "OPAQUE");
    calendar.addSubcomponent(event);
  }
  return `${calendar.toString()}\r\n`;
}
