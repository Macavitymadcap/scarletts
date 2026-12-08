import { describe, expect, test } from 'bun:test';
import {
	type BrunelSlotsResponse,
	brunel,
	brunelServices,
	brunelSlotsRequest,
	isBrunelSlotFree,
} from '../../../src/worker/studios/brunel';
import { fakeFetch, fixture, jsonResponse } from './fake-fetch';

const evening = { date: '2026-12-15', start: '18:00', hours: 3 };
const slots = async (): Promise<BrunelSlotsResponse> =>
	JSON.parse(await fixture('brunel-slots.json'));
const tokens = {
	apps: {
		'13d21c63-b5ec-5912-8397-c3a5ddb27a97': { instance: 'visitor-token' },
	},
};

describe('isBrunelSlotFree', () => {
	test('is true when a bookable slot starts at the session start', async () => {
		// Arrange
		const response = await slots();

		// Act
		const result = isBrunelSlotFree(response, evening);

		// Assert
		expect(result).toBe(true);
	});

	test('is false when no slot starts at the session start', async () => {
		// Arrange
		const response = await slots();
		const unlisted = { date: '2026-12-15', start: '19:00', hours: 3 };

		// Act
		const result = isBrunelSlotFree(response, unlisted);

		// Assert
		expect(result).toBe(false);
	});

	test('is false when the slot at the start is not bookable', async () => {
		// Arrange
		const response = await slots();
		const full = { date: '2026-12-15', start: '20:00', hours: 3 };

		// Act
		const result = isBrunelSlotFree(response, full);

		// Assert
		expect(result).toBe(false);
	});

	test('is false when the slot is bookable but has no room left', () => {
		// Arrange
		const response = {
			timeSlots: [
				{
					localStartDate: '2026-12-15T18:00:00',
					bookable: true,
					remainingCapacity: 0,
				},
			],
		};

		// Act
		const result = isBrunelSlotFree(response, evening);

		// Assert
		expect(result).toBe(false);
	});

	test('is false when no slots come back', () => {
		// Arrange
		const response = {};

		// Act
		const result = isBrunelSlotFree(response, evening);

		// Assert
		expect(result).toBe(false);
	});
});

describe('brunelServices', () => {
	test.each([1, 2, 3, 4, 5])('has all 8 rooms for %i hours', (hours) => {
		// Act
		const rooms = Object.keys(brunelServices[hours] ?? {});

		// Assert
		expect(rooms).toHaveLength(8);
	});

	test('uses each service only once', () => {
		// Arrange
		const ids = Object.values(brunelServices).flatMap((rooms) =>
			Object.values(rooms).map((service) => service.id),
		);

		// Act
		const unique = new Set(ids);

		// Assert
		expect(unique.size).toBe(40);
	});
});

describe('brunelSlotsRequest', () => {
	test('asks for bookable slots over the whole London day', () => {
		// Arrange
		const serviceId = 'service-1';

		// Act
		const body = brunelSlotsRequest(serviceId, '2026-12-15');

		// Assert
		expect(body).toEqual({
			serviceId: 'service-1',
			fromLocalDate: '2026-12-15T00:00:00',
			toLocalDate: '2026-12-15T23:59:59',
			timeZone: 'Europe/London',
			bookable: true,
			includeNonBookable: false,
		});
	});
});

describe('brunel.check', () => {
	test('checks all 8 rooms', async () => {
		// Arrange
		const body = await slots();
		const { fetcher, calls } = fakeFetch({
			'access-tokens': () => jsonResponse(tokens),
			'time-slots': () => jsonResponse(body),
		});

		// Act
		await brunel.check(evening, fetcher);

		// Assert
		const slotCalls = calls.filter((call) => call.url.includes('time-slots'));
		expect(slotCalls).toHaveLength(8);
	});

	test('sends the visitor token with each slots request', async () => {
		// Arrange
		const body = await slots();
		const { fetcher, calls } = fakeFetch({
			'access-tokens': () => jsonResponse(tokens),
			'time-slots': () => jsonResponse(body),
		});

		// Act
		await brunel.check(evening, fetcher);

		// Assert
		const slotCall = calls.find((call) => call.url.includes('time-slots'));
		expect(new Headers(slotCall?.init?.headers).get('Authorization')).toBe(
			'visitor-token',
		);
	});

	test('links each room to its own calendar', async () => {
		// Arrange
		const body = await slots();
		const { fetcher } = fakeFetch({
			'access-tokens': () => jsonResponse(tokens),
			'time-slots': () => jsonResponse(body),
		});

		// Act
		const result = await brunel.check(evening, fetcher);

		// Assert
		expect(result.rooms[0]).toEqual({
			room: 'Studio One',
			status: 'free',
			bookUrl:
				'https://www.brunelstudios.co.uk/booking-calendar/3hr-rehearsal?timezone=Europe%2FLondon',
		});
	});

	test('explains that it only takes 1 to 5 hours', async () => {
		// Arrange
		const { fetcher } = fakeFetch({});
		const long = { date: '2026-12-15', start: '12:00', hours: 6 };

		// Act
		const result = await brunel.check(long, fetcher);

		// Assert
		expect(result).toEqual({
			rooms: [],
			note: 'Brunel only takes sessions of 1 to 5 hours.',
		});
	});

	test('makes no requests for a length it cannot take', async () => {
		// Arrange
		const { fetcher, calls } = fakeFetch({});
		const long = { date: '2026-12-15', start: '12:00', hours: 6 };

		// Act
		await brunel.check(long, fetcher);

		// Assert
		expect(calls).toHaveLength(0);
	});

	test('fails when the site gives no bookings token', async () => {
		// Arrange
		const { fetcher } = fakeFetch({
			'access-tokens': () => jsonResponse({ apps: {} }),
		});

		// Act
		const act = () => brunel.check(evening, fetcher);

		// Assert
		expect(act).toThrow('Brunel sent no bookings token');
	});
});
