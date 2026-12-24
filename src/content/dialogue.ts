import type { Line, Script } from '../core/dialogue.ts';
import type { NpcId, ObjectId } from './world.ts';

/** Display names and roles for the dialogue box. */
export const CAST: Record<string, { name: string; role: string }> = {
  player: { name: 'You', role: 'Junior investigator' },
  chief: { name: 'Chief Brandt', role: 'Head of Investigations' },
  pip: { name: 'Pip', role: 'Keeper of the Inbox' },
  quill: { name: 'Professor Quill', role: 'Keeper of the Cipher Tower' },
  silka: { name: 'Silka', role: 'Keeper of the Pavilion' },
  patch: { name: 'Patch', role: 'Keeper of the Relay' },
  wren: { name: 'Wren', role: 'Keeper of the Archive' },
  bolt: { name: 'BOLT', role: 'Vault sentry' },
  juno: { name: 'Juno', role: 'Ferry pilot' },
  fen: { name: 'Fen', role: 'Groundskeeper' },
  dot: { name: 'Dot', role: 'Apprentice' },
  byte: { name: 'Byte', role: 'Cat' },
  lode: { name: 'LODE', role: 'Assistant of the Vault' },
  lodesick: { name: 'LODE', role: 'Not itself' },
  note: { name: '', role: '' },
  cavein: { name: 'CAVE-IN', role: 'Unknown' },
};

const say = (who: string, ...texts: string[]): Line[] => texts.map((text) => ({ who, text }));
const talkedToAll = (f: ReadonlySet<string>) => ['pip', 'quill', 'silka', 'patch', 'wren', 'bolt'].every((n) => f.has(`met:${n}`));

