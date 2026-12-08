import { fitsWithin, queryWindow, toMinutes } from './time';
import {
	type Fetcher,
	fetchOk,
	type RoomResult,
	type Studio,
	type StudioQuery,
	type StudioResult,
} from './types';

/** Room 4 Studios, through the read-only availability API its Bookaroo booking
 * site publishes (spec at room4studios.bookaroo.online/openapi.yaml). */

const BASE = 'https://room4studios.bookaroo.online';

export const ROOM4_NOTE =
	'Room 4 needs at least 4 hours at some peak times, so a shorter slot may be refused at checkout.';

type Room4Room = {
	room_name: string;
	status: 'AVAILABLE' | 'FULLY_BOOKED';
	slots: { start: string; end: string }[][];
	pricing?: { formatted_price: string };
};

type Room4Day = {
	business_status: 'OPEN' | 'CLOSED';
	closure_reason?: string;
	rooms: Room4Room[];
};

export type Room4Response = { available_slots: Room4Day[][] };

const roomResult = (room: Room4Room, query: StudioQuery): RoomResult => {
	const wanted = queryWindow(query);
	const free = room.slots.flat().some((slot) =>
		fitsWithin(wanted, {
			start: toMinutes(slot.start),
			end: toMinutes(slot.end),
		}),
	);
	return {
		room: room.room_name,
		status: free ? 'free' : 'taken',
		price: free ? room.pricing?.formatted_price : undefined,
	};
};

export const parseRoom4 = (
	response: Room4Response,
	query: StudioQuery,
): StudioResult => {
	const day = response.available_slots[0]?.[0];
	if (!day) throw new Error('Room 4 sent no day');
	if (day.business_status === 'CLOSED') {
		return {
			rooms: [],
			note: `Closed: ${day.closure_reason ?? 'no reason given'}.`,
		};
	}
	return {
		rooms: day.rooms.map((room) => roomResult(room, query)),
		note: ROOM4_NOTE,
	};
};

const check = async (
	query: StudioQuery,
	fetcher: Fetcher,
): Promise<StudioResult> => {
	const url = `${BASE}/api/availability/?start_date=${query.date}&end_date=${query.date}`;
	const response = await fetchOk(fetcher, url);
	return parseRoom4((await response.json()) as Room4Response, query);
};

export const room4: Studio = {
	id: 'room4',
	name: 'Room 4',
	bookUrl: () => `${BASE}/`,
	check,
};
