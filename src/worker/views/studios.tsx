import { dayLabel } from '../dates';
import type { Member } from '../db';
import { MAX_HOURS, type StudioCheck } from '../studios';
import type { RoomResult, Studio, StudioQuery } from '../studios/types';
import { CrewLayout, ErrorList } from './layout';

export type StudioFormValues = { date: string; start: string; hours: string };

export type StudiosPageProps = {
	member: Member;
	values: StudioFormValues;
	errors?: string[];
	/** Present once a valid search is made: one panel per studio loads it. */
	search?: { query: StudioQuery; studios: Studio[] };
};

const searchParams = (query: StudioQuery): string =>
	new URLSearchParams({
		date: query.date,
		start: query.start,
		hours: String(query.hours),
	}).toString();

const StudioPanel = ({
	studio,
	query,
}: {
	studio: Studio;
	query: StudioQuery;
}) => (
	<section
		class="crew-studio"
		aria-labelledby={`studio-${studio.id}`}
		aria-busy="true"
		hx-get={`/crew/studios/results/${studio.id}?${searchParams(query)}`}
		hx-trigger="load"
		hx-swap="outerHTML"
	>
		<h3 class="crew-studio__name" id={`studio-${studio.id}`}>
			{studio.name}
		</h3>
		<p class="crew-studio__note">Checking...</p>
	</section>
);

const RoomRow = ({
	room,
	fallbackUrl,
}: {
	room: RoomResult;
	fallbackUrl: string;
}) => (
	<li class={`crew-room crew-room--${room.status}`}>
		<span class="crew-room__name">{room.room}</span>
		<span class="crew-room__status">
			{room.status === 'free' ? 'Free' : 'Not free'}
		</span>
		{room.price && <span class="crew-room__price">{room.price}</span>}
		{room.status === 'free' && (
			<a
				class="crew-room__book"
				href={room.bookUrl ?? fallbackUrl}
				hx-boost="false"
			>
				Book
			</a>
		)}
		{room.note && <span class="crew-room__note">{room.note}</span>}
	</li>
);

export type StudioResultsProps = {
	studio: Studio;
	query: StudioQuery;
	check: StudioCheck;
};

/** One studio's results, swapped in place of its "Checking..." panel. */
export const StudioResults = ({ studio, query, check }: StudioResultsProps) => {
	const bookUrl = studio.bookUrl(query);
	const freeCount = check.ok
		? check.result.rooms.filter((room) => room.status === 'free').length
		: 0;

	return (
		<section class="crew-studio" aria-labelledby={`studio-${studio.id}`}>
			<h3 class="crew-studio__name" id={`studio-${studio.id}`}>
				{studio.name}
			</h3>
			{check.ok ? (
				<>
					<p class="crew-studio__summary">
						{freeCount === 0
							? 'Nothing free.'
							: `${freeCount} of ${check.result.rooms.length} rooms free.`}{' '}
						<a href={bookUrl} hx-boost="false">
							Open their booking page
						</a>
					</p>
					{check.result.note && (
						<p class="crew-studio__note">{check.result.note}</p>
					)}
					{check.result.rooms.length > 0 && (
						<ul class="crew-rooms">
							{check.result.rooms.map((room) => (
								<RoomRow room={room} fallbackUrl={bookUrl} />
							))}
						</ul>
					)}
				</>
			) : (
				<p class="crew-studio__error" role="alert">
					Couldn't check {studio.name} ({check.error}).{' '}
					<a href={bookUrl} hx-boost="false">
						Check their booking page
					</a>
				</p>
			)}
		</section>
	);
};

export const StudiosPage = ({
	member,
	values,
	errors = [],
	search,
}: StudiosPageProps) => (
	<CrewLayout title="Studios" member={member} current="studios">
		<section class="crew-form" aria-labelledby="studios-title">
			<h1 class="crew-form__title" id="studios-title">
				Find a studio
			</h1>
			<p class="prose">
				Checks Room 4, Pirate, Factory and Brunel for a free rehearsal room. To
				book, open the studio's own page.
			</p>
			<ErrorList errors={errors} />
			<form method="get" action="/crew/studios" class="crew-studios__form">
				<p class="crew-field">
					<label for="date">Date</label>
					<input
						id="date"
						name="date"
						type="date"
						value={values.date}
						required
					/>
				</p>
				<p class="crew-field">
					<label for="start">Start time</label>
					<input
						id="start"
						name="start"
						type="time"
						step="1800"
						value={values.start}
						required
					/>
				</p>
				<p class="crew-field">
					<label for="hours">Hours</label>
					<input
						id="hours"
						name="hours"
						type="number"
						min="1"
						max={String(MAX_HOURS)}
						value={values.hours}
						required
					/>
				</p>
				<p class="crew-form__actions">
					<button class="sc-btn sc-btn--primary" type="submit">
						Check studios
					</button>
				</p>
			</form>
		</section>
		{search && (
			<section class="crew-studios" aria-labelledby="results-title">
				<h2 class="crew-form__title" id="results-title">
					{dayLabel(search.query.date)} from {search.query.start} for{' '}
					{search.query.hours} {search.query.hours === 1 ? 'hour' : 'hours'}
				</h2>
				{search.studios.map((studio) => (
					<StudioPanel studio={studio} query={search.query} />
				))}
			</section>
		)}
	</CrewLayout>
);
