/**
 * Tools that are a live screen, not a one-off result. You open them and they are ready: a timer you start, a clock you
 * tap, a tester you use. They show their screen as soon as they open (with their settings beside it), with no Run step
 * and no result page. Every other tool keeps the set -> run -> result flow.
 *
 * Each id is a tool definition id; the screen for each is chosen by ResultViewRenderer (see its custom viewers).
 */
export const LIVE_TOOL_IDS: ReadonlySet<string> = new Set([
  'countdown-timer-with-alarm-presets',
  'pomodoro-focus-timer',
  'chess-clock-multi-player-turn-timer',
  '2048-offline-puzzle-game',
  'mouse-polling-rate-dpi-analyzer',
  'monitor-refresh-rate-frame-skip-tester',
  'keyboard-key-rollover-ghosting-tester',
  'browser-tab-audio-recorder'
]);

/** True when a tool is a live screen (see LIVE_TOOL_IDS). */
export function isLiveTool(tool: { id: string; slug?: string }): boolean {
  return LIVE_TOOL_IDS.has(tool.slug || tool.id);
}