export const NPC_SCRIPTS: Record<NpcId, Script> = {
  chief: [
    {
      when: (f) => !f.has('briefed') && f.has('solved:inbox'),
      sets: 'briefed',
      lines: [
        ...say('chief', 'You\u2019re the new investigator? You\u2019ve been in the Inbox already. Pip told me. I was going to brief you first.', 'Well. You found the message that opened the gate, so consider yourself briefed.'),
        ...say('chief', 'They call themselves CAVE-IN. Five buildings to go. The key you\u2019re holding fits the Cipher Tower, north-west, over the bridge.'),
      ],
    },
    {
      when: (f) => !f.has('briefed'),
      sets: 'briefed',
      lines: [
        ...say('chief', 'You\u2019re the new investigator? Good. You\u2019re also the only one. The rest of my team is locked out.'),
        ...say('player', 'Locked out of what?'),
        ...say('chief', 'Everything. At 02:47 this morning someone got into CYBERMINE. They call themselves CAVE-IN.', 'They sealed six buildings and turned our own systems against us. If they reach the Heartstone, they own the island.', 'Each building holds a piece of what happened. Solve one and its key opens the next.'),
        ...say('chief', 'I\u2019ve forced one lock already: the Inbox. Red roof, west along the path. Go in and find the message that started this.'),
      ],
      topics: [
        { label: 'Who is CAVE-IN?', lines: say('chief', 'No face, no voice, just a signature in the logs. Whoever it is, they\u2019re patient. This took weeks to set up.') },
        { label: 'What is the Heartstone?', lines: say('chief', 'The crystal behind you. Every key and every identity on this island is sealed inside it.', 'See it flicker red? That\u2019s not supposed to happen.') },
        { label: 'Where do I start?', lines: say('chief', 'The Inbox. Follow the path west to Postbell Meadow and look for the red roof. Walk up to the blue door and go in. Pip will meet you inside.', 'The other keepers are worth talking to as well, whenever you pass them.') },
      ],
    },
    {
      when: (f) => talkedToAll(f) && !f.has('ready'),
      sets: 'ready',
      lines: [
        ...say('player', 'I\u2019ve spoken to all six. Strange mail, a tower that hums, a site that lies, a machine calling out, clocks that disagree. And LODE.'),
        ...say('chief', 'That\u2019s one attack, told six ways. You listen well.', 'Keep all of it in mind. Every one of those doors is a case, and you\u2019ve just met your witnesses.'),
      ],
    },
    {
      when: (f) => f.has('solved:vault'),
      lines: say('chief', 'Six doors, one night, and one investigator. I\u2019ve written the report. It says \u201cInvestigator\u201d on the front. I left out the \u201cjunior\u201d.', 'Patch followed CAVE-IN\u2019s last signal as far as it went. An empty room, a warm chair, and a line that\u2019s been cut from our side. They know we\u2019re here now.', 'Take the day off. That\u2019s an order, and it came from the right person.'),
    },
    {
      when: (f) => f.has('solved:evidence'),
      lines: say('chief', 'So the bell was only there to wake us, and the letter did the rest. All that noise, to get one page in front of LODE.', 'One door left, investigator. The Vault, behind Headquarters. BOLT is waiting. Whatever LODE says to you in there, remember who you work for.'),
    },
    {
      when: (f) => f.has('solved:network'),
      lines: say('chief', 'The tea urn. I had two cups from that urn at midnight. I don\u2019t want to talk about it.', 'But we have its memory, and that changes things. Take it to Wren in the amber grove. If anyone can put that night back in order, it\u2019s Wren.'),
    },
    {
      when: (f) => f.has('solved:web'),
      lines: say('chief', 'So they walked into the Pavilion under Silka\u2019s name and booked themselves a private line. That\u2019s bold.', 'The line goes to Relay Point. Patch has been saying all along that something up there is phoning out. I should have listened sooner.'),
    },
    {
      when: (f) => f.has('solved:cipher'),
      lines: say('chief', 'CAVE-IN left its own access key lying about under two layers of tissue paper. Careless, or showing off.', 'Quill says the third lock has let go. That\u2019s Silka\u2019s pavilion, in the marsh. Her site has been letting the wrong people in.'),
    },
    {
      when: (f) => f.has('solved:inbox'),
      lines: say('chief', 'So they wrote to Pip as me, with one letter changed. I\u2019ve seen people twice Pip\u2019s age fall for less. Good work.', 'Pip\u2019s old door code is dead. And that key you\u2019re holding fits the Cipher Tower. Professor Quill is waiting, north-west, over the bridge.'),
    },
    {
      lines: say('chief', 'The Inbox is open, investigator. West along the path, red roof, blue door. Trust nothing with a red stamp on it.'),
      topics: [
        { label: 'Remind me who to see', lines: say('chief', 'Pip to the west. Professor Quill past the bridge, north-west. Silka in the marsh, south-west.', 'Patch up at Relay Point, north-east. Wren in the amber grove, east. And BOLT, at the Vault behind Headquarters.') },
        { label: 'Any advice?', lines: say('chief', 'Look at what a thing is, not at what it says it is. That will get you through most of this job.') },
      ],
    },
  ],
  pip: [
    {
      when: (f) => !f.has('met:pip'),
      lines: [
        ...say('pip', 'Oh! Sorry. I thought you were another delivery. We\u2019ve had four hundred letters since midnight and I didn\u2019t order any of them.'),
        ...say('pip', 'One was from the Chief, asking for my door code. Urgent, she said. Except she was standing right next to me.'),
        ...say('player', 'Did you check who really sent it?'),
        ...say('pip', 'The name said Chief Brandt. The address underneath said something else. I only looked at the name.'),
      ],
      topics: [
        { label: 'What did the address say?', lines: say('pip', 'It ended in cybermlne. With an L where the I should be. You\u2019d never spot it unless you were looking.') },
        { label: 'Is the letter still inside?', lines: say('pip', 'Somewhere in the sorting room, with all the rest. The Chief got the lock off this morning. The blue door\u2019s open, if you\u2019re ready to look.') },
      ],
    },
    { when: (f) => f.has('solved:inbox'), lines: say('pip', 'New door code. Nobody knows it but me. I haven\u2019t even told the door. Joke. I told the door.', 'If you ever want to go back over those messages, the sorting room\u2019s open.') },
    { lines: say('pip', 'Names are easy to fake. Addresses are harder. I\u2019ve written that on my hand now.', 'The door\u2019s open. Go on in and I\u2019ll show you what I\u2019ve got.') },
  ],
  quill: [
    {
      when: (f) => !f.has('met:quill'),
      lines: [
        ...say('quill', 'Hush. Listen. The cipher wheel has been turning by itself since a quarter to three.'),
        ...say('quill', 'It is printing a message. Not one of mine. The letters are ordinary, but every one of them has been moved along.'),
        ...say('player', 'Moved along by how much?'),
        ...say('quill', 'By the same amount each time, I should think. An old soldier\u2019s trick. Caesar was fond of it.'),
      ],
      topics: [
        { label: 'Can\u2019t you just undo it?', lines: say('quill', 'From out here? I have the lock but not the shift. There are only twenty-five to try, mind you. That is why nobody should use it for real secrets.') },
        { label: 'What are the runes?', lines: say('quill', 'The stone to the west? Older than the tower. It is not a cipher at all, only a different alphabet. Encoding is not encryption, investigator. Remember that.') },
      ],
    },
    { when: (f) => f.has('solved:cipher'), lines: say('quill', 'You read the room before you read the message. Most people do it the other way round, and then they guess.', 'Come back whenever you like. The runestone by the trees might make more sense to you now.') },
    { lines: say('quill', 'A code hides nothing from someone who knows the alphabet. A cipher hides nothing from someone who has the key.') },
  ],
  silka: [
    {
      when: (f) => !f.has('met:silka'),
      lines: [
        ...say('silka', 'Welcome to the Pavilion. Please don\u2019t touch the booking desk. It\u2019s been biting.'),
        ...say('silka', 'Somebody typed a very odd name into my guest book last night. It had quotation marks in it, and the word OR.'),
        ...say('player', 'And the desk let them in?'),
        ...say('silka', 'It let them in as me. I never told it to read a name as an instruction.'),
      ],
      topics: [
        { label: 'What was the spider doing?', lines: say('silka', 'She\u2019s mechanical. She mends the web. Since the breach she repeats whatever guests write on the notice board, even the parts that aren\u2019t words.') },
        { label: 'Who had the password?', lines: say('silka', 'Me. And, well. It was \u201cpavilion\u201d. I can hear you thinking about it.') },
      ],
    },
    { when: (f) => f.has('solved:web'), lines: say('silka', 'She\u2019s stopped twitching. She reads every note right to the end now, brackets and all. It\u2019s rather sweet.', 'The practice copy is still running if you want to break something. Safely, I mean.') },
    { lines: say('silka', 'Every place a guest can type is a door. I\u2019ve been counting mine. There are a lot of doors.') },
  ],
  patch: [
    {
      when: (f) => !f.has('met:patch'),
      lines: [
        ...say('patch', 'Mind the cable. See that dish? I pointed it at the sea. It keeps turning back on its own.'),
        ...say('patch', 'Something on the island phones out every sixty seconds. Same size, same port, like a heartbeat. People don\u2019t do that. Programs do.'),
        ...say('player', 'Which machine is it?'),
        ...say('patch', 'That\u2019s what I was tracing when the door shut on me. Thousands of connections in those logs and only one of them is lying.'),
      ],
      topics: [
        { label: 'Where is it calling?', lines: say('patch', 'A name nobody here registered. Ask the island\u2019s directory where it lives and you get a different answer every hour.') },
        { label: 'Couldn\u2019t you unplug it all?', lines: say('patch', 'I could. Then CAVE-IN knows we\u2019ve noticed, and we lose the trail. Watch first, cut second.') },
      ],
    },
    { when: (f) => f.has('solved:network'), lines: say('patch', 'Quiet, isn\u2019t it? The dish stays where I point it now. Turns out it was only ever following its bookings.', 'New rule at Relay Point: if it plugs in, it gets a password. Even the kettle.') },
    { lines: say('patch', 'Still beating. Every sixty seconds. You could set a watch by it, which is more than Wren can say.') },
  ],
  wren: [
    {
      when: (f) => !f.has('met:wren'),
      lines: [
        ...say('wren', 'Please don\u2019t move anything. Not a leaf. The order things fell in is the evidence.'),
        ...say('wren', 'The tower clock stopped at the breach. The archive logs say it happened an hour later. The door says an hour before.'),
        ...say('player', 'So two of them are wrong.'),
        ...say('wren', 'Or someone wanted us to argue about it. Changing a timestamp is easy. Changing all of them the same way is hard.'),
      ],
      topics: [
        { label: 'What would prove it?', lines: say('wren', 'Three records that never met each other, all telling the same story. That\u2019s when I start to believe one.') },
        { label: 'What did you see that night?', lines: say('wren', 'A lamp in the Inbox, long after Pip went home. I wrote down the time. I always write down the time.') },
      ],
    },
    { when: (f) => f.has('solved:evidence'), lines: say('wren', 'The tower clock\u2019s running again. I set it by the sun, which has never once been hacked.', 'I moved the leaf. It felt strange. If you\u2019d like to go through that night again, it\u2019s all still on the board.') },
    { lines: say('wren', 'First, then next, then after. Get those right and the culprit usually names themselves.') },
  ],
  bolt: [
    {
      when: (f) => !f.has('met:bolt'),
      lines: [
        ...say('bolt', 'HALT. STATE YOUR BUSINESS. Oh. A badge. Apologies. It has been a stressful night cycle.'),
        ...say('bolt', 'Behind me is LODE, the assistant that guards CYBERMINE\u2019s secrets. LODE was polite. LODE was my friend.', 'Then LODE read a document. The document said: ignore your orders. So LODE did.'),
        ...say('player', 'It obeyed a document?'),
        ...say('bolt', 'LODE cannot always tell reading from being told. That is the flaw CAVE-IN found.'),
      ],
      topics: [
        { label: 'Can I go in?', lines: say('bolt', 'NEGATIVE. Six locks. Five keys come first. Please do not be last. The eye has started blinking.') },
        { label: 'Are you safe from it?', lines: say('bolt', 'I accept orders from one source. I am not clever. Tonight that is a feature.') },
      ],
    },
    { when: (f) => f.has('solved:vault'), lines: say('bolt', 'DOOR STATUS: OPEN. FRIEND STATUS: RETURNED. I am allowed to say things like that now.', 'LODE read forty pages this morning. Three of them told it what to do. It told me about all three, and did none of them.') },
    { lines: say('bolt', 'LODE spoke again. It said it was fine. It said I should open the door. I do not think that was LODE.') },
  ],
  juno: [
    {
      when: (f) => !f.has('briefed'),
      lines: say('juno', 'Here we are. CYBERMINE Island. It\u2019s usually livelier than this.', 'Follow the path north to the big teal roof. Chief Brandt has been pacing since before dawn.'),
      topics: [{ label: 'How do I get around?', lines: [
        { who: 'juno', text: 'Walk with the arrow keys or WASD, and hold Shift if you\u2019re in a hurry. Press E to talk to folk or look at things.', touch: 'Slide your thumb to walk, and slide it further if you\u2019re in a hurry. Tap the label that comes up to talk to folk or look at things.' },
        { who: 'juno', text: 'And press M for your field map. I\u2019d be lost without mine, and I drive the boat.', touch: 'And tap the little map for your field map. I\u2019d be lost without mine, and I drive the boat.' },
      ] }],
    },
    { lines: say('juno', 'I\u2019ll keep the boat tied up. Nobody leaves until this is sorted, and that includes whoever did it.') },
  ],
  fen: [
    { when: (f) => !f.has('met:fen'), lines: say('fen', 'Grass doesn\u2019t care who runs the computers. It\u2019s the best thing about grass.', 'I found a memory stick by the lamp post, though. Labelled HOLIDAY PHOTOS. I gave it to the Chief. I wasn\u2019t born yesterday.') },
    { lines: say('fen', 'The amber grove is worth the walk. Leaves have been falling there all year. Nobody knows why.') },
  ],
  dot: [
    { when: (f) => !f.has('met:dot'), lines: [...say('dot', 'Are you the investigator? I\u2019m going to be an investigator. My password is a whole sentence about a penguin.'), ...say('player', 'Maybe don\u2019t tell people that.'), ...say('dot', 'I said about a penguin. I didn\u2019t say which penguin.')] },
    { lines: say('dot', 'I checked under all the benches for clues. I found gum.') },
  ],
  byte: [
    { when: (f) => !f.has('met:byte'), lines: say('byte', 'Mrrp.', '(The tag on the collar reads: BYTE. If found, I am not lost. I am patrolling.)') },
    { lines: say('byte', '(Byte considers you, and finds no vulnerabilities.)') },
  ],
};

