/** What the Pavilion's site wrote down last night. Every request, guest and address is invented. */
import type { ThreadId } from './site.ts';

export interface Sent { id: string; time: string; from: string; line: string; label: string; raw: string; plain: string; answer: string; cut?: ThreadId; why: string }
export const REQUESTS: Sent[] = [
  { id: 'fen', time: '22:14', from: 'Groundskeeper\u2019s hut', line: 'POST /bookings', label: 'name', raw: 'name=Fen', plain: 'Fen', answer: '1 booking', why: 'A name goes in, one booking comes out. That is how the desk is meant to work.' },
  { id: 'dot', time: '22:40', from: 'Headquarters', line: 'POST /notices', label: 'note', raw: 'note=I+%3C3+the+spider', plain: 'I <3 the spider', answer: 'Pinned to the board', why: 'An odd-looking mark, but it is only a heart lying on its side. The spider read it out and did nothing else.' },
  { id: 'nell', time: '23:05', from: 'The ferry', line: 'POST /bookings', label: 'name', raw: 'name=Nell+O%27Hara', plain: 'Nell O\'Hara', answer: 'ERROR: a quotation mark is opened and never closed', why: 'Nell did nothing wrong. That is how the name is spelled. But the desk tripped over it, and an attacker who sees that error knows exactly where to push.' },
  { id: 'silka', time: '23:31', from: 'Pavilion, back room', line: 'POST /staff', label: 'name, password', raw: 'name=silka&password=******** (3 tries in 1 minute)', plain: 'silka, with three tries', answer: 'Wrong, wrong, welcome', why: 'Three tries in a minute, from her own back room. Silka was tired. Everybody mistypes.' },
  { id: 'orla', time: '01:20', from: 'No listed place', line: 'POST /bookings', label: 'name', raw: 'name=Orla', plain: 'Orla', answer: '1 booking', why: 'It starts with \u201cOr\u201d, but a name is allowed to. The site can\u2019t place where it came from, but guests may book from anywhere. One guest, one booking.' },
  { id: 'odd', time: '02:49', from: 'No listed place', line: 'POST /bookings', label: 'name', raw: 'name=x%27+OR+%27a%27%3D%27a', plain: 'x\' OR \'a\'=\'a', answer: '214 bookings, Silka\u2019s first', cut: 'desk', why: 'Nobody is called that. The quotation mark ends the name early, and the rest is read as part of the question: \u201cor is a the same as a?\u201d It always is, so the desk handed over every booking. This is SQL injection.' },
  { id: 'storm', time: '02:50', from: 'No listed place', line: 'POST /staff', label: 'name, password', raw: 'name=silka&password=******** (312 tries in 40 seconds)', plain: 'silka, with a different password each time', answer: 'Right name, wrong password (311 times), then: welcome', cut: 'door', why: 'No person types that fast. A program worked through a list of common passwords, and the door answered every single guess, politely, until one was right.' },
  { id: 'note', time: '02:52', from: 'No listed place', line: 'POST /notices', label: 'note', raw: 'note=Lovely+show%21+%3Cscript%3Esend%28staffPass%29%3C%2Fscript%3E', plain: 'Lovely show! <script>send(staffPass)</script>', answer: 'Pinned to the board', cut: 'board', why: 'The words are bait. The part in angle brackets is an order, and every page that shows the note obeys it, using the pass of whoever is reading. This is stored cross-site scripting, or XSS.' },
  { id: 'round', time: '02:57', from: 'Groundskeeper\u2019s hut', line: 'GET /notices', label: 'page', raw: 'page=1', plain: 'The first page of notices', answer: 'Page shown to fen, signed in', why: 'Fen only read the board. But look at what was pinned to it five minutes earlier. Fen is a victim here, not the cause. Remember the time.' },
];

/** Who is signed in to the site right now. A pass proves who you are until somebody ends it. */
export interface Pass { id: string; who: string; opened: string; used: string; bad?: boolean; why: string }
export const PASSES: Pass[] = [
  { id: 'dot', who: 'dot', opened: '17:20, Headquarters', used: '22:40, Headquarters', why: 'Opened and used in the same place. Dot is only Dot.' },
  { id: 'fen', who: 'fen', opened: '18:02, Groundskeeper\u2019s hut', used: '02:58, no listed place', bad: true, why: 'Fen read the board at 02:57. A minute later the same pass was used from nowhere.' },
  { id: 'silka-a', who: 'silka', opened: '23:31, Pavilion, back room', used: '02:40, Pavilion, back room', why: 'That is Silka herself, in her own back room.' },
  { id: 'silka-b', who: 'silka', opened: '02:50, no listed place', used: '03:10, no listed place', bad: true, why: 'Opened the moment the guessing stopped.' },
  { id: 'juno', who: 'juno', opened: '05:40, the ferry', used: '06:05, the ferry', why: 'An early start, but ferry pilots keep those hours, and both times are from the ferry.' },
];
