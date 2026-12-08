import { startInUtc } from './time';
import {
	type Fetcher,
	fetchOk,
	type Studio,
	type StudioQuery,
	type StudioResult,
} from './types';

/** Pirate Studios, Bristol (Lincoln Street), through the public search API its
 * booking site uses. The search covers every studio type; only rehearsal rooms
 * are kept. */

const SITE = 'lincoln-street-bristol';

type PirateStudio = {
	studio: { name: string };
	studio_type: { studio_supertype: { name: string } };
	booking_status: { status: boolean; reason?: string };
	price: { amount: string; currency: string };
};

const roomNumber = (name: string): number =>
	Number(name.match(/\d+/)?.[0] ?? Number.MAX_SAFE_INTEGER);

export const parsePirate = (studios: PirateStudio[]): StudioResult => ({
	rooms: studios
		.filter(
			(studio) => studio.studio_type.studio_supertype.name === 'Rehearsal',
		)
		.sort((a, b) => roomNumber(a.studio.name) - roomNumber(b.studio.name))
		.map((studio) => {
			const free = studio.booking_status.status;
			return {
				room: studio.studio.name,
				status: free ? 'free' : 'taken',
				price: free ? `£${studio.price.amount}` : undefined,
			};
		}),
});

export const pirateSearchUrl = (query: StudioQuery): string => {
	const params = new URLSearchParams({
		deck_slug: SITE,
		duration: String(query.hours),
		start_time: startInUtc(query),
	});
	return `https://api.pirate.com/v1/search?${params}`;
};

const check = async (
	query: StudioQuery,
	fetcher: Fetcher,
): Promise<StudioResult> => {
	const response = await fetchOk(fetcher, pirateSearchUrl(query), {
		// The API refuses requests without a language.
		headers: { 'Accept-Language': 'en' },
	});
	return parsePirate((await response.json()) as PirateStudio[]);
};

export const pirate: Studio = {
	id: 'pirate',
	name: 'Pirate (Lincoln Street)',
	bookUrl: (query) => {
		const params = new URLSearchParams({
			site: SITE,
			date: query.date,
			time: String(Number(query.start.slice(0, 2))),
			duration: String(query.hours),
		});
		return `https://book.pirate.com/?${params}`;
	},
	check,
};
