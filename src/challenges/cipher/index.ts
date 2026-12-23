import type { Line } from '../../core/dialogue.ts';
import type { Challenge, Use } from '../types.ts';
import { MESSAGES, current, read, restore } from './case.ts';
import { layout } from './room.ts';

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));

export const cipher: Challenge = {
  id: 'cipher',
  layout,
  arrival: [{ lines: [
    ...say('note', 'It is cold inside, and the floor hums. Above you a brass wheel taller than a door turns by itself, one click at a time, feeding paper tape onto the stones.'),
    ...say('quill', 'There. You hear it? It began at a quarter to three and it has not repeated itself once.', 'CAVE-IN is using my tower to pass something on. A key, I think. My chest has a new lock, and I did not put it there.'),
    ...say('player', 'So whoever the message is for could open it.'),
    ...say('quill', 'And so could we, if we can read. Search the room. Nothing in a cipher tower is only decoration.', 'My bench has a letter wheel and a lamp machine. Bring what you find to it.'),
  ] }],
  use(object, saved): Use {
    const s = restore(saved), note = (saves: string[], ...texts: string[]): Use => ({ saved: read(s, ...saves), talk: [{ lines: say('note', ...texts) }] });
    switch (object) {
      case 'wheel': return s.solved > 0
        ? note([], 'The wheel is still printing the same line. You know what it says now.')
        : note(['tape'], 'You tear a length of tape from the wheel. Every line on it is the same:', MESSAGES[0], 'Spaces in all the right places. Only the letters are wrong. You take it with you for the bench.');
      case 'bust': return note(['bust'], 'A Roman general, in marble. Most of the leaves in his crown are green. Three are gold.', 'The plate reads: CAESAR WROTE TO HIS FRIENDS WITH EVERY LETTER MOVED ON. HIS FRIENDS MOVED THEM BACK.');
      case 'bookcase': return { saved: read(s, 'book'), panel: 'book' };
      case 'chart': return s.solved < 1
        ? note(['chart'], 'A chart of the winter sky. The Ferry, the Plough, and the Watcher, an owl with its eyes shut. It hangs a little away from the wall.')
        : s.solved > 1 ? note(['chart'], 'The Watcher sleeps on. There is nothing else under the chart.')
        : note(['chart', 'slip'], 'The Watcher, asleep among the stars. You lift the chart. A slip of paper is pinned beneath it:', MESSAGES[1], 'Small letters, capitals, numbers, and no spaces at all. You take it for the bench.');
      case 'clock': return s.solved < 2
        ? note(['clock'], 'A tall clock, stopped at exactly seven. The dust on it is years old. A brass plate reads: THE TOWER KEEPS THE HOUR.')
        : note(['clock', 'card'], 'The clock still says seven. You reach behind it and find a stiff black card:', MESSAGES[2], 'On the back, in red: wrapped twice. outer paper first. the tower keeps the hour.');
      case 'telescope': return note([], 'It is pointed at Vault Crag. A red eye fills the lens. It blinks, as if it had been waiting for you to look.');
      case 'chest': return s.done
        ? note([], 'Quill\u2019s chest, open at last. The lock on it says EMBER LANTERN.')
        : s.solved < 3 ? note([], 'A letter lock, with room for two words. It isn\u2019t one of Quill\u2019s. Trying words at random could take a lifetime.') : { panel: 'chest' };
      default: return s.read.includes('tape') ? { panel: 'bench' } : note([], 'Quill\u2019s bench: a letter wheel, and a machine with rows of little lamps. You have nothing to read with them yet.');
    }
  },
  sprite: (object, saved) => (object === 'chest' ? (restore(saved).done ? 'keychest-open' : 'keychest') : undefined),
  helper(saved) {
    const s = restore(saved);
    if (s.done) return [{ lines: say('quill', 'Ember Lantern. Not a bad phrase. A pity they wrapped it in tissue paper.', 'I have stopped the wheel. Then I started it again. I found I missed the noise.') }];
    const now = s.solved === 3 ? 'You have it! To the chest, before I open it myself.' : current(s) !== null ? 'You have something to read, I see. The bench is yours.' : s.solved > 0 ? 'A message that sends you to look for a message. How tiresome of them. Well? Go and look.' : 'The wheel, the bust, the books. Begin wherever you like, but do begin.';
    return [{
      lines: say('quill', now),
      topics: [
        { label: 'How does the letter wheel work?', lines: say('quill', 'The outer ring is the alphabet as written. The inner ring is the alphabet as meant. Turn the inner one and see what each letter becomes.', 'Try one short word in your head before you pull the lever. Pulling it on a guess costs you.') },
        { label: 'And the lamp machine?', lines: say('quill', 'Each sign lights a short row of lamps, some on, some off. String the rows together, cut them in new places, and you have letters.', 'How long is a row? Where do you cut? Ah. That is what books are for.') },
        { label: 'What if I\u2019m stuck?', lines: say('quill', 'Ask me at the bench. I will point, but I will not solve. And it will cost you a few points. Chief Brandt insists.') },
      ],
    }];
  },
  goal(saved) {
    const s = restore(saved);
    if (s.done) return 'Case closed. Look around, or head out.';
    if (s.solved === 3) return 'Open the chest with the key.';
    if (current(s) !== null) return `Read message ${s.solved + 1} of 3 at the bench.`;
    return ['Find out what the wheel is printing.', 'The first message is a clue. Follow it.', 'The second message is a clue. Follow it.'][s.solved]!;
  },
  lessons: [
    'A Caesar cipher moves every letter by the same amount. It has only 25 possible keys.',
    'Base64 isn\u2019t encryption. It rewrites data in 64 signs, and anyone can turn it back.',
    'Six lamps per sign, eight per letter: the same bits, cut in different places.',
    'Wrapping one weak trick in another only takes a little longer to undo.',
    'Real secrecy rests on a strong, secret key, not on a secret method.',
  ],
  closing: { headline: 'The second key is yours', text: 'CAVE-IN hid its access key behind two old tricks and trusted that nobody would look. The chest springs open. Inside is the key to the Pavilion.' },
};
