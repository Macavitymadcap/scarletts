import { describe, expect, test } from 'bun:test';
import {
	fitsWithin,
	fromMinutes,
	longDateLabel,
	overlaps,
	queryWindow,
	startInUtc,
	toMinutes,
	windowLabel,
} from '../../../src/worker/studios/time';

describe('toMinutes', () => {
	test.each([
		['00:00', 0],
		['18:00', 1080],
		['22:30:00', 1350],
		['24:00', 1440],
	])('reads %s as %i minutes', (time, minutes) => {
		// Act
		const result = toMinutes(time);

		// Assert
		expect(result).toBe(minutes);
	});
});

describe('fromMinutes', () => {
	test('writes minutes as HH:MM', () => {
		// Arrange
		const minutes = 1110;

		// Act
		const result = fromMinutes(minutes);

		// Assert
		expect(result).toBe('18:30');
	});

	test('wraps past midnight', () => {
		// Arrange
		const minutes = 1500;

		// Act
		const result = fromMinutes(minutes);

		// Assert
		expect(result).toBe('01:00');
	});
});

describe('queryWindow', () => {
	test('runs from the start for the given hours', () => {
		// Arrange
		const query = { date: '2026-12-15', start: '18:00', hours: 3 };

		// Act
		const result = queryWindow(query);

		// Assert
		expect(result).toEqual({ start: 1080, end: 1260 });
	});

	test('ends after 1440 when the session runs past midnight', () => {
		// Arrange
		const query = { date: '2026-12-15', start: '22:00', hours: 3 };

		// Act
		const result = queryWindow(query);

		// Assert
		expect(result.end).toBe(1500);
	});
});

describe('fitsWithin', () => {
	const outer = { start: 600, end: 1350 };

	test('accepts a window that touches both ends', () => {
		// Arrange
		const inner = { start: 600, end: 1350 };

		// Act
		const result = fitsWithin(inner, outer);

		// Assert
		expect(result).toBe(true);
	});

	test('refuses a window that ends one minute late', () => {
		// Arrange
		const inner = { start: 1170, end: 1351 };

		// Act
		const result = fitsWithin(inner, outer);

		// Assert
		expect(result).toBe(false);
	});

	test('refuses a window that starts one minute early', () => {
		// Arrange
		const inner = { start: 599, end: 700 };

		// Act
		const result = fitsWithin(inner, outer);

		// Assert
		expect(result).toBe(false);
	});
});

describe('overlaps', () => {
	test('is true when the windows share time', () => {
		// Arrange
		const a = { start: 1080, end: 1260 };
		const b = { start: 1140, end: 1380 };

		// Act
		const result = overlaps(a, b);

		// Assert
		expect(result).toBe(true);
	});

	test('is false when one ends as the other starts', () => {
		// Arrange
		const a = { start: 900, end: 1080 };
		const b = { start: 1080, end: 1260 };

		// Act
		const result = overlaps(a, b);

		// Assert
		expect(result).toBe(false);
	});
});

describe('windowLabel', () => {
	test('shows a window ending at midnight as 24:00', () => {
		// Arrange
		const window = { start: 1260, end: 1440 };

		// Act
		const result = windowLabel(window);

		// Assert
		expect(result).toBe('21:00-24:00');
	});
});

describe('startInUtc', () => {
	test('keeps the hour in winter, when London is on GMT', () => {
		// Arrange
		const query = { date: '2026-12-15', start: '18:00', hours: 3 };

		// Act
		const result = startInUtc(query);

		// Assert
		expect(result).toBe('2026-12-15T18:00:00Z');
	});

	test('takes an hour off in summer, when London is on BST', () => {
		// Arrange
		const query = { date: '2027-06-15', start: '18:00', hours: 3 };

		// Act
		const result = startInUtc(query);

		// Assert
		expect(result).toBe('2027-06-15T17:00:00Z');
	});

	test('moves to the day before for a summer start just after midnight', () => {
		// Arrange
		const query = { date: '2027-06-15', start: '00:30', hours: 2 };

		// Act
		const result = startInUtc(query);

		// Assert
		expect(result).toBe('2027-06-14T23:30:00Z');
	});
});

describe('longDateLabel', () => {
	test('writes the date the way Factory sends it, with a two-digit day', () => {
		// Arrange
		const date = '2026-12-08';

		// Act
		const result = longDateLabel(date);

		// Assert
		expect(result).toBe('Tuesday, 08 December 2026');
	});

	test('names Sunday, the last day of the week', () => {
		// Arrange
		const date = '2026-12-13';

		// Act
		const result = longDateLabel(date);

		// Assert
		expect(result).toBe('Sunday, 13 December 2026');
	});
});
