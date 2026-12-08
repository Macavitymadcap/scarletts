import type { Fetcher } from '../../../src/worker/studios/types';

export type FetchCall = { url: string; init?: RequestInit };

export type FakeFetch = { fetcher: Fetcher; calls: FetchCall[] };

/** A fetcher that answers each URL containing a key with its canned response,
 * records every call, and fails on anything else. */
export const fakeFetch = (
	routes: Record<string, () => Response>,
): FakeFetch => {
	const calls: FetchCall[] = [];
	const fetcher: Fetcher = async (url, init) => {
		calls.push({ url, init });
		const match = Object.entries(routes).find(([key]) => url.includes(key));
		if (!match) throw new Error(`Unexpected fetch: ${url}`);
		return match[1]();
	};
	return { fetcher, calls };
};

export const fixture = (name: string): Promise<string> =>
	Bun.file(new URL(`./fixtures/${name}`, import.meta.url)).text();

export const jsonResponse = (body: unknown): Response =>
	new Response(JSON.stringify(body), {
		headers: { 'Content-Type': 'application/json' },
	});
