/** The seven messages in Pip's inbox. Every person, address and file is invented; the domains are reserved and can never resolve. */
export type Reason = 'forged' | 'link' | 'file' | 'pressure' | 'secret';
export const REASONS: { id: Reason; name: string; about: string }[] = [
  { id: 'forged', name: 'Forged sender', about: 'The message pretends to come from someone it did not.' },
  { id: 'link', name: 'Disguised link', about: 'The link shows one place and goes to another.' },
  { id: 'file', name: 'Dangerous file', about: 'The attachment is not what it claims to be.' },
  { id: 'pressure', name: 'Pressure', about: 'It rushes, frightens or silences the reader.' },
  { id: 'secret', name: 'Asks for a secret', about: 'It wants a password, code or key.' },
];
export type Verdict = 'deliver' | 'quarantine';

export interface Part {
  id: string;
  kind: 'sender' | 'link' | 'file' | 'phrase';
  /** What the message shows before anyone looks closer. */
  text: string;
  /** What the lens reveals. Facts only: judging them is the player's job. */
  facts: [string, string][];
  /** The stamp this part earns, or null if there is nothing wrong with it. */
  reason: Reason | null;
  /** Why it earns that stamp, or why it is fine. */
  why: string;
}
export interface Mail {
  id: string;
  subject: string;
  time: string;
  bad: boolean;
  parts: Part[];
  /** Plain words, with {part} where something can be examined. One entry per paragraph. */
  body: string[];
  /** What the mail room recorded. */
  trace: string;
  /** Shown once the message has been sorted correctly. */
  verdict: string;
}

/** Who really works with CYBERMINE. Found in the green cabinet. */
export const DIRECTORY: [string, string][] = [
  ['Chief Brandt', 'brandt@cybermine.example'],
  ['Pip', 'pip@cybermine.example'],
  ['Professor Quill', 'quill@cybermine.example'],
  ['Patch', 'patch@cybermine.example'],
  ['Wren', 'wren@cybermine.example'],
  ['IT Help', 'help@cybermine.example'],
  ['Juno, ferry (outside contact)', 'juno@safeharbour.example'],
];
export const DOOR_LOG: [string, string][] = [
  ['17:58', 'Pip locks up and goes home.'],
  ['01:12', 'Parcel notice arrives. Never opened.'],
  ['02:30', 'Alarm bell. Chief Brandt calls Pip in. Lamp on.'],
  ['02:44', 'Inbox door code sent out in a reply.'],
  ['02:47', 'Inbox door code used at the island gate. All six buildings seal.'],
];
export const NOTICE = {
  title: 'Suspicious message?',
  steps: ['Don\u2019t reply, click or open anything.', 'Quarantine it. Never delete it: it is evidence.', 'Tell the Chief in person or by a number you already know.', 'If a secret got out, change it at once.'],
};

