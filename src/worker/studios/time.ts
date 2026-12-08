import { Temporal } from 'temporal-polyfill';
import type { StudioQuery } from './types';

/** Time helpers for studio checks. Minutes count from midnight at the start
 * of the query's date, so a session past midnight ends after 1440. */

export type Window = { start: number; end: number };

const ZONE = 'Europe/London';
const WEEKDAYS = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday',
];
const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];

/** "18:00", "22:30:00" or "24:00" -> minutes from midnight. */
export const toMinutes = (time: string): number => {
	const [hours = 0, minutes = 0] = time.split(':').map(Number);
	return hours * 60 + minutes;
};

/** Minutes -> "HH:MM", wrapping past midnight. */
export const fromMinutes = (minutes: number): string => {
	const wrapped = minutes % 1440;
	const hours = Math.floor(wrapped / 60);
	return `${String(hours).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`;
};

export const queryWindow = ({ start, hours }: StudioQuery): Window => {
	const startMinutes = toMinutes(start);
	return { start: startMinutes, end: startMinutes + hours * 60 };
};

/** Whether `inner` lies wholly inside `outer`; touching ends count. */
export const fitsWithin = (inner: Window, outer: Window): boolean =>
	inner.start >= outer.start && inner.end <= outer.end;

export const overlaps = (a: Window, b: Window): boolean =>
	a.start < b.end && b.start < a.end;

export const windowLabel = ({ start, end }: Window): string =>
	`${fromMinutes(start)}-${end === 1440 ? '24:00' : fromMinutes(end)}`;

/** The query's start as a UTC instant, such as "2026-12-15T18:00:00Z". */
export const startInUtc = ({ date, start }: StudioQuery): string =>
	Temporal.PlainDateTime.from(`${date}T${start}`)
		.toZonedDateTime(ZONE)
		.toInstant()
		.toString();

/** "2026-12-08" -> "Tuesday, 08 December 2026", the form Factory's site sends. */
export const longDateLabel = (date: string): string => {
	const day = Temporal.PlainDate.from(date);
	const weekday = WEEKDAYS[day.dayOfWeek - 1];
	const month = MONTHS[day.month - 1];
	return `${weekday}, ${String(day.day).padStart(2, '0')} ${month} ${day.year}`;
};
