import { useGame } from './hooks.ts';

const KEYS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Walk (or arrow keys)'],
  [['Shift'], 'Run'],
  [['E'], 'Talk, look, enter'],
  [['M'], 'Field map'],
  [['C'], 'Case file'],
  [['Esc'], 'Pause'],
];
const TOUCH: [string, string][] = [
  ['Slide', 'Walk, from anywhere on the screen'],
  ['Slide far', 'Run'],
  ['Tap', 'Talk, look, enter, read on'],
];
export function Controls() {
  const touch = useGame((s) => s.touch);
  if (touch) return <dl className="controls">{TOUCH.map(([how, what]) => <div key={how}><dt><kbd>{how}</kbd></dt><dd>{what}</dd></div>)}</dl>;
  return <dl className="controls">{KEYS.map(([keys, what]) => <div key={what}><dt>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dt><dd>{what}</dd></div>)}</dl>;
}
