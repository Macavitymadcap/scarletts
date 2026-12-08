import {
	fitsWithin,
	longDateLabel,
	queryWindow,
	toMinutes,
	type Window,
	windowLabel,
} from './time';
import {
	type Fetcher,
	fetchOk,
	type RoomResult,
	type Studio,
	type StudioQuery,
	type StudioResult,
} from './types';

/** Factory Studios, through the HTML fragment its booking page loads. Rooms are
 * sold in fixed blocks (09-12, 12-15, 15-18, 18-21, 19-23, 21-24), and a booked
 * block's checkbox is disabled. */

const BASE = 'https://www.factorystudios-bookings.co.uk';
const REHEARSALS_SERVICE_ID = '1';

type Block = { window: Window; booked: boolean; text: string };
type Room = { name: string; blocks: Block[] };

const PRICE = /(?:&pound;|£)\s*([\d.]+)/;

/** Reads the rooms and their blocks out of the booking fragment. */
export const readFactoryRooms = async (html: string): Promise<Room[]> => {
	const rooms: Room[] = [];
	const currentRoom = () => rooms.at(-1);
	const currentBlock = () => currentRoom()?.blocks.at(-1);

	await new HTMLRewriter()
		.on('.time-table-num a', {
			element: () => {
				rooms.push({ name: '', blocks: [] });
			},
			text: (chunk) => {
				const room = currentRoom();
				if (room) room.name += chunk.text;
			},
		})
		.on('.time-table-slots label', {
			element: () => {
				currentRoom()?.blocks.push({
					window: { start: 0, end: 0 },
					booked: false,
					text: '',
				});
			},
			text: (chunk) => {
				const block = currentBlock();
				if (block) block.text += chunk.text;
			},
		})
		.on('.time-table-slots input', {
			element: (input) => {
				const block = currentBlock();
				if (!block) return;
				block.window = {
					start: toMinutes(input.getAttribute('data-start') ?? '0:00'),
					end: toMinutes(input.getAttribute('data-end') ?? '0:00'),
				};
				block.booked = input.hasAttribute('disabled');
			},
		})
		.transform(new Response(html))
		.text();

	return rooms.map((room) => ({ ...room, name: room.name.trim() }));
};

const priceOf = (block: Block): string | undefined => {
	const amount = block.text.match(PRICE)?.[1];
	return amount ? `£${amount}` : undefined;
};

const length = (window: Window): number => window.end - window.start;

const roomResult = (room: Room, query: StudioQuery): RoomResult => {
	const wanted = queryWindow(query);
	const freeBlocks = room.blocks.filter((block) => !block.booked);
	const fitting = freeBlocks
		.filter((block) => fitsWithin(wanted, block.window))
		.sort((a, b) => length(a.window) - length(b.window))[0];
	const name = `Room ${room.name}`;

	if (fitting) {
		const exact =
			fitting.window.start === wanted.start &&
			fitting.window.end === wanted.end;
		return {
			room: name,
			status: 'free',
			price: priceOf(fitting),
			note: exact ? undefined : `Sold as ${windowLabel(fitting.window)}.`,
		};
	}

	const others = freeBlocks.map((block) => windowLabel(block.window));
	return {
		room: name,
		status: 'taken',
		note: others.length > 0 ? `Free blocks: ${others.join(', ')}.` : undefined,
	};
};

export const parseFactory = async (
	html: string,
	query: StudioQuery,
): Promise<StudioResult> => {
	const rooms = await readFactoryRooms(html);
	if (rooms.length === 0) throw new Error('Factory sent no rooms');
	return { rooms: rooms.map((room) => roomResult(room, query)) };
};

export const factoryRequestBody = (query: StudioQuery): URLSearchParams =>
	new URLSearchParams({
		request: 'bookings-sessions',
		'data[serviceid]': REHEARSALS_SERVICE_ID,
		'data[date]': longDateLabel(query.date),
	});

const check = async (
	query: StudioQuery,
	fetcher: Fetcher,
): Promise<StudioResult> => {
	const response = await fetchOk(fetcher, `${BASE}/ajax.php`, {
		method: 'POST',
		body: factoryRequestBody(query),
	});
	return parseFactory(await response.text(), query);
};

export const factory: Studio = {
	id: 'factory',
	name: 'Factory Studios',
	bookUrl: () => `${BASE}/bookings.php`,
	check,
};
