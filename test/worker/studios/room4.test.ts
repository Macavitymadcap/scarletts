import { describe, expect, test } from 'bun:test';
import {
	parseRoom4,
	ROOM4_NOTE,
	type Room4Response,
	room4,
} from '../../../src/worker/studios/room4';
import { fakeFetch, fixture, jsonResponse } from './fake-fetch';

const evening = { date: '2026-12-15', start: '18:00', hours: 3 };
const response = async (): Promise<Room4Response> =>
	JSON.parse(await fixture('room4.json'));

const roomNamed = (result: ReturnType<typeof parseRoom4>, name: string) =>
	result.rooms.find((room) => room.room === name);

describe('parseRoom4', () => {
	test('marks a room free when the session fits in its open window', async () => {
		// Arrange
		const day = await response();

		// Act
		const result = parseRoom4(day, evening);

		// Assert
		expect(roomNamed(result, 'The Billie Room')).toEqual({
			room: 'The Billie Room',
			status: 'free',
			price: 'from £21.99',
		});
	});

	test('marks a room taken when its window closes as the session starts', async () => {
		// Arrange
		const day = await response();

		// Act
		const result = parseRoom4(day, evening);

		// Assert
		expect(roomNamed(result, 'The David Room')?.status).toBe('taken');
	});

	test('marks a fully booked room taken', async () => {
		// Arrange
		const day = await response();

		// Act
		const result = parseRoom4(day, evening);

		// Assert
		expect(roomNamed(result, 'The Jimi Room')?.status).toBe('taken');
	});

	test('leaves the price off a taken room', async () => {
		// Arrange
		const day = await response();

		// Act
		const result = parseRoom4(day, evening);

		// Assert
		expect(roomNamed(result, 'The David Room')?.price).toBeUndefined();
	});

	test('accepts a session that ends exactly at closing', async () => {
		// Arrange
		const day = await response();
		const lateSession = { date: '2026-12-15', start: '19:30', hours: 3 };

		// Act
		const result = parseRoom4(day, lateSession);

		// Assert
		expect(roomNamed(result, 'The Louis Room')?.status).toBe('free');
	});

	test('refuses a session that runs past closing', async () => {
		// Arrange
		const day = await response();
		const tooLate = { date: '2026-12-15', start: '20:00', hours: 3 };

		// Act
		const result = parseRoom4(day, tooLate);

		// Assert
		expect(roomNamed(result, 'The Louis Room')?.status).toBe('taken');
	});

	test('adds the peak-time note', async () => {
		// Arrange
		const day = await response();

		// Act
		const result = parseRoom4(day, evening);

		// Assert
		expect(result.note).toBe(ROOM4_NOTE);
	});

	test('reports a closed day with its reason and no rooms', () => {
		// Arrange
		const closed: Room4Response = {
			available_slots: [
				[{ business_status: 'CLOSED', closure_reason: 'Christmas', rooms: [] }],
			],
		};

		// Act
		const result = parseRoom4(closed, evening);

		// Assert
		expect(result).toEqual({ rooms: [], note: 'Closed: Christmas.' });
	});

	test('fails when no day comes back', () => {
		// Arrange
		const empty: Room4Response = { available_slots: [] };

		// Act
		const act = () => parseRoom4(empty, evening);

		// Assert
		expect(act).toThrow('Room 4 sent no day');
	});
});

describe('room4.check', () => {
	test('asks for the single day searched', async () => {
		// Arrange
		const body = await response();
		const { fetcher, calls } = fakeFetch({
			'/api/availability/': () => jsonResponse(body),
		});

		// Act
		await room4.check(evening, fetcher);

		// Assert
		expect(calls[0]?.url).toBe(
			'https://room4studios.bookaroo.online/api/availability/?start_date=2026-12-15&end_date=2026-12-15',
		);
	});

	test('fails when the API refuses the request', async () => {
		// Arrange
		const { fetcher } = fakeFetch({
			'/api/availability/': () => new Response('Bad date', { status: 400 }),
		});

		// Act
		const act = () => room4.check(evening, fetcher);

		// Assert
		expect(act).toThrow('room4studios.bookaroo.online answered 400');
	});
});
