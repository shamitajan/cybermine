import type { Line } from '../../core/dialogue.ts';
import type { Challenge } from '../types.ts';
import { allSorted, canReport, readRecord, restore } from './case.ts';
import { MAILS } from './mail.ts';
import { layout } from './room.ts';

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));

export const inbox: Challenge = {
  id: 'inbox',
  layout,
  arrival: [{ lines: [
    ...say('note', 'The door clanks shut behind you. Letters cover the floor. More drop from the tubes every few seconds. The wall clock has stopped at 02:47.'),
    ...say('pip', 'Mind your feet. That\u2019s last night, all of it. Seven messages reached my own mailbox, and one of them opened the gate.', 'I don\u2019t know which. I was tired, there was an alarm, and I answered something I shouldn\u2019t have.'),
    ...say('player', 'Then we go through them properly. What have you got?'),
    ...say('pip', 'The terminal has the messages. The green cabinet has everyone\u2019s real address. And there\u2019s a door log and a notice board on the right.', 'Please don\u2019t guess. Guessing is how I got here.'),
  ] }],
  use(object, saved) {
    const s = restore(saved);
    if (object === 'terminal') return { panel: 'terminal' };
    if (object === 'directory' || object === 'notice' || object === 'logbook') return { saved: readRecord(s, object === 'logbook' ? 'doorlog' : object), panel: object };
    return { talk: [{ lines: say('note', 'Letters go round and round. YOU HAVE WON A BOAT. YOUR BOAT IS WAITING. FINAL NOTICE ABOUT YOUR BOAT. It is noise, sent to bury the message that mattered.') }] };
  },
  helper(saved) {
    const s = restore(saved);
    if (s.done) return [{ lines: say('pip', 'I reported it myself this time. The Chief said thank you. Thank you! For the worst night of my life.', 'You can look through the messages again whenever you like. I do. It helps.') }];
    return [{
      lines: say('pip', canReport(s) ? 'You\u2019ve sorted the lot. Now tell me which one it was. I think I can take it.' : allSorted(s) ? 'All sorted! We still need to know when it happened, though. The door log is over there on the stand.' : s.seen.length ? `${s.sorted.length} of ${MAILS.length} sorted. You look at things for much longer than I do.` : 'Start at the terminal. Anything underlined can go under the lens.'),
      topics: [
        { label: 'What happened last night?', lines: say('pip', 'The alarm bell went at half past two. The Chief called me in and stood right over there. My mailbox was pinging.', 'I opened something, I answered something, and three minutes later every door on the island slammed.') },
        { label: 'How do the stamps work?', lines: say('pip', 'Put something under the lens, read the facts, then stamp it with what they prove. If nothing\u2019s wrong, don\u2019t stamp it.', 'When you\u2019ve looked at everything in a message, deliver it or quarantine it.') },
        { label: 'What if I\u2019m stuck?', lines: say('pip', 'There\u2019s an \u201cAsk Pip\u201d button on the terminal. I\u2019ll say where I\u2019d look. It takes a few points off your report, sorry. The Chief\u2019s rule.') },
      ],
    }];
  },
  goal(saved) {
    const s = restore(saved);
    if (s.done) return 'Case closed. Look around, or head out.';
    if (canReport(s)) return 'Name the message and file your report.';
    if (allSorted(s)) return 'Find out exactly when the gate was opened.';
    return `Find the message that opened the gate. ${s.sorted.length} of ${MAILS.length} sorted.`;
  },
  lessons: [
    'A sender\u2019s name proves nothing. Check the address, letter by letter, and the sender check.',
    'Spoofing copies a real address. A lookalike domain imitates one. Both can carry a trusted name.',
    'Read a link\u2019s domain from the right-hand end, and look at where it goes, not what it says.',
    'Only a file\u2019s last ending counts: label.pdf.exe is a program.',
    'Pressure, secrecy and requests for secrets are how messages work on people.',
    'Report quickly through a channel you trust, keep the evidence, and change what leaked.',
  ],
  closing: { headline: 'The first key is yours', text: 'The forged letter fooled one tired person for one minute, and that was enough. Pip\u2019s tube rattles, and a canister drops out. Inside is the key to the Cipher Tower.' },
};
