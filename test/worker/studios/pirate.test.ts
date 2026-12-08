import { describe, expect, test } from 'bun:test';
import {
	parsePirate,
	pirate,
	pirateSearchUrl,
} from '../../../src/worker/studios/pirate';
import { fakeFetch, fixture, jsonResponse } from './fake-fetch';

const evening = { date: '2026-12-15', start: '18:00', hours: 3 };
const studios = async () => JSON.parse(await fixture('pirate.json'));

describe('parsePirate', () => {
	test('keeps only rehearsal rooms', async () => {
		// Arrange
		const search = await studios();

		// Act
		const result = parsePirate(search);

		// Assert
		expect(result.rooms.map((room) => room.room)).not.toContain('Studio 10');
	});

	test('sorts rooms by number', async () => {
		// Arrange
		const search = await studios();

		// Act
		const result = parsePirate(search);

		// Assert
		expect(result.rooms.map((room) => room.room)).toEqual([
			'Studio 2',
			'Studio 3',
			'Studio 6',
		]);
	});

	test('marks a bookable room free with its price', async () => {
		// Arrange
		const search = await studios();

		// Act
		const result = parsePirate(search);

		// Assert
		expect(result.rooms[1]).toEqual({
			room: 'Studio 3',
			status: 'free',
			price: '£45.00',
		});
	});

	test('marks an unavailable room taken without a price', async () => {
		// Arrange
		const search = await studios();

		// Act
		const result = parsePirate(search);

		// Assert
		expect(result.rooms[0]).toEqual({
			room: 'Studio 2',
			status: 'taken',
			price: undefined,
		});
	});

	test('returns no rooms for an empty search', () => {
		// Arrange
		const search: Parameters<typeof parsePirate>[0] = [];

		// Act
		const result = parsePirate(search);

		// Assert
		expect(result.rooms).toEqual([]);
	});
});

describe('pirateSearchUrl', () => {
	test('sends the start in UTC with the site and length', () => {
		// Arrange
		const summer = { date: '2027-06-15', start: '18:00', hours: 3 };

		// Act
		const url = new URL(pirateSearchUrl(summer));

		// Assert
		expect(Object.fromEntries(url.searchParams)).toEqual({
			deck_slug: 'lincoln-street-bristol',
			duration: '3',
			start_time: '2027-06-15T17:00:00Z',
		});
	});
});

describe('pirate.check', () => {
	test('sends a language, which the API needs', async () => {
		// Arrange
		const body = await studios();
		const { fetcher, calls } = fakeFetch({
			'api.pirate.com': () => jsonResponse(body),
		});

		// Act
		await pirate.check(evening, fetcher);

		// Assert
		const headers = new Headers(calls[0]?.init?.headers);
		expect(headers.get('Accept-Language')).toBe('en');
	});
});

describe('pirate.bookUrl', () => {
	test('opens the Bristol search at the hour and length', () => {
		// Arrange
		const query = { date: '2026-12-15', start: '09:00', hours: 3 };

		// Act
		const url = pirate.bookUrl(query);

		// Assert
		expect(url).toBe(
			'https://book.pirate.com/?site=lincoln-street-bristol&date=2026-12-15&time=9&duration=3',
		);
	});
});
