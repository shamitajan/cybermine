/** Conversation engine. Holds no text and knows nothing about rendering. */
import type { Flags } from './progression.ts';

/** `touch` replaces the text for someone playing on a touch screen, where the keys it names do not exist. */
export interface Line { who: string; text: string; touch?: string }
export interface Choice { label: string; lines: Line[]; sets?: string }
export interface Conversation {
  /** Used only when this returns true. The first match in a script wins. */
  when?: (flags: Flags) => boolean;
  lines: Line[];
  /** Topics the player can ask about, in any order, before leaving. */
  topics?: Choice[];
  /** Flag raised once the opening lines have been read. */
  sets?: string;
}
export type Script = Conversation[];

export interface DialogueState {
  lines: Line[];
  index: number;
  topics: Choice[];
  asked: string[];
  choosing: boolean;
  cursor: number;
  pending: string[];
}
export interface Step { state: DialogueState | null; raised: string[] }

export function begin(script: Script, flags: Flags): DialogueState | null {
  const c = script.find((e) => !e.when || e.when(flags));
  if (!c || !c.lines.length) return null;
  return { lines: c.lines, index: 0, topics: c.topics ?? [], asked: [], choosing: false, cursor: 0, pending: c.sets ? [c.sets] : [] };
}

/** Move past the current line. At the end, offer topics or close. */
export function advance(s: DialogueState): Step {
  if (s.choosing) return choose(s, s.cursor);
  if (s.index + 1 < s.lines.length) return { state: { ...s, index: s.index + 1 }, raised: [] };
  const raised = s.pending;
  if (!s.topics.length) return { state: null, raised };
  const next = s.topics.findIndex((t) => !s.asked.includes(t.label));
  return { state: { ...s, pending: [], choosing: true, cursor: next < 0 ? s.topics.length : next }, raised };
}

/** Pick a topic. The index one past the last topic means goodbye. */
export function choose(s: DialogueState, i: number): Step {
  const t = s.topics[i];
  if (!t) return { state: null, raised: [] };
  return {
    state: { ...s, lines: t.lines, index: 0, choosing: false, asked: s.asked.includes(t.label) ? s.asked : [...s.asked, t.label], pending: t.sets ? [t.sets] : [] },
    raised: [],
  };
}
export function moveCursor(s: DialogueState, by: number): DialogueState {
  const n = s.topics.length + 1;
  return { ...s, cursor: (s.cursor + by + n) % n };
}
