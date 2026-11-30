import { CLOUD_LIMITS } from './limits';

/** What the database says when it refuses something. Each is a short code it raises on purpose. */
export type CloudErrorCode =
  | 'not_signed_in' | 'not_found' | 'forbidden' | 'limit_reached' | 'closed' | 'already_done'
  | 'invalid' | 'full' | 'own_form' | 'slug_taken' | 'slug_reserved' | 'started' | 'not_ready' | 'not_started' | 'not_over' | 'away' | 'bad_seq' | 'in_use' | 'network' | 'unavailable' | 'unknown';

export class CloudError extends Error {
  code: CloudErrorCode;
  detail?: string;
  constructor(code: CloudErrorCode | string, detail?: string) {
    super(code);
    this.name = 'CloudError';
    this.code = code as CloudErrorCode;
    this.detail = detail;
  }
}

const KNOWN = new Set<string>(['not_signed_in', 'not_found', 'forbidden', 'limit_reached', 'closed', 'already_done', 'invalid', 'full', 'own_form', 'slug_taken', 'slug_reserved', 'started', 'not_ready', 'not_started', 'not_over', 'away', 'bad_seq', 'in_use']);

/** Whatever Supabase's client gives back becomes a CloudError with a code we understand. */
export function toCloudError(err: unknown): CloudError {
  if (err instanceof CloudError) return err;
  const message = typeof err === 'string' ? err : (err as { message?: string } | null)?.message ?? '';
  const detail = (err as { details?: string | null } | null)?.details ?? undefined;
  if (KNOWN.has(message)) return new CloudError(message, detail || undefined);
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(message)) return new CloudError('network');
  if (/permission denied for function/i.test(message)) return new CloudError('not_signed_in');
  return new CloudError('unknown');
}

const L = CLOUD_LIMITS;

const WHAT: Record<string, string> = {
  title: `The title must be 1 to ${L.form_title_chars} characters.`,
  questions: `A form needs 1 to ${L.form_questions} questions.`,
  question: `Each question must be filled in, up to ${L.form_question_chars} characters, and be a short or a paragraph answer.`,
  answers: 'Please answer every question.',
  poll_question: `Write the poll question, up to ${L.poll_question_chars} characters.`,
  poll_options: `A poll needs ${L.poll_options_min} to ${L.poll_options_max} options.`,
  poll_option: `Each option must be filled in, different from the others, and up to ${L.poll_option_chars} characters.`,
  game: 'Choose one of the games.',
  players: 'That is not a number of players this game can have.',
  kind: 'That kind of move is not allowed.',
  payload: 'That move could not be sent.',
  slug: `The address must be ${L.landing_slug_min} to ${L.landing_slug_max} letters, numbers or dashes, and cannot start or end with a dash.`,
  name: `Give your page a name of up to ${L.landing_name_chars} characters.`,
  tagline: `The tagline can be up to ${L.landing_tagline_chars} characters.`,
  description: `The description can be up to ${L.landing_description_chars} characters.`,
  email: 'That email address does not look right.',
  whatsapp: 'Type the WhatsApp number with its country code first, for example 919876543210.',
  contact: 'Add an email address or a WhatsApp number so people can reach you.',
  image: 'That picture could not be used. Choose a normal photo or graphic (PNG, JPEG or WebP).',
  page: 'Something in the page details is not allowed. Check each field and try again.',
  trip_title: `Give the trip a title of up to ${L.trip_title_chars} characters.`,
  days: `A trip is 1 to ${L.trip_days_max} days. You cannot shorten it below a day that already has plans.`,
  date: 'That date does not look right. Use the date picker, or leave it empty.',
  destination: `The destination can be up to ${L.trip_destination_chars} characters.`,
  currency: `The currency can be up to ${L.trip_currency_chars} characters, for example ₹ or USD.`,
  day: 'Choose one of the days of the trip.',
  time: 'Use a time like 09:30, or leave it empty.',
  what: `Say what you are doing, up to ${L.trip_what_chars} characters.`,
  place: `The place can be up to ${L.trip_place_chars} characters.`,
  note: `The note can be up to ${L.trip_note_chars} characters.`,
  label: `Write what to pack, up to ${L.trip_label_chars} characters.`,
  amount: 'Type the amount as a whole number bigger than zero (no decimals).',
  paid_by: 'Choose who paid.',
  stars: 'Choose from 1 to 5 stars.',
  confirm: 'Type the words exactly as shown to confirm.',
  trip_name: `Type your name for this trip, up to ${L.trip_name_chars} characters.`,
  expense_title: `Say what the money was for, up to ${L.trip_expense_title_chars} characters.`,
  answer: `Please answer every question. A short answer is up to ${L.form_short_chars} characters; a paragraph is up to ${L.form_long_words} words (${L.form_long_chars} characters).`
};

