import { beforeEach, describe, expect, test } from 'bun:test';
import { Temporal } from 'temporal-polyfill';
import { createApp, type Env } from '../../../src/worker/app';
import { testDatabase } from '../sqlite-d1';
import { fakeFetch, fixture, jsonResponse } from './fake-fetch';

const LOCAL = 'http://localhost:8787';
const NOW = Temporal.Instant.from('2026-12-08T12:00:00Z');
const SEARCH = 'date=2026-12-15&start=18:00&hours=3';

let env: Env;

const appWith = (routes: Record<string, () => Response> = {}) =>
	createApp({
		keysFor: () => async () => [],
		now: () => NOW,
		fetchStudio: fakeFetch(routes).fetcher,
	});

const get = (path: string, routes?: Record<string, () => Response>) =>
	appWith(routes).request(`${LOCAL}${path}`, {}, env);

beforeEach(async () => {
	const { db } = await testDatabase();
	await db
		.prepare('INSERT INTO members (email, name) VALUES (?, ?)')
		.bind('dan@example.com', 'Dan')
		.run();
	env = {
		DB: db,
		ACCESS_TEAM_DOMAIN: 'team.cloudflareaccess.com',
		ACCESS_AUD: 'aud',
		DEV_EMAIL: 'dan@example.com',
	};
});

describe('studio search page', () => {
	test('is refused to someone who is not a member', async () => {
		// Arrange
		env.DEV_EMAIL = 'stranger@example.com';

		// Act
		const response = await get('/crew/studios');

		// Assert
		expect(response.status).toBe(403);
	});

	test('starts on today at 18:00 for 3 hours', async () => {
		// Act
		const html = await (await get('/crew/studios')).text();

		// Assert
		expect(html).toContain('value="2026-12-08"');
		expect(html).toContain('value="18:00"');
		expect(html).toContain('value="3"');
	});

	test('shows no results before a search', async () => {
		// Act
		const html = await (await get('/crew/studios')).text();

		// Assert
		expect(html).not.toContain('/crew/studios/results/');
	});

	test('loads a panel for each studio after a search', async () => {
		// Act
		const html = await (await get(`/crew/studios?${SEARCH}`)).text();

		// Assert
		for (const id of ['room4', 'pirate', 'factory', 'brunel']) {
			expect(html).toContain(`/crew/studios/results/${id}?`);
		}
	});

	test('shows the search it is checking', async () => {
		// Act
		const html = await (await get(`/crew/studios?${SEARCH}`)).text();

		// Assert
		expect(html).toContain('Tuesday, 15 December 2026 from 18:00 for 3 hours');
	});

	test('shows the reasons for a bad search', async () => {
		// Act
		const response = await get('/crew/studios?date=2026-12-01&start=18:00');

		// Assert
		expect(response.status).toBe(422);
		expect(await response.text()).toContain('Pick today or a later date.');
	});

	test('is linked from the crew navigation', async () => {
		// Act
		const html = await (await get('/crew')).text();

		// Assert
		expect(html).toContain('href="/crew/studios"');
	});
});

describe('studio results', () => {
	test('shows the free rooms for one studio', async () => {
		// Arrange
		const body = JSON.parse(await fixture('room4.json'));
		const routes = { '/api/availability/': () => jsonResponse(body) };

		// Act
		const html = await (
			await get(`/crew/studios/results/room4?${SEARCH}`, routes)
		).text();

		// Assert
		expect(html).toContain('2 of 4 rooms free.');
	});

	test('says when a studio could not be checked', async () => {
		// Arrange
		const routes = {
			'/api/availability/': () => new Response('Down', { status: 503 }),
		};

		// Act
		const html = await (
			await get(`/crew/studios/results/room4?${SEARCH}`, routes)
		).text();

		// Assert
		expect(html).toContain(
			'check Room 4 (room4studios.bookaroo.online answered 503).',
		);
	});

	test('answers 404 for a studio it does not know', async () => {
		// Act
		const response = await get(`/crew/studios/results/elsewhere?${SEARCH}`);

		// Assert
		expect(response.status).toBe(404);
	});

	test('refuses a bad search', async () => {
		// Act
		const response = await get('/crew/studios/results/room4?date=nope');

		// Assert
		expect(response.status).toBe(422);
	});
});