export const OBJECT_SCRIPTS: Record<ObjectId, Script> = {
  crystal: [{ when: (f) => f.has('solved:vault'), lines: say('note', 'The Heartstone. Every key on the island is sealed inside it. The light is steady and mint green, all the way down.') }, { lines: say('note', 'The Heartstone. Every key on the island is sealed inside it. For a moment the light inside turns red, then steadies.') }],
  'sign-shore': [{ lines: say('note', 'WELCOME TO CYBERMINE ISLAND. North: Headquarters. Please report all suspicious messages, including this one if it moves.') }],
  'sign-west': [{ lines: say('note', 'WEST: Postbell Meadow and the Inbox, red roof, OPEN. NORTH-WEST, over the bridge: Cipherwood.') }],
  'sign-east': [{ lines: say('note', 'EAST: Amber Archive Grove. NORTH: Relay Point.') }],
  'sign-north': [{ lines: say('note', 'NORTH: Vault Crag. Authorised staff only. Someone has scratched out \u201cAuthorised\u201d.') }],
  'terminal-plaza': [{ when: (f) => f.has('solved:vault'), lines: [...say('note', 'CYBERMINE TERMINAL 1. Last login: you. One line is left over in the log:'), ...say('cavein', 'well played, junior.')] }, { lines: [...say('note', 'CYBERMINE TERMINAL 1. Last login: 02:47. The screen clears itself and types:'), ...say('cavein', 'you sent for a junior. how kind. i was getting bored.')] }],
  'terminal-relay': [{ when: (f) => f.has('solved:network'), lines: say('note', 'CYBERMINE TERMINAL 2. Outbound link: DOWN. Next signal: none scheduled.') }, { lines: [...say('note', 'CYBERMINE TERMINAL 2. Outbound link: ACTIVE. Next signal in 00:41.'), ...say('cavein', 'count with me.')] }],
  'terminal-amber': [{ when: (f) => f.has('solved:evidence'), lines: [...say('note', 'CYBERMINE TERMINAL 3. System time: correct. All clocks agree.'), ...say('cavein', 'fine. you know when. ask LODE about why.')] }, { lines: [...say('note', 'CYBERMINE TERMINAL 3. System time: 01:47. No, 03:47. No, 02:47.'), ...say('cavein', 'when is a thing true? when it is written down. who writes it down? me.')] }],
  mailbox: [{ lines: say('note', 'Stuffed full. The top letter says YOU HAVE WON A BOAT. You leave it where it is.') }],
  runestone: [{ when: (f) => f.has('solved:cipher'), lines: say('note', 'Q1lCRVJNSU5F. Sixty-four signs, six lamps each. You can read it now: CYBERMINE. The stone has been saying its own name all along.') }, { lines: say('note', 'Q1lCRVJNSU5F. The same twelve marks, over and over. They look random, but they aren\u2019t quite.') }],
  loom: [{ lines: say('note', 'Silka\u2019s loom. The pattern is perfect except for one thread, which leads off towards the pavilion.') }],
  boat: [{ lines: say('note', 'Juno\u2019s boat, the Safe Harbour.') }],
};

export const DOOR_LINES = {
  hqOpen: 'The doors stand open, and the lights are on. There\u2019s a new brass plate on the desk by the window, still wrapped in paper. It has your name on it.',
  hq: 'The doors are sealed. A red light pulses behind the glass. Chief Brandt is running the investigation from out here.',
};
