import { describe, expect, test } from 'bun:test';
import {
	factory,
	factoryRequestBody,
	parseFactory,
} from '../../../src/worker/studios/factory';
import type { StudioResult } from '../../../src/worker/studios/types';
import { fakeFetch, fixture } from './fake-fetch';

const evening = { date: '2026-12-15', start: '18:00', hours: 3 };
const html = () => fixture('factory.html');

const roomNamed = (result: StudioResult, name: string) =>
	result.rooms.find((room) => room.room === name);

describe('parseFactory', () => {
	test('names rooms by the number shown on the site', async () => {
		// Arrange
		const page = await html();

		// Act
		const result = await parseFactory(page, evening);

		// Assert
		expect(result.rooms.map((room) => room.room)).toEqual([
			'Room 01',
			'Room 02',
			'Room 03',
			'Room 05',
			'Room 07',
			'Room 08',
			'Room 09',
			'Room 10',
		]);
	});

	test('marks a room free when a free block matches the session', async () => {
		// Arrange
		const page = await html();

		// Act
		const result = await parseFactory(page, evening);

		// Assert
		expect(roomNamed(result, 'Room 02')).toEqual({
			room: 'Room 02',
			status: 'free',
			price: '£45.00',
			note: undefined,
		});
	});

	test('marks a room taken when the matching block is booked', async () => {
		// Arrange
		const page = await html();

		// Act
		const result = await parseFactory(page, evening);

		// Assert
		expect(roomNamed(result, 'Room 01')?.status).toBe('taken');
	});

	test('lists the free blocks of a taken room', async () => {
		// Arrange
		const page = await html();

		// Act
		const result = await parseFactory(page, evening);

		// Assert
		expect(roomNamed(result, 'Room 01')?.note).toBe(
			'Free blocks: 09:00-12:00, 12:00-15:00, 15:00-18:00, 21:00-24:00.',
		);
	});

	test('adds no note to a room with nothing free', async () => {
		// Arrange
		const page = await html();

		// Act
		const result = await parseFactory(page, evening);

		// Assert
		expect(roomNamed(result, 'Room 03')?.note).toBeUndefined();
	});

	test('fits a session inside a longer block and says how it is sold', async () => {
		// Arrange
		const page = await html();
		const lateSession = { date: '2026-12-15', start: '19:00', hours: 3 };

		// Act
		const result = await parseFactory(page, lateSession);

		// Assert
		expect(roomNamed(result, 'Room 02')).toEqual({
			room: 'Room 02',
			status: 'free',
			price: '£60.00',
			note: 'Sold as 19:00-23:00.',
		});
	});

	test('marks a room taken when no block lines up with the session', async () => {
		// Arrange
		const page = await html();
		const offGrid = { date: '2026-12-15', start: '10:00', hours: 3 };

		// Act
		const result = await parseFactory(page, offGrid);

		// Assert
		expect(roomNamed(result, 'Room 02')?.status).toBe('taken');
	});

	test('fails when the page has no rooms', async () => {
		// Arrange
		const page = '<p>Something went wrong</p>';

		// Act
		const act = () => parseFactory(page, evening);

		// Assert
		expect(act).toThrow('Factory sent no rooms');
	});
});

describe('factoryRequestBody', () => {
	test('asks for rehearsals on the date written out in full', () => {
		// Arrange
		const query = { date: '2026-12-08', start: '18:00', hours: 3 };

		// Act
		const body = factoryRequestBody(query);

		// Assert
		expect(Object.fromEntries(body)).toEqual({
			request: 'bookings-sessions',
			'data[serviceid]': '1',
			'data[date]': 'Tuesday, 08 December 2026',
		});
	});
});

describe('factory.check', () => {
	test('posts to the booking fragment', async () => {
		// Arrange
		const page = await html();
		const { fetcher, calls } = fakeFetch({
			'ajax.php': () => new Response(page),
		});

		// Act
		await factory.check(evening, fetcher);

		// Assert
		expect(calls[0]?.init?.method).toBe('POST');
	});
});
