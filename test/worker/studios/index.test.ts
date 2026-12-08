import { describe, expect, test } from 'bun:test';
import {
	checkStudio,
	isStudioId,
	parseStudioQuery,
} from '../../../src/worker/studios';
import type { Studio } from '../../../src/worker/studios/types';

const TODAY = '2026-12-08';

describe('parseStudioQuery', () => {
	test('reads a full search', () => {
		// Arrange
		const values = { date: '2026-12-15', start: '18:00', hours: '4' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result).toEqual({
			ok: true,
			value: { date: '2026-12-15', start: '18:00', hours: 4 },
		});
	});

	test('uses 3 hours when no length is given', () => {
		// Arrange
		const values = { date: '2026-12-15', start: '18:00' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result.ok && result.value.hours).toBe(3);
	});

	test('uses 3 hours when the length is blank', () => {
		// Arrange
		const values = { date: '2026-12-15', start: '18:00', hours: ' ' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result.ok && result.value.hours).toBe(3);
	});

	test('accepts today', () => {
		// Arrange
		const values = { date: TODAY, start: '18:00' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result.ok).toBe(true);
	});

	test('refuses a date in the past', () => {
		// Arrange
		const values = { date: '2026-12-07', start: '18:00' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result).toEqual({
			ok: false,
			errors: ['Pick today or a later date.'],
		});
	});

	test('refuses a date that does not exist', () => {
		// Arrange
		const values = { date: '2026-02-30', start: '18:00' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result).toEqual({ ok: false, errors: ['Pick a date.'] });
	});

	test('refuses a missing start time', () => {
		// Arrange
		const values = { date: '2026-12-15' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result).toEqual({ ok: false, errors: ['Pick a start time.'] });
	});

	test.each(['0', '9', '2.5', '-1', 'three'])(
		'refuses a length of %s',
		(hours) => {
			// Arrange
			const values = { date: '2026-12-15', start: '18:00', hours };

			// Act
			const result = parseStudioQuery(values, TODAY);

			// Assert
			expect(result).toEqual({
				ok: false,
				errors: ['Pick a length of 1 to 8 hours.'],
			});
		},
	);

	test.each(['1', '8'])('accepts a length of %s, at the limit', (hours) => {
		// Arrange
		const values = { date: '2026-12-15', start: '18:00', hours };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result.ok).toBe(true);
	});

	test('lists every problem at once', () => {
		// Arrange
		const values = { date: '', start: '', hours: '0' };

		// Act
		const result = parseStudioQuery(values, TODAY);

		// Assert
		expect(result.ok ? [] : result.errors).toHaveLength(3);
	});
});

describe('isStudioId', () => {
	test('knows the four studios', () => {
		// Arrange
		const ids = ['room4', 'pirate', 'factory', 'brunel'];

		// Act
		const result = ids.every(isStudioId);

		// Assert
		expect(result).toBe(true);
	});

	test('refuses anything else', () => {
		// Arrange
		const id = 'toString';

		// Act
		const result = isStudioId(id);

		// Assert
		expect(result).toBe(false);
	});
});

describe('checkStudio', () => {
	const query = { date: '2026-12-15', start: '18:00', hours: 3 };
	const studio = (check: Studio['check']): Studio => ({
		id: 'room4',
		name: 'Test studio',
		bookUrl: () => 'https://example.com',
		check,
	});

	test('passes on the studio result', async () => {
		// Arrange
		const result = { rooms: [{ room: 'A', status: 'free' as const }] };
		const working = studio(async () => result);

		// Act
		const checked = await checkStudio(working, query, fetch);

		// Assert
		expect(checked).toEqual({ ok: true, result });
	});

	test('turns a thrown error into a message', async () => {
		// Arrange
		const broken = studio(async () => {
			throw new Error('example.com answered 500');
		});

		// Act
		const checked = await checkStudio(broken, query, fetch);

		// Assert
		expect(checked).toEqual({ ok: false, error: 'example.com answered 500' });
	});

	test('gives up when a fetch takes longer than the timeout', async () => {
		// Arrange
		const hanging = studio((_query, fetcher) =>
			fetcher('https://example.com').then(() => ({ rooms: [] })),
		);
		const neverAnswers = (_url: string, init?: RequestInit) =>
			new Promise<Response>((_resolve, reject) => {
				init?.signal?.addEventListener('abort', () =>
					reject(new Error('timed out')),
				);
			});

		// Act
		const checked = await checkStudio(hanging, query, neverAnswers, 10);

		// Assert
		expect(checked).toEqual({ ok: false, error: 'timed out' });
	});
});
