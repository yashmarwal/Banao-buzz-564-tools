/**
 * Phase 47: live tools (a timer, a clock, a tester) work in place, with no Run step; and a phone's Recents card shows a
 * preview of what the app did (its answer, the settings, the text or picture it made).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { getToolDefinition, runToolEngine } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));
const { LIVE_TOOL_IDS, isLiveTool } = jiti(path.resolve(rootDir, 'apps/web/lib/studio/liveTools.ts'));
const { recentPreview, attentionPreview, recentStatus } = jiti(path.resolve(rootDir, 'apps/web/lib/studio/phoneNav.ts'));

// the screens ResultViewRenderer shows for a live tool: a custom viewer, or (for the hardware testers) a title it matches
const VIEWER_NAMES = ['countdown-timer', 'pomodoro-timer', 'chess-clock', '2048', 'spin-wheel', 'mouse-polling', 'refresh-rate', 'keyboard-rollover', 'audio-recorder'];
const TITLE_MATCHES = ['2048', 'Mouse Polling', 'Refresh Rate', 'Rollover', 'Audio Recorder'];

describe('Phase 47 — live tools are a screen, not a result', () => {
  it('lists exactly the nine tools whose screen is the tool', () => {
    assert.equal(LIVE_TOOL_IDS.size, 9);
    for (const id of LIVE_TOOL_IDS) assert.ok(getToolDefinition(id), `${id} is a registered tool`);
  });

  it('a tool is live by its id or its slug, and an ordinary tool is not', () => {
    assert.equal(isLiveTool({ id: 'pomodoro-focus-timer', slug: 'pomodoro-focus-timer' }), true);
    assert.equal(isLiveTool({ id: 'x', slug: 'pomodoro-focus-timer' }), true);
    assert.equal(isLiveTool({ id: 'percentage-calculator', slug: 'percentage-calculator' }), false);
  });

  for (const id of LIVE_TOOL_IDS) {
    it(`${id} shows its screen from its settings alone, with no run-only result`, async () => {
      const def = getToolDefinition(id);
      const inputs = Object.fromEntries(def.inputs.filter((f) => f.defaultValue !== undefined).map((f) => [f.id, f.defaultValue]));
      const res = await runToolEngine(id, inputs);
      assert.equal(res.success, true, `${id} runs on its defaults`);
      const view = res.resultView;
      const hasScreen = VIEWER_NAMES.includes(view.customViewer) || TITLE_MATCHES.some((t) => def.title.includes(t));
      assert.ok(hasScreen, `${id} has a screen (customViewer ${view.customViewer ?? 'none'})`);
    });
  }
});

describe('Phase 47 — the Recents preview of an app', () => {
  it('shows the headline, the first settings, and the start of the text', () => {
    const p = recentPreview({
      headline: '15% of 200 is 30',
      details: [{ label: 'Percent', value: '15%' }, { label: 'Of', value: '200' }, { label: 'Third', value: 'ignored' }],
      textResult: 'Answer: 30'
    });
    assert.equal(p.headline, '15% of 200 is 30');
    assert.deepEqual(p.details, ['Percent: 15%', 'Of: 200']);
    assert.equal(p.text, 'Answer: 30');
    assert.equal(p.image, null);
  });

  it('cuts long text and long lines to fit the card, and says so with an ellipsis', () => {
    const p = recentPreview({ headline: 'h', textResult: 'word '.repeat(80), details: [{ label: 'L', value: 'v'.repeat(200) }] });
    assert.ok(p.text.length <= 140 && p.text.endsWith('…'));
    assert.ok(p.details[0].length <= 60 && p.details[0].endsWith('…'));
  });

  it('shows a picture the tool made, but only a real image address', () => {
    assert.equal(recentPreview({ headline: 'QR', preview: { type: 'image', dataUrl: 'data:image/png;base64,AAAA' } }).image, 'data:image/png;base64,AAAA');
    assert.equal(recentPreview({ headline: 'x', preview: { type: 'image', dataUrl: 'javascript:alert(1)' } }).image, null);
    assert.equal(recentPreview({ headline: 'x', preview: { type: 'pdf', dataUrl: 'data:application/pdf;base64,AAAA' } }).image, null);
  });

  it('uses a plain line when there is no headline, and nothing when there is no result', () => {
    assert.equal(recentPreview({}).headline, 'Result ready');
    assert.equal(recentPreview(null), null);
    assert.equal(recentPreview('plain'), null);
    assert.equal(attentionPreview().headline, 'Needs attention');
  });

  it('the older one-line status is unchanged', () => {
    assert.equal(recentStatus({ headline: '15% of 200 is 30' }), '15% of 200 is 30');
  });
});