/** A title and a sentence a person can act on. Never a code. */
export function describeCloudError(e: CloudError): { title: string; message: string } {
  switch (e.code) {
    case 'not_signed_in':
      return { title: 'Please sign in', message: 'Sign in to use this. It is free, and it keeps one person to one vote or answer.' };
    case 'not_found':
      return { title: 'Not found', message: 'We cannot find that. It may have been deleted, or it expired and was removed automatically.' };
    case 'forbidden':
      return { title: 'Not yours', message: 'That belongs to someone else, so you cannot change it.' };
    case 'limit_reached':
      if (e.detail === 'forms') return { title: 'You have enough forms', message: `You can keep ${L.forms_total} forms at a time. Delete one to make another.` };
      if (e.detail === 'polls') return { title: 'You have enough polls', message: `You can keep ${L.polls_total} polls at a time. Delete one to make another.` };
      if (e.detail === 'trips') return { title: 'You have enough trips', message: `You can keep ${L.trips_total} trips at a time. Delete one to plan another.` };
      if (e.detail === 'items') return { title: 'That day is full', message: `A day can hold ${L.trip_items_per_day} plans. Move one to another day or delete one.` };
      if (e.detail === 'packing') return { title: 'The packing list is full', message: `The list can hold ${L.trip_packing} things. Delete one you no longer need.` };
      if (e.detail === 'expenses') return { title: 'Too many expenses', message: `A trip can hold ${L.trip_expenses} expenses. Delete an old one to add another.` };
      if (e.detail === 'rooms') return { title: 'You are already hosting a game', message: 'You can host one game at a time. Finish it, or delete it from the games page, then start another.' };
      return { title: 'Limit reached', message: 'You have reached the limit for this. Delete something you no longer need and try again.' };
    case 'closed':
      return { title: 'Closed', message: 'The person who made this has closed it, so it is not taking any more answers.' };
    case 'already_done':
      return { title: 'Already done', message: 'You have already answered this. Each person can answer once.' };
    case 'full':
      return { title: 'It is full', message: `This has reached its limit (${L.form_answers} answers for a form, ${L.poll_votes} votes for a poll, ${L.trip_members} people on a trip) and is not taking any more.` };
    case 'in_use':
      return { title: 'You are part of an expense', message: 'You paid for, or share, an expense on this trip, so you cannot leave yet. Ask someone to delete those expenses first.' };
    case 'own_form':
      return { title: 'This is your own form', message: 'You made this form, so you cannot answer it. Share the link with the people you want answers from.' };
    case 'started':
      return { title: 'The game has started', message: 'This game is already under way, so nobody else can join. Ask the host to start a new one.' };
    case 'not_ready':
      return { title: 'Waiting for players', message: 'A game needs at least two players. Share the link and wait for someone to join.' };
    case 'not_started':
      return { title: 'Not started yet', message: 'The host has not started the game yet.' };
    case 'away':
      return { title: 'Not enough people here', message: 'Play again needs at least two people still in the room. Ask someone to come back, or start a new room.' };
    case 'not_over':
      return { title: 'The game is still going', message: 'Finish this game (or resign) before you start another one.' };
    case 'bad_seq':
      return { title: 'The game moved on', message: 'Someone else moved at the same moment. Look at the board and try again.' };
    case 'slug_taken':
      return { title: 'That address is taken', message: 'Someone else already has that address. Please choose another one.' };
    case 'slug_reserved':
      return { title: 'That address is not available', message: 'That address is used by the site itself. Please choose another one.' };
    case 'invalid':
      return { title: 'Check what you entered', message: (e.detail && WHAT[e.detail]) || 'Something you entered is not allowed. Check each field and try again.' };
    case 'network':
      return { title: 'No connection', message: 'We could not reach the server. Check your internet and try again. Nothing was lost.' };
    case 'unavailable':
      return { title: 'Not switched on here', message: 'This feature needs the online service, which is not connected in this copy of the app.' };
    default:
      return { title: 'Something went wrong', message: 'That did not work. Please try again in a moment.' };
  }
}
