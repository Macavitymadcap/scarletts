import {
	type Fetcher,
	fetchOk,
	type RoomResult,
	type Studio,
	type StudioQuery,
	type StudioResult,
} from './types';

/** Brunel Studios, through the Wix Bookings calls its own booking calendar
 * makes: a visitor token from the site, then one time-slots request per room.
 * This is Wix's internal API, so it can change without notice.
 *
 * Wix lists each room-and-length pair as its own service, so Brunel takes only
 * 1 to 5 hour sessions. The IDs below came from the site's services list. */

const SITE = 'https://www.brunelstudios.co.uk';
const BOOKINGS_APP_ID = '13d21c63-b5ec-5912-8397-c3a5ddb27a97';
const ZONE = 'Europe/London';

type Service = { id: string; slug: string };
type Rooms = Record<string, Service>;

export const brunelServices: Record<number, Rooms> = {
	1: {
		'Studio One': {
			id: '773fe04c-7080-4619-86c8-d3fd5fff3da9',
			slug: '1hr-rehearsal-1',
		},
		'Studio Two': {
			id: '46ed9e2d-b098-46d3-bd8d-99a08085792f',
			slug: '1hr-rehearsal-2',
		},
		'Studio Three': {
			id: '47475f73-90d6-4c5a-898a-e0f17ec7ef77',
			slug: '1hr-rehearsal-3',
		},
		'Studio Four': {
			id: 'f49ee2ce-2d8f-4f4e-8c85-fec9853a2f7b',
			slug: '1hr-rehearsal-4',
		},
		'Studio Five': {
			id: '21f1d3a1-4b62-403d-be47-de72de3c66fd',
			slug: '1hr-rehearsal-5',
		},
		'Studio Six': {
			id: '186f5ba7-a5a0-41f4-9e7b-9e7f7d7f8e1a',
			slug: '1hr-rehearsal-6',
		},
		'Studio Seven': {
			id: 'add6d3dd-d4dd-4b3e-a525-79f6f5369b49',
			slug: '1hr-rehearsal-7',
		},
		'The Live Room': {
			id: '57497424-ba41-4935-b8f6-3291643bcdf8',
			slug: '1hr-rehearsal-8',
		},
	},
	2: {
		'Studio One': {
			id: 'aab0c92e-5904-4aa8-8afd-5ca78cd109b0',
			slug: '2hr-rehearsal',
		},
		'Studio Two': {
			id: '433f6452-245f-45e6-988c-84920f982965',
			slug: '2hr-rehearsal-1',
		},
		'Studio Three': {
			id: '6bd140b9-23cc-46eb-859d-3691e82e8dde',
			slug: '2hr-rehearsal-2',
		},
		'Studio Four': {
			id: '1ec38b04-e6bb-4385-9131-fe6a355248fc',
			slug: '2hr-rehearsal-3',
		},
		'Studio Five': {
			id: '53bb746c-1d49-417e-bf9b-d0dbb64c2d83',
			slug: '2hr-rehearsal-4',
		},
		'Studio Six': {
			id: 'a5cc7da4-8ccd-4b32-a5ea-0067ea7bfc8c',
			slug: '2hr-rehearsal-5',
		},
		'Studio Seven': {
			id: 'c727931b-9bec-45bf-be50-3c76fdcb61ca',
			slug: '2hr-rehearsal-6',
		},
		'The Live Room': {
			id: '9a801406-c9c0-4526-8690-249eb418797c',
			slug: '2hr-rehearsal-7',
		},
	},
	3: {
		'Studio One': {
			id: 'f7051889-fd31-4290-90bb-7195053b4e3c',
			slug: '3hr-rehearsal',
		},
		'Studio Two': {
			id: 'b2596bd2-07e9-4807-b7f1-affba6cb2e7e',
			slug: '3hr-rehearsal-1',
		},
		'Studio Three': {
			id: '217d05fd-a459-4461-b3ed-92c6ed6f3d29',
			slug: '3hr-rehearsal-2',
		},
		'Studio Four': {
			id: '0ae001d7-87ee-41df-bf88-7d4315bdec44',
			slug: '3hr-rehearsal-3',
		},
		'Studio Five': {
			id: 'e23054ea-a546-41ab-be45-567c46c2518c',
			slug: '3hr-rehearsal-4',
		},
		'Studio Six': {
			id: 'c2fc789b-fe8b-4c20-893e-de5350e5a9a0',
			slug: '3hr-rehearsal-5',
		},
		'Studio Seven': {
			id: 'd5a103d4-b385-438f-a439-f8f4e0a7df4e',
			slug: '3hr-rehearsal-6',
		},
		'The Live Room': {
			id: '8448dc2f-ed3a-4131-993f-0ed0a8e0f889',
			slug: '3hr-rehearsal-7',
		},
	},
	4: {
		'Studio One': {
			id: '383420cf-78f6-4c15-9d26-ede0167dd073',
			slug: '4hr-rehearsal',
		},
		'Studio Two': {
			id: '2016dedf-ddbc-4373-8774-b8260aecc98e',
			slug: '4hr-rehearsal-1',
		},
		'Studio Three': {
			id: '37637359-da98-4c4a-8d7f-e6ede7965079',
			slug: '4hr-rehearsal-2',
		},
		'Studio Four': {
			id: 'fbbe8467-c28c-4bc0-8dcb-24d08d04de30',
			slug: '4hr-rehearsal-8',
		},
		'Studio Five': {
			id: 'ee48582c-2be4-4898-ad88-b01c053c7907',
			slug: '4hr-rehearsal-4',
		},
		'Studio Six': {
			id: 'f91e104e-5943-4345-8928-2613ae82ef7d',
			slug: '4hr-rehearsal-5',
		},
		'Studio Seven': {
			id: 'ede89368-766a-4673-891f-9e4475f5fa9c',
			slug: '4hr-rehearsal-7',
		},
		'The Live Room': {
			id: '44f33b7c-0df7-4d7b-b388-8fc3d69300b1',
			slug: '4hr-rehearsal-9',
		},
	},
	5: {
		'Studio One': {
			id: '1041ba4e-0993-4f95-ae43-d58cd3cb3dea',
			slug: '5hr-rehearsal',
		},
		'Studio Two': {
			id: 'b99d9c69-682f-40e5-9ab6-a6f63f487c62',
			slug: '5hr-rehearsal-1',
		},
		'Studio Three': {
			id: '1e531968-382d-481f-b643-822320e530da',
			slug: '5hr-rehearsal-2',
		},
		'Studio Four': {
			id: '8108e88f-560f-4918-9551-daed77aa33fc',
			slug: '5hr-rehearsal-3',
		},
		'Studio Five': {
			id: '6b59d9d3-d477-4a11-999c-39a9042e8640',
			slug: '5hr-rehearsal-4',
		},
		'Studio Six': {
			id: '2e0dbabb-f17c-4e66-9538-f227c66b4cfa',
			slug: '5hr-rehearsal-5',
		},
		'Studio Seven': {
			id: 'ce657935-e381-4044-a6bf-282e18c4cd75',
			slug: '5hr-rehearsal-6',
		},
		'The Live Room': {
			id: 'bb214afe-b66c-40b7-8c0a-374f948821d7',
			slug: '5hr-rehearsal-7',
		},
	},
};