export const MAILS: Mail[] = [
  {
    id: 'gate', subject: 'URGENT: door code needed now', time: '02:31', bad: true,
    parts: [
      { id: 'sender', kind: 'sender', text: 'Chief Brandt', reason: 'forged',
        facts: [['Name shown', 'Chief Brandt'], ['Real address', 'brandt@cybermlne.example'], ['Sender check', 'Passed for cybermlne.example']],
        why: 'The domain is cybermlne, with an L where the I should be. The check passed because the attacker really owns that lookalike. A pass proves which domain sent it, not that the domain is ours.' },
      { id: 'code', kind: 'phrase', text: 'Reply with the Inbox door code.', reason: 'secret',
        facts: [['Wants', 'The code that opens the Inbox']],
        why: 'No one at CYBERMINE needs a door code by message, least of all the person who set the codes.' },
      { id: 'hush', kind: 'phrase', text: 'I need it in ten minutes. Don\u2019t call me, and don\u2019t tell anyone.', reason: 'pressure',
        facts: [['Time allowed', 'Ten minutes'], ['Asks the reader to', 'Keep quiet, and not check by phone']],
        why: 'A deadline stops you thinking, and secrecy stops you checking. Together they are the strongest warning sign in the message.' },
      { id: 'link', kind: 'link', text: 'cybermine.example/door-check', reason: 'link',
        facts: [['Text shown', 'cybermine.example/door-check'], ['Goes to', 'cybermlne.example/door-check']],
        why: 'The text shows our address. The link goes to the lookalike.' },
    ],
    body: ['Pip,', 'I\u2019m locked out at Headquarters with an important visitor. {code}', '{hush}', 'If you can\u2019t reply, enter it here: {link}', 'Chief Brandt'],
    trace: 'Read 02:43. Replied 02:44.',
    verdict: 'A forged Chief, a lookalike domain and a demand for a door code.',
  },
  {
    id: 'relay', subject: 'Relay cable work tomorrow', time: 'Yesterday 16:20', bad: false,
    parts: [
      { id: 'sender', kind: 'sender', text: 'Patch', reason: null,
        facts: [['Name shown', 'Patch'], ['Real address', 'patch@cybermine.example'], ['Sender check', 'Passed for cybermine.example']],
        why: 'The name, the address and the sender check all agree.' },
      { id: 'calm', kind: 'phrase', text: 'You don\u2019t need to do anything.', reason: null,
        facts: [['Asks the reader to', 'Nothing']],
        why: 'It asks for nothing at all, which is the opposite of pressure.' },
      { id: 'link', kind: 'link', text: 'status.cybermine.example/relay', reason: null,
        facts: [['Text shown', 'status.cybermine.example/relay'], ['Goes to', 'status.cybermine.example/relay']],
        why: 'The link goes where it says. Read a domain from the right: this one ends in cybermine.example, so it is ours.' },
    ],
    body: ['Hello all,', 'I\u2019m replacing the cable by the dish at 06:00. Mail may be slow for ten minutes. {calm}', 'You can follow along here: {link}', 'Patch'],
    trace: 'Read 16:41.',
    verdict: 'An ordinary maintenance notice.',
  },
  {
    id: 'parcel', subject: 'Your parcel could not be delivered', time: '01:12', bad: true,
    parts: [
      { id: 'sender', kind: 'sender', text: 'Island Parcel Office', reason: null,
        facts: [['Name shown', 'Island Parcel Office'], ['Real address', 'delivery@parcel-office.example'], ['Sender check', 'Passed for parcel-office.example']],
        why: 'A stranger, yes, but the name and address don\u2019t contradict each other, so this isn\u2019t proof of forgery. An unknown sender is a reason to look harder at the rest.' },
      { id: 'burn', kind: 'phrase', text: 'Print it today or your parcel will be destroyed.', reason: 'pressure',
        facts: [['Time allowed', 'Today'], ['Threat', 'Losing a parcel nobody ordered']],
        why: 'A threat and a deadline, to get the file opened before anyone wonders what parcel it means.' },
      { id: 'file', kind: 'file', text: 'parcel_label.pdf', reason: 'file',
        facts: [['Name shown', 'parcel_label.pdf'], ['Full name', 'parcel_label.pdf.exe'], ['Type', 'Program'], ['Asks to', 'Run and change settings']],
        why: 'Only the last ending counts. This is a program dressed up as a document.' },
    ],
    body: ['Dear customer,', 'We are holding a parcel for you. The label is attached. {burn}', 'Island Parcel Office'],
    trace: 'Never opened.',
    verdict: 'A program disguised as a label. Nobody ran it.',
  },
  {
    id: 'archive', subject: 'December inventory, as you asked', time: 'Yesterday 11:05', bad: false,
    parts: [
      { id: 'sender', kind: 'sender', text: 'Wren', reason: null,
        facts: [['Name shown', 'Wren'], ['Real address', 'wren@cybermine.example'], ['Sender check', 'Passed for cybermine.example']],
        why: 'The name, the address and the sender check all agree.' },
      { id: 'friday', kind: 'phrase', text: 'Could you check it before Friday?', reason: null,
        facts: [['Time allowed', 'Three days'], ['Asks the reader to', 'Read a list']],
        why: 'A deadline alone isn\u2019t pressure. There is no threat, no secrecy, and plenty of time to ask Wren about it.' },
      { id: 'file', kind: 'file', text: 'inventory_december.pdf', reason: null,
        facts: [['Name shown', 'inventory_december.pdf'], ['Full name', 'inventory_december.pdf'], ['Type', 'Document'], ['Asks to', 'Nothing']],
        why: 'The full name matches the name shown, it really is a document, and Pip asked for it.' },
    ],
    body: ['Hello Pip,', 'Here is the list you asked me for on Tuesday. {friday}', 'I have put it in order. Please keep it that way.', 'Wren'],
    trace: 'Read 11:30.',
    verdict: 'A document Pip asked for, from the person Pip asked.',
  },
  {
    id: 'mailbox', subject: 'Your mailbox is 99% full', time: '02:05', bad: true,
    parts: [
      { id: 'sender', kind: 'sender', text: 'CYBERMINE IT Help', reason: 'forged',
        facts: [['Name shown', 'CYBERMINE IT Help'], ['Real address', 'help@cybermine.example'], ['Sender check', 'FAILED. Sent by mail.quickpost.test'], ['Replies go to', 'keys@quickpost.test']],
        why: 'The address is spelled perfectly, and it is still a fake. This is spoofing: a server that isn\u2019t ours wrote our address on the envelope, and the sender check caught it.' },
      { id: 'password', kind: 'phrase', text: 'Confirm your password to keep your letters.', reason: 'secret',
        facts: [['Wants', 'Your password']],
        why: 'Real IT staff never need your password.' },
      { id: 'wipe', kind: 'phrase', text: 'Unconfirmed mailboxes are wiped at 03:00.', reason: 'pressure',
        facts: [['Time allowed', 'Less than an hour, at night'], ['Threat', 'Losing every letter']],
        why: 'A threat with a clock on it, sent when nobody is awake to ask.' },
      { id: 'link', kind: 'link', text: 'mail.cybermine.example', reason: 'link',
        facts: [['Text shown', 'mail.cybermine.example'], ['Goes to', 'mail.cybermine.example.login-verify.test']],
        why: 'Read a domain from the right. This one belongs to login-verify.test. The familiar part at the front is only decoration.' },
    ],
    body: ['Dear user,', 'Your storage is nearly full. {password}', '{wipe}', 'Confirm here: {link}', 'IT Help'],
    trace: 'Read 02:42. Link never followed.',
    verdict: 'A spoofed address and a fake sign-in page. Nobody followed the link.',
  },
  {
    id: 'ferry', subject: 'New winter ferry times', time: 'Yesterday 09:15', bad: false,
    parts: [
      { id: 'sender', kind: 'sender', text: 'Juno, Safe Harbour Ferries', reason: null,
        facts: [['Name shown', 'Juno, Safe Harbour Ferries'], ['Real address', 'juno@safeharbour.example'], ['Sender check', 'Passed for safeharbour.example']],
        why: 'It comes from outside CYBERMINE, but outside doesn\u2019t mean dangerous. Juno\u2019s address is in the staff directory.' },
      { id: 'crate', kind: 'phrase', text: 'Tell me if you want a crate picked up.', reason: null,
        facts: [['Wants', 'A yes or no about a crate']],
        why: 'A question about a crate isn\u2019t a request for a secret.' },
      { id: 'link', kind: 'link', text: 'safeharbour.example/times', reason: null,
        facts: [['Text shown', 'safeharbour.example/times'], ['Goes to', 'safeharbour.example/times']],
        why: 'The link goes exactly where it says, and to the same domain that sent the message.' },
    ],
    body: ['Morning Pip,', 'Winter times start on Monday: {link}', '{crate}', 'Juno'],
    trace: 'Read 09:20.',
    verdict: 'A real message from a known outside contact.',
  },
  {
    id: 'reminder', subject: 'URGENT: read before tonight', time: 'Yesterday 17:45', bad: false,
    parts: [
      { id: 'sender', kind: 'sender', text: 'Chief Brandt', reason: null,
        facts: [['Name shown', 'Chief Brandt'], ['Real address', 'brandt@cybermine.example'], ['Sender check', 'Passed for cybermine.example']],
        why: 'This one really is the Chief: the right domain, spelled with an I, and the check passed.' },
      { id: 'never', kind: 'phrase', text: 'I will never ask for your door code by message.', reason: null,
        facts: [['Mentions', 'Door codes'], ['Wants', 'Nothing']],
        why: 'It mentions a secret but doesn\u2019t ask for one. It says the opposite.' },
      { id: 'walk', kind: 'phrase', text: 'If anyone asks, come and find me first.', reason: null,
        facts: [['Asks the reader to', 'Check in person']],
        why: 'It says urgent, but it tells you to slow down and check. Attackers tell you not to.' },
    ],
    body: ['Everyone,', 'Someone has been testing our doors this week. {never}', '{walk}', 'Chief Brandt'],
    trace: 'Unread.',
    verdict: 'The real Chief, with a warning that arrived in time and was never read.',
  },
];
export const mailById = (id: string): Mail => MAILS.find((m) => m.id === id)!;
export const partOf = (mail: string, part: string): Part => mailById(mail).parts.find((p) => p.id === part)!;

export const ACTIONS: { id: string; text: string; right: boolean; why: string }[] = [
  { id: 'tell', text: 'Tell Chief Brandt in person', right: true, why: 'Reports go through a channel the attacker can\u2019t be sitting in.' },
  { id: 'delete', text: 'Delete the bad messages', right: false, why: 'Deleting them destroys the evidence. Quarantine keeps them safe and out of reach.' },
  { id: 'keep', text: 'Keep the bad messages in quarantine', right: true, why: 'They stay out of reach, and the evidence survives.' },
  { id: 'reply', text: 'Reply and demand to know who it is', right: false, why: 'A reply tells the attacker that this address is live and that they have been noticed.' },
  { id: 'code', text: 'Change the Inbox door code', right: true, why: 'The code got out, so it has to stop working.' },
  { id: 'quiet', text: 'Say nothing, to spare Pip\u2019s feelings', right: false, why: 'Hidden mistakes help attackers. Pip telling us quickly is why there is a trail to follow.' },
];
