/** Shared shapes for checking rehearsal studio availability. */

export type StudioId = 'room4' | 'pirate' | 'factory' | 'brunel';

/** A rehearsal the band wants: a London date and start time, and its length. */
export type StudioQuery = {
	/** YYYY-MM-DD, London time. */
	date: string;
	/** HH:MM, London time. */
	start: string;
	/** Whole hours. */
	hours: number;
};

export type RoomStatus = 'free' | 'taken';

export type RoomResult = {
	room: string;
	status: RoomStatus;
	/** Display price, such as "£36.00" or "from £21.99". */
	price?: string;
	note?: string;
	/** A booking link for this room, when the studio has one per room. */
	bookUrl?: string;
};

export type StudioResult = {
	rooms: RoomResult[];
	/** Something that applies to every room, such as a closure or a rule. */
	note?: string;
};

/** The subset of fetch the checkers use, so tests can supply canned responses. */
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export type Studio = {
	id: StudioId;
	name: string;
	/** The studio's own booking page, opened at the query where it allows. */
	bookUrl: (query: StudioQuery) => string;
	check: (query: StudioQuery, fetcher: Fetcher) => Promise<StudioResult>;
};

export const BROWSER_USER_AGENT =
	'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/** Fetches and fails on any non-2xx response, so the studio shows as unchecked. */
export const fetchOk = async (
	fetcher: Fetcher,
	url: string,
	init: RequestInit = {},
): Promise<Response> => {
	const response = await fetcher(url, {
		...init,
		headers: { 'User-Agent': BROWSER_USER_AGENT, ...init.headers },
	});
	if (!response.ok) {
		throw new Error(`${new URL(url).hostname} answered ${response.status}`);
	}
	return response;
};
