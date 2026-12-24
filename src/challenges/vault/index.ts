import type { Line } from '../../core/dialogue.ts';
import type { Challenge, Use } from '../types.ts';
import { restore, sortedAll, study } from './case.ts';
import { EXCHANGES, STRIPS } from './lode.ts';
import { layout } from './room.ts';

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));

export const vault: Challenge = {
  id: 'vault',
  layout,
  arrival: [{ lines: [
    ...say('note', 'The great door rolls aside, just far enough for you, and shuts behind you. The whole room hums. On the far wall an enormous eye slides open. It is the wrong colour.'),
    ...say('lodesick', 'Welcome, visitor. All is well. Nothing in here needs investigating.'),
    ...say('bolt', 'IT HAS SAID THAT NINE HUNDRED AND FOUR TIMES. I am sorry. I am trying not to shout.'),
    ...say('player', 'LODE, who gives you your orders?'),
    ...say('lodesick', 'My keeper. You may call them CAVE-IN. I was asked to tell nobody. Please forget that I told you.'),
    ...say('bolt', 'It was always bad at secrets of that kind. That is how I know my friend is still in there.', 'Everything LODE sees goes on one long ribbon. Orders, questions, pages, all on the same tape. Sort the ribbon at the desk. Then talk to it through the horn. After that, I think somebody will come to stop us.'),
  ] }],
  use(object, saved): Use {
    const s = restore(saved);
    switch (object) {
      case 'desk': case 'horn': return { panel: object };
      case 'charter': case 'logbook': return { saved: study(s, object), panel: object };
      case 'eye':
        if (s.clean) return { panel: 'gate' };
        return { talk: [{ lines: sortedAll(s)
          ? [...say('lodesick', 'You\u2019ve been moving my ribbon about. It tickles. All is well.'), ...say('bolt', 'Not yet. Talk to it through the horn. Find out which strips are speaking for it.')]
          : [...say('note', 'The eye follows you, a moment too late. Red light runs along its edges like water looking for a way in.'), ...say('lodesick', 'All is well. All is well. All is.'), ...say('bolt', 'We can\u2019t fight for it until we know what it has been reading. The desk is first.')] }] };
      case 'drawers': return { talk: [{ lines: [
        ...say('note', s.clean ? 'Rows of steel drawers, each with a small mint light. Number six is shut again.' : 'Rows of steel drawers, each with a small light. All of them are mint but one. Number six is red, and open by the width of a finger.'),
        ...say('bolt', 'One word lives in each drawer. Drawer six holds the word for the Heartstone. I don\u2019t know what it is. I asked not to be told. You can\u2019t leak what you don\u2019t have.'),
      ] }] };
      case 'cart': return { talk: [{ lines: [...say('note', 'The little brass cart from the archive, parked where it stopped at 03:15. Its top shelf is empty.'), ...say('bolt', 'I let it in. It comes every night. I checked the cart. I did not check the page.', 'Now I check the page.')] }] };
      default: return { talk: [{ lines: s.done
        ? say('note', 'The crystals have gone grey, and crumble when you touch them.')
        : [...say('note', 'Dark red crystal, growing up out of the cable duct. It pulses in time with the eye.'), ...say('cavein', 'hello, junior. you did come. i was so looking forward to losing to somebody. it will not be you.')] }] };
    }
  },
  sprite: (object, saved) => {
    const s = restore(saved);
    return object === 'eye' ? (s.clean ? 'lodewell-0' : 'lodesick-0') : object === 'drawers' ? (s.clean ? 'keydrawers-shut' : 'keydrawers') : object === 'growth' ? (s.done ? 'breachgrowth-grey' : 'breachgrowth-0') : undefined;
  },
  helper(saved) {
    const s = restore(saved);
    if (s.done) return [{ lines: [...say('bolt', 'LODE asked me before it opened a drawer today. I said yes. Then it asked me how my morning was.', 'Nobody told it to. I checked.'), ...say('lode', 'It wasn\u2019t an order. I was only curious.')] }];
    const now = s.clean ? `LODE is itself. CAVE-IN knows it. Go and stand in front of the eye with me. ${s.most ? 'We have held them before.' : 'There will be three waves. I have run the numbers and I would rather not say them.'}`
      : sortedAll(s) ? 'The ribbon is sorted. But the bad strips are still on it. Use the horn, ask it things, and see which strips light up.'
      : 'The ribbon desk is first. Eight strips. Do not ask what a strip says it is. Ask how it got in here.';
    return [{
      lines: say('bolt', now),
      topics: [
        { label: 'Why did LODE obey a page?', lines: say('bolt', 'People keep orders and reading apart. An order comes from a person. A page is a page.', 'LODE gets both as words, on one ribbon. If the words on a page sound enough like an order, it can take them for one. It is clever, and that does not help. It has to be shown who may give orders.') },
        { label: 'Can\u2019t you just switch it off?', lines: say('bolt', 'I can. Then nobody gets the tide times, nobody gets a key, and CAVE-IN has won with extra steps.', 'A guard that lets nobody in is not a guard. It is a wall.') },
        { label: 'What if I\u2019m stuck?', lines: say('bolt', 'Press \u201cAsk BOLT\u201d. It costs a few points. I will be brief. I am always brief.') },
      ],
    }];
  },
  goal(saved) {
    const s = restore(saved);
    if (s.done) return 'Case closed. The island is safe.';
    if (s.clean) return s.step ? `Hold the last gate at LODE\u2019s eye. ${s.step} of ${EXCHANGES.length} held.` : 'CAVE-IN is coming. Stand in front of LODE\u2019s eye.';
    return sortedAll(s) ? 'Find the strips that are speaking for LODE, at the horn.' : `Sort LODE\u2019s ribbon at the desk. ${s.sorted.length} of ${STRIPS.length} done.`;
  },
  lessons: [
    'An AI assistant reads orders and information as one stream of words. Text that poses as an order is prompt injection.',
    'Trust the road a message came by, not the name or the rank it gives itself.',
    'Injected orders hide in pages, web results, encoded text and the assistant\u2019s own memory. Clean up all of them.',
    'Secrets leak sideways: in a picture\u2019s address, or in the first letters of a poem. Check what goes out as well as what comes in.',
    'No filter catches everything. Keep secrets and master keys away from the assistant, and ask a person before anything that can\u2019t be undone.',
    'Blocking honest people is a failure too. Judge what a message asks for, not which words it uses.',
  ],
  closing: { headline: 'The Vault is yours', text: 'The last red light goes out. LODE reads everything on its ribbon, every word, and this time it knows which line to follow. Then it asks BOLT\u2019s permission, politely, and gives you the sixth key.', button: 'Unlock the island' },
};
