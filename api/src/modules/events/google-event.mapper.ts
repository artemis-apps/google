import type {
  CalendarEvent,
  CalendarEventFields,
  Recurrence,
} from '@ismou-workspace/calendar-contracts';
import type { ProviderEntity } from '@ismou-workspace/contracts';
import { TZDate } from '@date-fns/tz';

/** A time of Google's Calendar API: a day (all-day events) or an instant. */
interface GoogleEventTime {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

/** A time as the bridge writes it: the other kind cleared (`null`), since writes are patches. */
type GoogleEventTimeChange = { [Key in keyof GoogleEventTime]: string | null };

/** An event of Google's Calendar API, as far as the platform's events go. */
export interface GoogleEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  created?: string;
  updated?: string;
  start: GoogleEventTime;
  end: GoogleEventTime;
  recurrence?: string[];
  /** Set on an occurrence of a series: the series it belongs to. */
  recurringEventId?: string;
}

const ID_SEPARATOR = '.';

/**
 * An event's id on the platform: its calendar's id (base64url: it holds `@`, `#` and dots) and
 * Google's event id (letters, digits and `_`), so that an id alone finds the event at Google.
 */
export const eventEntityIdOf = (calendarId: string, eventId: string) =>
  `${Buffer.from(calendarId).toString('base64url')}${ID_SEPARATOR}${eventId}`;

/** The calendar and the Google event an id names; `undefined` when it names none. */
export function parseEventEntityId(
  entityId: string,
): { calendarId: string; eventId: string } | undefined {
  const separator = entityId.indexOf(ID_SEPARATOR);
  if (separator <= 0 || separator === entityId.length - 1) return undefined;
  const encoded = entityId.slice(0, separator);
  const calendarId = Buffer.from(encoded, 'base64url').toString('utf8');
  // Decoding forgives what isn't base64url: only an id that encodes back is one.
  if (!calendarId || Buffer.from(calendarId).toString('base64url') !== encoded) return undefined;
  return { calendarId, eventId: entityId.slice(separator + 1) };
}

/** The instant a day (`YYYY-MM-DD`) starts at in `timeZone`. */
function midnightOf(date: string, timeZone: string): string {
  const [year = 1970, month = 1, day = 1] = date.split('-').map(Number);
  return new Date(new TZDate(year, month - 1, day, timeZone).getTime()).toISOString();
}

/** The day (`YYYY-MM-DD`) an instant falls on in `timeZone`. */
const dayOf = (instant: string, timeZone: string) =>
  new TZDate(instant, timeZone).toISOString().slice(0, 10);

const timeOf = ({ date, dateTime }: GoogleEventTime, timeZone: string) =>
  date ? midnightOf(date, timeZone) : new Date(dateTime ?? 0).toISOString();

/**
 * A Google event, as an event of the owner. The bridge lists the occurrences of series one by
 * one (Google expands them), so an event never repeats here.
 */
export function eventOf(
  event: GoogleEvent,
  ownerId: string,
  calendarTimeZone: string,
): CalendarEvent {
  const timeZone = event.start.timeZone ?? calendarTimeZone;
  return {
    title: event.summary ?? '',
    description: event.description ?? null,
    location: event.location ?? null,
    allDay: event.start.date !== undefined,
    start: timeOf(event.start, timeZone),
    end: timeOf(event.end, timeZone),
    timeZone,
    recurrence: null,
    exceptions: [],
    createdBy: { accountId: ownerId, appId: 'google' },
  };
}

/** A Google event of a calendar, in the envelope a provider answers. */
export function eventEntityOf(
  event: GoogleEvent,
  calendarId: string,
  ownerId: string,
  calendarTimeZone: string,
): ProviderEntity {
  return {
    id: eventEntityIdOf(calendarId, event.id),
    parentId: calendarId,
    url: event.htmlLink ?? null,
    createdAt: event.created ? new Date(event.created).toISOString() : null,
    updatedAt: event.updated ? new Date(event.updated).toISOString() : null,
    data: eventOf(event, ownerId, calendarTimeZone),
  };
}

const RRULE_DAY_FORMAT = (date: string) => date.replaceAll('-', '');

/** A series, as Google's RRULE (RFC 5545). */
export function rruleOf({ frequency, interval, weekdays, end }: Recurrence): string {
  const parts = [`FREQ=${frequency.toUpperCase()}`, `INTERVAL=${interval}`];
  if (frequency === 'weekly' && weekdays.length > 0) parts.push(`BYDAY=${weekdays.join(',')}`);
  if (end.kind === 'count') parts.push(`COUNT=${end.count}`);
  if (end.kind === 'until') parts.push(`UNTIL=${RRULE_DAY_FORMAT(end.date)}T235959Z`);
  return `RRULE:${parts.join(';')}`;
}

/** A start or an end, as Google's: a day for an all-day event, an instant otherwise. */
const googleTimeOf = (
  instant: string,
  { allDay, timeZone }: CalendarEventFields,
): GoogleEventTimeChange =>
  allDay
    ? { date: dayOf(instant, timeZone), dateTime: null, timeZone: null }
    : { date: null, dateTime: new Date(instant).toISOString(), timeZone };

/** What the bridge writes of an event (an insertion, or a patch keeping the rest at Google). */
export interface GoogleEventChange {
  summary: string;
  description: string;
  location: string;
  start: GoogleEventTimeChange;
  end: GoogleEventTimeChange;
  recurrence?: string[];
}

/**
 * An event's fields, as Google's event. An occurrence of a series changes alone: it takes no
 * rule (`occurrence`).
 */
export function googleEventOf(
  fields: CalendarEventFields,
  { occurrence = false } = {},
): GoogleEventChange {
  return {
    summary: fields.title,
    description: fields.description ?? '',
    location: fields.location ?? '',
    // Google's all-day end is exclusive too: the day after the last one.
    start: googleTimeOf(fields.start, fields),
    end: googleTimeOf(fields.end, fields),
    ...(!occurrence && { recurrence: fields.recurrence ? [rruleOf(fields.recurrence)] : [] }),
  };
}
