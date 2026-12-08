import { isIsoDate, isTime } from '../dates';
import { brunel } from './brunel';
import { factory } from './factory';
import { pirate } from './pirate';
import { room4 } from './room4';
import type {
	Fetcher,
	Studio,
	StudioId,
	StudioQuery,
	StudioResult,
} from './types';

export const studios: Record<StudioId, Studio> = {
	room4,
	pirate,
	factory,
	brunel,
};

export const studioOrder: readonly StudioId[] = [
	'room4',
	'pirate',
	'factory',
	'brunel',
];

export const isStudioId = (value: string): value is StudioId =>
	studioOrder.includes(value as StudioId);

export const DEFAULT_HOURS = 3;
export const MAX_HOURS = 8;
const TIMEOUT_MS = 8000;

export type QueryValues = { date?: string; start?: string; hours?: string };

export type QueryParse =
	| { ok: true; value: StudioQuery }
	| { ok: false; errors: string[] };

/** Reads a search from the query string, or gives the reasons it can't. */
export const parseStudioQuery = (
	values: QueryValues,
	today: string,
): QueryParse => {
	const errors: string[] = [];
	const date = values.date?.trim() ?? '';
	const start = values.start?.trim() ?? '';
	const hoursText = values.hours?.trim() || String(DEFAULT_HOURS);
	const hours = Number(hoursText);

	if (!isIsoDate(date)) errors.push('Pick a date.');
	else if (date < today) errors.push('Pick today or a later date.');
	if (!isTime(start)) errors.push('Pick a start time.');
	if (!/^\d+$/.test(hoursText) || hours < 1 || hours > MAX_HOURS) {
		errors.push(`Pick a length of 1 to ${MAX_HOURS} hours.`);
	}

	return errors.length > 0
		? { ok: false, errors }
		: { ok: true, value: { date, start, hours } };
};

export type StudioCheck =
	| { ok: true; result: StudioResult }
	| { ok: false; error: string };

/** Checks one studio, turning any failure or a slow answer into an error. */
export const checkStudio = async (
	studio: Studio,
	query: StudioQuery,
	fetcher: Fetcher,
	timeoutMs = TIMEOUT_MS,
): Promise<StudioCheck> => {
	const signal = AbortSignal.timeout(timeoutMs);
	const withTimeout: Fetcher = (url, init) => fetcher(url, { ...init, signal });
	try {
		return { ok: true, result: await studio.check(query, withTimeout) };
	} catch (error) {
		return {
			ok: false,
			error: error instanceof Error ? error.message : String(error),
		};
	}
};
