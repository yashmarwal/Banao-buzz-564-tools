/**
 * Chains: your own vertical list of tools, run in order. Each step's result is poured into the next step's input
 * (the same way "Send to…" does it), so a PDF can go into a tool that takes a file, and text into one that takes text.
 * Pure: the tool lookup and the engine run are passed in, so the logic can be tested without a browser.
 */
import { resultToTrayItems, prefillFor, targetField, type FieldLike, type ToolLike, type TrayItem } from './tray';

export const CHAIN_NAME_MAX = 60;
export const CHAIN_MAX_STEPS = 10;
/** Settings are small: a step's values are a few short answers, not a document. */
export const CHAIN_SETTINGS_MAX_CHARS = 4000;

export interface ChainStep {
  id: string;
  slug: string;
  /** What the person set for this step's own fields (never the file or text that arrives from the step before). */
  settings: Record<string, unknown>;
}

export interface Chain {
  id: string | null;
  name: string;
  steps: ChainStep[];
}

export type StepResult =
  | { step: number; slug: string; title: string; ok: true; output: any }
  | { step: number; slug: string; title: string; ok: false; message: string };

export interface ChainDeps {
  /** The tool behind a slug (its title and input fields), or null when it is not available. */
  toolFor(slug: string): ToolLike | null;
  /** The starting values a tool's fields have when nothing is set. */
  defaultsFor(slug: string): Record<string, unknown>;
  /** Runs one tool with its final inputs. */
  run(slug: string, inputs: Record<string, any>): Promise<{ success: true; output: any } | { success: false; message: string }>;
  newId(): string;
  now(): number;
}

const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;

/** Why a chain's name cannot be saved, or null when it can. */
export function checkChainName(name: string): string | null {
  const v = name.trim();
  if (v === '') return 'Give the chain a name.';
  if (v.length > CHAIN_NAME_MAX) return `The name can be at most ${CHAIN_NAME_MAX} characters.`;
  return null;
}

/** Why a chain's steps cannot be saved, or null when they can. */
export function checkChainSteps(steps: ChainStep[]): string | null {
  if (steps.length < 1) return 'Add at least one step.';
  if (steps.length > CHAIN_MAX_STEPS) return `A chain can have at most ${CHAIN_MAX_STEPS} steps.`;
  for (const step of steps) {
    if (!SLUG.test(step.slug)) return 'One of the steps has no tool chosen.';
    if (JSON.stringify(step.settings ?? {}).length > CHAIN_SETTINGS_MAX_CHARS) return 'A step has too much in its settings.';
  }
  return null;
}

/**
 * Runs the steps in order and stops at the first one that fails. The results so far are returned, the failing step
 * says why, and nothing after it runs.
 */
export async function runChain(steps: ChainStep[], deps: ChainDeps): Promise<StepResult[]> {
  const results: StepResult[] = [];
  let previous: { output: any; title: string; slug: string } | null = null;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const tool = deps.toolFor(step.slug);
    const number = i + 1;
    if (!tool) {
      results.push({ step: number, slug: step.slug, title: step.slug, ok: false, message: 'This tool is no longer available.' });
      break;
    }

    // Start from the tool's own defaults, then the person's settings for the fields that are not files.
    const settings = Object.fromEntries(
      Object.entries(step.settings ?? {}).filter(([key]) => tool.inputs.some((f) => f.id === key && f.type !== 'file'))
    );
    let inputs: Record<string, any> = { ...deps.defaultsFor(step.slug), ...settings };

    if (previous) {
      const items: TrayItem[] = resultToTrayItems(previous.output, {
        toolTitle: previous.title,
        source: previous.slug,
        now: deps.now(),
        newId: deps.newId
      });
      let placed: Record<string, any> | null = null;
      for (const item of items) {
        const field: FieldLike | null = targetField(item, tool.inputs);
        if (field) {
          placed = prefillFor(item, field);
          break;
        }
      }
      if (!placed) {
        const made = items.length ? (items.some((it) => it.kind === 'file') ? 'a file' : 'text') : 'nothing usable';
        results.push({
          step: number,
          slug: step.slug,
          title: tool.title,
          ok: false,
          message: `The result of ${previous.title} is ${made}, and ${tool.title} cannot take that. Put a step that takes it before this one, or change this step.`
        });
        break;
      }
      inputs = { ...inputs, ...placed };
    } else if (tool.inputs.some((f) => f.type === 'file' && (f as FieldLike & { required?: boolean }).required)) {
      results.push({
        step: number,
        slug: step.slug,
        title: tool.title,
        ok: false,
        message: `${tool.title} works on a file you upload. Start the chain with a tool that works from text or numbers.`
      });
      break;
    }

    const ran = await deps.run(step.slug, inputs);
    if (!ran.success) {
      results.push({ step: number, slug: step.slug, title: tool.title, ok: false, message: ran.message });
      break;
    }
    results.push({ step: number, slug: step.slug, title: tool.title, ok: true, output: ran.output });
    previous = { output: ran.output, title: tool.title, slug: step.slug };
  }
  return results;
}
