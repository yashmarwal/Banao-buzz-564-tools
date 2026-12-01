/**
 * The numbers the cloud features enforce. The database is the one that enforces them; these are the same numbers for
 * the screens (counters, messages). scripts/test-phase23-cloud-app.mjs fails if the two ever differ.
 */
export const CLOUD_LIMITS = {
  // Forms
  forms_total: 3,
  form_questions: 10,
  form_answers: 100,
  form_title_chars: 80,
  form_question_chars: 140,
  form_short_chars: 100,
  form_long_chars: 400,
  form_long_words: 50,
  form_days: 14,
  // Polls
  polls_total: 3,
  poll_votes: 500,
  poll_options_min: 2,
  poll_options_max: 6,
  poll_question_chars: 140,
  poll_option_chars: 60,
  poll_days: 7,
  // Landing page
  landing_name_chars: 60,
  landing_tagline_chars: 100,
  landing_description_chars: 600,
  landing_image_chars: 200000,
  landing_slug_min: 3,
  landing_slug_max: 30,
  // Game rooms
  rooms_hosted: 1,
  room_hours: 24,
  room_max_moves: 2000,
  room_payload_chars: 1000,
  room_name_chars: 30,
  room_min_players: 2,
  room_away_seconds: 120,
  // Saved chains (Studio)
  chains_total: 20,
  chain_name_chars: 60,
  chain_steps_max: 10,
  chain_settings_chars: 4000,
  // Trip planner
  trips_total: 2,
  trip_members: 10,
  trip_days_max: 10,
  trip_items_per_day: 15,
  trip_packing: 40,
  trip_expenses: 30,
  trip_title_chars: 80,
  trip_destination_chars: 60,
  trip_currency_chars: 8,
  trip_name_chars: 30,
  trip_what_chars: 80,
  trip_place_chars: 80,
  trip_note_chars: 200,
  trip_label_chars: 60,
  trip_expense_title_chars: 60,
  trip_days_keep: 60,
  // Clean-up
  purge_chance_percent: 2,
  // Most-used features
  tool_usage_rows: 500,
  tool_uses_per_day: 300
} as const;

export type CloudLimitName = keyof typeof CLOUD_LIMITS;

/** Words in a piece of text, counted the way the database counts them. */
export function wordCount(text: string): number {
  const t = text.trim();
  return t === '' ? 0 : t.split(/\s+/).length;
}
