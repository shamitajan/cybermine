import type { Line } from '../../core/dialogue.ts';
import type { Challenge, Use } from '../types.ts';
import { matched, restore, set, study, told } from './case.ts';
import { layout } from './room.ts';

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));

export const evidence: Challenge = {
  id: 'evidence',
  layout,
  arrival: [{ lines: [
    ...say('note', 'A hundred clocks tick on the back wall, and no two of them agree. Amber leaves drift in through the roof and settle on the paper. In the middle hangs the tower clock\u2019s own face, stopped at 02:47.'),
    ...say('wren', 'Mind the leaf by your left foot. Thank you. It fell at 02:46, and I haven\u2019t finished with it.', 'You brought the urn. Still warm, still switched on. Patch learned something, then. Its memory is all here.'),
    ...say('player', 'Every record says something different. Which one do we believe?'),
    ...say('wren', 'None of them. Then all of them. Put the clocks right at the bench, see what each program did at the cabinet, and only then tell me a story at the board.', 'I don\u2019t want the culprit. I want the order. The culprit falls out of it.'),
  ] }],
  use(object, saved): Use {
    const s = restore(saved);
    switch (object) {
      case 'bench': case 'cabinet': case 'board': return { panel: object };
      case 'notebook': case 'page': return { saved: study(s, object), panel: object };
      case 'urn': return { talk: [{ lines: [...say('note', 'Unplugged from the network, but not from the wall. Its little screen blinks a count of the minutes since it last woke.'), ...say('wren', 'If anyone had switched it off, we\u2019d have a very nice urn and no evidence. What a machine is thinking goes when the power does. So you copy that first, and the paper afterwards.')] }] };
      case 'cart': return { talk: [{ lines: [...say('note', 'A small brass cart that follows a line on the floor. It carries reading matter to LODE every night. There is red wax on one wheel, from the Vault.'), ...say('wren', 'It only goes where it\u2019s sent. I don\u2019t blame the cart.')] }] };
      default: return { talk: [{ lines: [...say('note', 'Row upon row of sealed boxes. Each has a tag: who picked it up, when, and who they handed it to.'), ...say('wren', 'That\u2019s the chain of custody. If I can\u2019t say where a thing has been, I can\u2019t say it hasn\u2019t been changed. We work on copies, too. The originals stay in here with me.')] }] };
    }
  },
  sprite: (object, saved) => (object === 'board' && told(restore(saved)) ? 'storyboard-told' : undefined),
  helper(saved) {
    const s = restore(saved);
    if (s.done) return [{ lines: say('wren', 'A bell, a letter, a gate, an urn. Four small things in the right order.', 'You may move the leaf now, if you like.') }];
    const now = told(s) ? 'It reads straight through. Good. Now, which card is the way in? Not the loudest. Not even the earliest. The one the rest couldn\u2019t have done without.'
      : set(s) && matched(s) ? 'You have the times and you have the hands. Go to the board and tell me what happened.'
      : s.clocks.includes('urn') ? (matched(s) ? 'You know what the urn did. But there\u2019s still a clock lying to us on the bench.' : 'The urn\u2019s clock is set. The cabinet will make sense to you now.')
      : 'The bench first. A record with a bad clock isn\u2019t useless. It\u2019s only waiting to be corrected.';
    return [{
      lines: say('wren', now),
      topics: [
        { label: 'How do I set a clock?', lines: say('wren', 'Find one moment that two records both noticed. They won\u2019t use the same words for it.', 'The tower clock is all brass and has no wires. Nobody could reach it from outside, so I measure everything against that.') },
        { label: 'What\u2019s in the cabinet?', lines: say('wren', 'Every program that was awake in the urn. Each jar says when it started, who started it and what it\u2019s holding.', 'Programs have parents. An innocent name with the wrong parent is worth a second look.') },
        { label: 'What if I\u2019m stuck?', lines: say('wren', 'Press \u201cAsk Wren\u201d on any of the instruments. It costs a few points. I write down who asks, and when.') },
      ],
    }];
  },
  goal(saved) {
    const s = restore(saved);
    if (s.done) return 'Case closed. Look around, or head out.';
    if (told(s)) return 'Find the card where CAVE-IN first got in.';
    if (!set(s)) return s.clocks.length ? `Set the clocks at the bench. ${s.clocks.length} of 3 done.` : 'Put the three clocks right at the bench.';
    return matched(s) ? 'Put the night in order on the story board.' : 'Find which program did what, at the memory cabinet.';
  },
  lessons: [
    'Clocks lie, by accident or on purpose. Set them against a moment that several records share.',
    'Three records that never met, telling the same story, are worth more than one that sounds sure.',
    'A file\u2019s own date is only a label. Check it against a record the attacker didn\u2019t write.',
    'Memory is lost when the power goes, so collect it first.',
    'A program\u2019s name proves nothing. Look at who started it and what it holds.',
    'The first event is not always the way in. Look for the first step the others depend on.',
    'Keep a chain of custody and work on copies, so that nobody can say you changed the evidence.',
  ],
  closing: { headline: 'The fifth key is yours', text: 'It began with a letter and it ended with a page. The urn, the pavilion, the archive: they were only ever the road. At 03:15 the cart reached the Vault, and LODE read what was on it. Wren unlocks a drawer marked LAST and hands you the key.' },
};
