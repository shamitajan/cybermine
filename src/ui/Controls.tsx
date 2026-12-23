const KEYS: [string[], string][] = [
  [['W', 'A', 'S', 'D'], 'Walk (or arrow keys)'],
  [['Shift'], 'Run'],
  [['E'], 'Talk, look, enter'],
  [['M'], 'Field map'],
  [['C'], 'Case file'],
  [['Esc'], 'Pause'],
];
export function Controls() {
  return <dl className="controls">{KEYS.map(([keys, what]) => <div key={what}><dt>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dt><dd>{what}</dd></div>)}</dl>;
}
