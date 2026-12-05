import { CalendarEventSchema } from '@ismou-workspace/calendar-contracts';
import { describe, expect, it } from 'vitest';
import {
  eventEntityIdOf,
  eventOf,
  googleEventOf,
  parseEventEntityId,
  rruleOf,
} from '../../../src/modules/events/google-event.mapper';

const ADA = '0a7d3c52-6f1e-4b8a-9c2d-1e4f5a6b7c8d';

const holiday = {
  title: 'Holiday',
  description: null,
  location: null,
  allDay: true,
  start: '2026-05-31T22:00:00.000Z',
  end: '2026-06-02T22:00:00.000Z',
  timeZone: 'Europe/Paris',
  recurrence: null,
};

describe('Google event ids', () => {
  it('name the calendar and the event, whatever the calendar id holds', () => {
    const calendarId = 'fr.french#holiday@group.v.calendar.google.com';
    const id = eventEntityIdOf(calendarId, 'abc_20260601T070000Z');

    expect(id).toMatch(/^[\w-]+\.abc_20260601T070000Z$/);
    expect(parseEventEntityId(id)).toEqual({ calendarId, eventId: 'abc_20260601T070000Z' });
  });

  it('name nothing when they are not of the bridge', () => {
    expect(parseEventEntityId('no-separator')).toBeUndefined();
    expect(parseEventEntityId('.event')).toBeUndefined();
    expect(parseEventEntityId('YWRh.')).toBeUndefined();
    expect(parseEventEntityId('not*base64.event')).toBeUndefined();
  });
});

describe('Google events, as events', () => {
  it('maps a timed event and an all-day one, in their zones', () => {
    const timed = eventOf(
      {
        id: 'e1',
        summary: 'Standup',
        start: { dateTime: '2026-06-01T09:00:00+02:00', timeZone: 'Europe/Paris' },
        end: { dateTime: '2026-06-01T09:15:00+02:00', timeZone: 'Europe/Paris' },
      },
      ADA,
      'UTC',
    );
    expect(CalendarEventSchema.parse(timed)).toEqual(timed);
    expect(timed).toMatchObject({
      start: '2026-06-01T07:00:00.000Z',
      end: '2026-06-01T07:15:00.000Z',
      timeZone: 'Europe/Paris',
      allDay: false,
      recurrence: null,
      createdBy: { accountId: ADA, appId: 'google' },
    });

    const allDay = eventOf(
      { id: 'e2', start: { date: '2026-06-01' }, end: { date: '2026-06-02' } },
      ADA,
      'Europe/Paris',
    );
    expect(allDay).toMatchObject({
      allDay: true,
      start: '2026-05-31T22:00:00.000Z',
      end: '2026-06-01T22:00:00.000Z',
      timeZone: 'Europe/Paris',
    });
  });

  it('maps fields back: days for an all-day event, clearing the instants', () => {
    expect(googleEventOf(holiday)).toMatchObject({
      start: { date: '2026-06-01', dateTime: null, timeZone: null },
      end: { date: '2026-06-03', dateTime: null, timeZone: null },
      recurrence: [],
    });
  });

  it('writes a series as a rule, and no rule for an occurrence', () => {
    const series = {
      ...holiday,
      recurrence: {
        frequency: 'weekly' as const,
        interval: 2,
        weekdays: ['MO' as const],
        end: { kind: 'never' as const },
      },
    };
    expect(googleEventOf(series).recurrence).toEqual(['RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO']);
    expect(googleEventOf(series, { occurrence: true })).not.toHaveProperty('recurrence');

    expect(
      rruleOf({
        frequency: 'weekly',
        interval: 2,
        weekdays: ['MO', 'TH'],
        end: { kind: 'count', count: 5 },
      }),
    ).toBe('RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,TH;COUNT=5');
    expect(
      rruleOf({
        frequency: 'daily',
        interval: 1,
        weekdays: [],
        end: { kind: 'until', date: '2026-07-01' },
      }),
    ).toBe('RRULE:FREQ=DAILY;INTERVAL=1;UNTIL=20260701T235959Z');
  });
});