export type BrunelTimeSlot = {
	localStartDate: string;
	bookable: boolean;
	remainingCapacity?: number;
};

export type BrunelSlotsResponse = { timeSlots?: BrunelTimeSlot[] };

const calendarUrl = (slug: string): string =>
	`${SITE}/booking-calendar/${slug}?timezone=${encodeURIComponent(ZONE)}`;

/** Whether the room has a bookable slot starting exactly at the query's start. */
export const isBrunelSlotFree = (
	response: BrunelSlotsResponse,
	query: StudioQuery,
): boolean => {
	const wanted = `${query.date}T${query.start}:00`;
	return (response.timeSlots ?? []).some(
		(slot) =>
			slot.localStartDate === wanted &&
			slot.bookable &&
			(slot.remainingCapacity ?? 1) > 0,
	);
};

/** The request body the site's own calendar sends for one room and day. */
export const brunelSlotsRequest = (serviceId: string, date: string) => ({
	serviceId,
	fromLocalDate: `${date}T00:00:00`,
	toLocalDate: `${date}T23:59:59`,
	timeZone: ZONE,
	bookable: true,
	includeNonBookable: false,
});

const visitorToken = async (fetcher: Fetcher): Promise<string> => {
	const response = await fetchOk(fetcher, `${SITE}/_api/v1/access-tokens`);
	const body = (await response.json()) as {
		apps?: Record<string, { instance?: string }>;
	};
	const token = body.apps?.[BOOKINGS_APP_ID]?.instance;
	if (!token) throw new Error('Brunel sent no bookings token');
	return token;
};

const checkRoom = async (
	room: string,
	service: Service,
	query: StudioQuery,
	token: string,
	fetcher: Fetcher,
): Promise<RoomResult> => {
	const response = await fetchOk(
		fetcher,
		`${SITE}/_api/service-availability/v2/time-slots`,
		{
			method: 'POST',
			headers: { Authorization: token, 'Content-Type': 'application/json' },
			body: JSON.stringify(brunelSlotsRequest(service.id, query.date)),
		},
	);
	const free = isBrunelSlotFree(
		(await response.json()) as BrunelSlotsResponse,
		query,
	);
	return {
		room,
		status: free ? 'free' : 'taken',
		bookUrl: calendarUrl(service.slug),
	};
};

const check = async (
	query: StudioQuery,
	fetcher: Fetcher,
): Promise<StudioResult> => {
	const rooms = brunelServices[query.hours];
	if (!rooms) {
		return { rooms: [], note: 'Brunel only takes sessions of 1 to 5 hours.' };
	}
	const token = await visitorToken(fetcher);
	return {
		rooms: await Promise.all(
			Object.entries(rooms).map(([room, service]) =>
				checkRoom(room, service, query, token, fetcher),
			),
		),
	};
};

export const brunel: Studio = {
	id: 'brunel',
	name: 'Brunel Studios',
	bookUrl: () => `${SITE}/book-online`,
	check,
};
