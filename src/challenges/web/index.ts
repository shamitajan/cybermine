import type { Line } from '../../core/dialogue.ts';
import type { Challenge, Use } from '../types.ts';
import { allMended, restore, study } from './case.ts';
import { layout } from './room.ts';

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));

export const web: Challenge = {
  id: 'web',
  layout,
  arrival: [{ lines: [
    ...say('note', 'Inside, the pavilion is all lamplight and silk. A silver web fills the back wall, with a brass spider at its centre. Three of its threads hang loose, and the cut ends glow.'),
    ...say('silka', 'That web is my website. Every thread is a page, and she keeps them mended. Last night somebody cut three, and she can\u2019t see where. Neither can I. It all still looks perfect.'),
    ...say('player', 'Then we stop looking at the pages and look at what was sent to them.'),
    ...say('silka', 'The reel on the left has every request from last night. The booking desk is running a practice copy now, so do your worst to it. When you know how a thread was cut, mend it on the loom.', 'Gently, please. I would like to still have guests afterwards.'),
  ] }],
  use(object, saved): Use {
    const s = restore(saved), note = (what: string | null, ...texts: string[]): Use => ({ ...(what ? { saved: study(s, what) } : {}), talk: [{ lines: say('note', ...texts) }] });
    switch (object) {
      case 'reel': return { panel: 'reel' };
      case 'book': return { saved: study(s, 'book'), panel: 'book' };
      case 'loom': return { panel: 'loom' };
      case 'passes': return { panel: 'passes' };
      case 'spider': return s.done
        ? note(null, 'The web is whole. The spider walks its edge once, slowly, and settles. She looks pleased, as far as brass can.')
        : note('spider', 'The brass spider reads the notice board aloud, one note at a time, in a voice like a music box. \u201cLOST, ONE GLOVE.\u201d \u201cI LESS THAN THREE THE SPIDER.\u201d', 'At the next note she says \u201cLOVELY SHOW!\u201d and stops. She doesn\u2019t read the rest. Her legs twitch, as if she were doing something instead.');
      case 'trunk': return note(null, 'Sequins, a cape, half a horse. Somebody has pinned a label to the magician\u2019s hat: THE TRICK IS TO GET THEM TO DO IT FOR YOU.');
      default: return { panel: 'site' };
    }
  },
  sprite: (object, saved) => (object === 'spider' ? `greatweb-${restore(saved).mended.length}` : undefined),
  helper(saved) {
    const s = restore(saved);
    if (s.done) return [{ lines: say('silka', 'Nell O\u2019Hara booked a seat this morning, apostrophe and all. The desk said thank you. I nearly cried.', 'I have a new password. It\u2019s long, and it has nothing to do with tents.') }];
    const now = allMended(s) ? 'Look at her web! But they\u2019re still signed in, aren\u2019t they? The rack on the wall has everyone\u2019s passes.'
      : s.mended.length ? `${s.mended.length === 1 ? 'One thread' : 'Two threads'} back in place. She\u2019s already walking on ${s.mended.length === 1 ? 'it' : 'them'}.`
      : s.proved.length ? 'So that\u2019s how it was done. Horrible. The loom is ready when you are.'
      : s.traced.length ? 'You\u2019ve found one. Try the same thing on the desk and see it happen. It\u2019s only a copy.' : 'Start with the reel. Most of last night\u2019s guests were lovely. Three requests weren\u2019t.';
    return [{
      lines: say('silka', now),
      topics: [
        { label: 'What am I looking for?', lines: say('silka', 'Places where a guest gives me words and my site takes them as orders. The spider and the desk are both very obedient. It\u2019s the problem with them.') },
        { label: 'How does the loom work?', lines: say('silka', 'Choose a mend, then test it. I send four visitors through: some honest, some not. A good mend stops the bad ones and still lets my guests in.', 'It\u2019s easy to make something safe by shutting it. I can\u2019t run a pavilion that way.') },
        { label: 'What if I\u2019m stuck?', lines: say('silka', 'There\u2019s an \u201cAsk Silka\u201d button at the desk, the reel and the loom. It takes a few points off. The Chief counts everything.') },
      ],
    }];
  },
  goal(saved) {
    const s = restore(saved);
    if (s.done) return 'Case closed. Look around, or head out.';
    if (allMended(s)) return 'Check the pass rack. Who is still inside?';
    if (s.proved.length > s.mended.length) return 'You know how it was cut. Mend it on the loom.';
    if (s.traced.length > s.proved.length) return 'Repeat the trick on the booking desk\u2019s practice site.';
    return `Find what cut the web on the thread reel. ${s.mended.length} of 3 mended.`;
  },
  lessons: [
    'SQL injection: text from a guest becomes part of a database\u2019s question. Send the question and the text separately.',
    'Cross-site scripting: a page runs what a visitor wrote. Escape text at the moment you show it.',
    'Lists of bad words always have gaps, and they shut out honest people. Fix how the text is read.',
    'A check on the visitor\u2019s side can be skipped. The one that counts is on yours.',
    'A strong login slows guessing, gives nothing away, and asks for a second proof.',
    'Mending the hole doesn\u2019t remove whoever came through it. End their sessions too.',
  ],
  closing: { headline: 'The third key is yours', text: 'CAVE-IN\u2019s passes go dark. The last thing they did with Silka\u2019s name was to reserve a private line at Relay Point. The spider climbs down with something bright in her legs: the key to the Relay.' },
};
