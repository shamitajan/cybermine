import type { Line } from '../../core/dialogue.ts';
import type { Challenge, Use } from '../types.ts';
import { ready, restore, study } from './case.ts';
import { layout } from './room.ts';

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));

export const network: Challenge = {
  id: 'network',
  layout,
  arrival: [{ lines: [
    ...say('note', 'The relay station hums in five different keys. Cables run everywhere. On the big round scope, hundreds of little lights drift past, and every so often one of them blinks a bit too neatly.'),
    ...say('patch', 'There. Did you see it? Every sixty seconds something in this room phones out. I\u2019ve got five machines on this network and I built most of them. I don\u2019t want it to be any of them.'),
    ...say('player', 'Then let\u2019s be sure before we touch anything.'),
    ...say('patch', 'Good. Watch first, cut second. The scope has the whole hour. The name log says who asked for whom, and the call box lets you knock on any door in here.', 'My card on the wall says what normal looks like. Start there. Tea\u2019s hot, if you want one.'),
  ] }],
  use(object, saved): Use {
    const s = restore(saved);
    switch (object) {
      case 'scope': case 'names': case 'box': return { panel: object };
      case 'card': case 'leases': return { saved: study(s, object), panel: object };
      default: return { panel: `machine-${object}` };
    }
  },
  sprite: (object, saved) => (object === 'urn' ? (restore(saved).done ? 'teaurn-cut' : restore(saved).caught ? 'teaurn-caught' : 'teaurn') : undefined),
  helper(saved) {
    const s = restore(saved);
    if (s.done) return [{ lines: say('patch', 'Sixty seconds. Sixty-one. Sixty-two. Nothing! Do you know how good that sounds?', 'I\u2019ve been making tea in the enemy since a quarter to three. I had four cups.') }];
    const now = s.caught ? 'The urn. The URN. All right. How do we stop it without losing what it knows?'
      : ready(s) ? 'You know who it calls and how they got in. Now, which one is it? The stamp on each machine doesn\u2019t change. The address does.'
      : s.heard ? 'So that\u2019s its heartbeat. Cold little thing. Who\u2019s on the other end? And how did they get in here?'
      : 'It\u2019s in there somewhere. Don\u2019t go by which one looks guilty. They all look guilty to me now.';
    return [{
      lines: say('patch', now),
      topics: [
        { label: 'How do I read the scope?', lines: say('patch', 'Left to right is time. Up is size. Every light is one call. The dials hide whatever you\u2019re not interested in.', 'People are messy. Programs are neat. Get it down to one neat thing and lock it.') },
        { label: 'What does the call box do?', lines: say('patch', 'It says hello for you, one step at a time. SYN means \u201ccan you hear me?\u201d SYN-ACK means \u201cyes, can you hear me?\u201d And ACK means \u201cyes\u201d. Then you can talk.', 'If a door\u2019s shut you get a reset. Knock on anything you like. They\u2019re all mine.') },
        { label: 'What if I\u2019m stuck?', lines: say('patch', 'Press \u201cAsk Patch\u201d on any of the instruments. Costs you a few points. The Chief had me wire the counter in myself.') },
      ],
    }];
  },
  goal(saved) {
    const s = restore(saved);
    if (s.done) return 'Case closed. Look around, or head out.';
    if (s.caught) return 'Stop the urn without losing what it knows.';
    if (ready(s)) return 'Work out which machine it is. Read the stamps.';
    if (!s.heard) return 'Pick the heartbeat out of the traffic on the scope.';
    return s.named ? 'Find how they got in, with the call box.' : s.knocked ? 'Find who it calls, in the name log.' : 'Find who it calls, and how they got in.';
  },
  lessons: [
    'Learn what normal looks like first. Then the odd thing stands out.',
    'Malware often calls home at steady intervals: same size, same gap. That is beaconing.',
    'DNS turns names into addresses. A name can move, so blocking one address is rarely enough.',
    'TCP opens in three steps: SYN, SYN-ACK, ACK. A shut door answers with a reset.',
    'Small, forgotten devices with factory passwords are a favourite way in.',
    'An address is only lent. Check who held it at the time, not who holds it now.',
    'Isolate a machine from the network but keep it running: its memory is evidence.',
  ],
  closing: { headline: 'The fourth key is yours', text: 'The scope goes dark at the sixty-second mark, and stays dark. Inside the urn\u2019s memory is a list of everything it was told to do, in an order that makes no sense. Patch hands you a brass key from the back of the tea tin. This one is for Wren\u2019s archive.' },
};
