/**
 * IELTS GO placement test, version 1 — ORIGINAL items written for this platform
 * (not copied from any publisher). 8 items per CEFR level; each attempt draws 6.
 * Items are immutable once published: fix a mistake by adding a new key and
 * archiving the old one, so past answers stay reviewable.
 */
import type { CefrLevel } from '@ea/shared';

export interface PlacementItem {
  key: string;
  level: CefrLevel;
  skill: 'GRAMMAR' | 'VOCABULARY' | 'READING';
  prompt: string;
  passage?: string;
  options: [string, string, string, string];
  /** Index of the correct option. */
  answer: 0 | 1 | 2 | 3;
  explanation: string;
}

export const PLACEMENT_V1: PlacementItem[] = [
  // ---------------- A1 ----------------
  { key: 'a1-01', level: 'A1', skill: 'GRAMMAR', prompt: 'My sister ___ a doctor.', options: ['are', 'is', 'am', 'be'], answer: 1, explanation: 'Third person singular of "to be" is "is".' },
  { key: 'a1-02', level: 'A1', skill: 'GRAMMAR', prompt: '___ you like coffee?', options: ['Does', 'Are', 'Do', 'Is'], answer: 2, explanation: 'Present simple questions with "you" use "Do".' },
  { key: 'a1-03', level: 'A1', skill: 'GRAMMAR', prompt: 'There ___ two apples on the table.', options: ['is', 'be', 'am', 'are'], answer: 3, explanation: '"There are" is used with plural nouns.' },
  { key: 'a1-04', level: 'A1', skill: 'GRAMMAR', prompt: 'I get up ___ 7 o\'clock.', options: ['at', 'in', 'on', 'to'], answer: 0, explanation: 'We use "at" with clock times.' },
  { key: 'a1-05', level: 'A1', skill: 'GRAMMAR', prompt: 'This is Tom. ___ car is red.', options: ['He', 'Him', 'His', "He's"], answer: 2, explanation: '"His" is the possessive adjective for "he".' },
  { key: 'a1-06', level: 'A1', skill: 'VOCABULARY', prompt: 'The opposite of "hot" is ___.', options: ['big', 'cold', 'old', 'tall'], answer: 1, explanation: '"Cold" is the opposite of "hot".' },
  { key: 'a1-07', level: 'A1', skill: 'GRAMMAR', prompt: 'She ___ to school every day.', options: ['goes', 'go', 'going', 'is go'], answer: 0, explanation: 'Present simple with he/she/it adds -es to "go".' },
  { key: 'a1-08', level: 'A1', skill: 'GRAMMAR', prompt: 'I ___ like fish. It\'s horrible!', options: ["doesn't", 'not', 'am not', "don't"], answer: 3, explanation: 'Negative present simple with "I" uses "don\'t".' },

  // ---------------- A2 ----------------
  { key: 'a2-01', level: 'A2', skill: 'GRAMMAR', prompt: 'I ___ to London last summer.', options: ['go', 'went', 'have gone', 'was go'], answer: 1, explanation: '"Last summer" is a finished time, so we use the past simple.' },
  { key: 'a2-02', level: 'A2', skill: 'GRAMMAR', prompt: "She's ___ than her brother.", options: ['more tall', 'tallest', 'taller', 'tall'], answer: 2, explanation: 'Short adjectives form the comparative with -er.' },
  { key: 'a2-03', level: 'A2', skill: 'GRAMMAR', prompt: 'We ___ dinner when the phone rang.', options: ['were having', 'had', 'are having', 'have'], answer: 0, explanation: 'Past continuous for an action in progress when another happened.' },
  { key: 'a2-04', level: 'A2', skill: 'GRAMMAR', prompt: 'You ___ wear a seatbelt in the car. It\'s the law.', options: ['may', 'could', 'would', 'must'], answer: 3, explanation: '"Must" expresses obligation.' },
  { key: 'a2-05', level: 'A2', skill: 'GRAMMAR', prompt: 'How ___ sugar do you want?', options: ['much', 'many', 'lot', 'few'], answer: 0, explanation: '"Sugar" is uncountable, so we use "how much".' },
  { key: 'a2-06', level: 'A2', skill: 'GRAMMAR', prompt: "I've lived here ___ 2015.", options: ['for', 'from', 'since', 'ago'], answer: 2, explanation: '"Since" + a point in time with the present perfect.' },
  { key: 'a2-07', level: 'A2', skill: 'VOCABULARY', prompt: "I'm going to ___ a photo of the sea.", options: ['make', 'take', 'do', 'have'], answer: 1, explanation: 'The collocation is "take a photo".' },
  {
    key: 'a2-08', level: 'A2', skill: 'READING',
    passage: "Hi Ana, I can't meet you on Saturday morning because I have a piano lesson. Can we meet at 3 pm instead? — Leila",
    prompt: 'Why does Leila write to Ana?',
    options: ['To cancel the meeting completely', 'To invite Ana to a piano lesson', 'To ask about the piano', 'To change the meeting time'],
    answer: 3, explanation: 'She suggests meeting at 3 pm instead of in the morning.',
  },

  // ---------------- B1 ----------------
  { key: 'b1-01', level: 'B1', skill: 'GRAMMAR', prompt: 'If it rains tomorrow, we ___ at home.', options: ['will stay', 'stay', 'would stay', 'stayed'], answer: 0, explanation: 'First conditional: if + present, will + infinitive.' },
  { key: 'b1-02', level: 'B1', skill: 'GRAMMAR', prompt: 'The bridge ___ in 1890.', options: ['built', 'has built', 'was built', 'is building'], answer: 2, explanation: 'Past simple passive: was/were + past participle.' },
  { key: 'b1-03', level: 'B1', skill: 'GRAMMAR', prompt: "I'm not used to ___ up so early.", options: ['get', 'getting', 'got', 'be getting'], answer: 1, explanation: '"Be used to" is followed by the -ing form.' },
  { key: 'b1-04', level: 'B1', skill: 'GRAMMAR', prompt: 'She asked me where ___.', options: ['did I live', 'do I live', 'I do live', 'I lived'], answer: 3, explanation: 'Reported questions use statement word order and shift the tense back.' },
  { key: 'b1-05', level: 'B1', skill: 'GRAMMAR', prompt: 'This is the man ___ car was stolen.', options: ['whose', 'who', 'which', 'that'], answer: 0, explanation: '"Whose" shows possession in a relative clause.' },
  { key: 'b1-06', level: 'B1', skill: 'VOCABULARY', prompt: "Can you ___ after my cat while I'm away?", options: ['take', 'care', 'look', 'watch'], answer: 2, explanation: '"Look after" means to take care of.' },
  { key: 'b1-07', level: 'B1', skill: 'GRAMMAR', prompt: "I ___ my keys. I can't find them anywhere.", options: ['lost', 'had lost', 'was losing', 'have lost'], answer: 3, explanation: 'Present perfect for a past action with a result now.' },
  {
    key: 'b1-08', level: 'B1', skill: 'READING',
    passage: 'Many people think that working from home saves time. However, a recent survey found that remote workers often work longer hours, because the line between work and personal life becomes less clear.',
    prompt: 'According to the text, remote workers often…',
    options: ['save a lot of time', 'work more hours', 'prefer working in an office', 'keep work and life clearly separate'],
    answer: 1, explanation: 'The survey found they "often work longer hours".',
  },

  // ---------------- B2 ----------------
  { key: 'b2-01', level: 'B2', skill: 'GRAMMAR', prompt: 'If I ___ about the traffic, I would have left earlier.', options: ['knew', 'have known', 'had known', 'would know'], answer: 2, explanation: 'Third conditional: if + past perfect, would have + past participle.' },
  { key: 'b2-02', level: 'B2', skill: 'GRAMMAR', prompt: 'By the time we arrived, the film ___.', options: ['had already started', 'already started', 'has already started', 'was already starting'], answer: 0, explanation: 'Past perfect for an action completed before another past action.' },
  { key: 'b2-03', level: 'B2', skill: 'GRAMMAR', prompt: 'She denied ___ the money.', options: ['to take', 'take', 'that take', 'taking'], answer: 3, explanation: '"Deny" is followed by the -ing form.' },
  { key: 'b2-04', level: 'B2', skill: 'GRAMMAR', prompt: 'Hardly ___ the house when it started to rain.', options: ['I had left', 'had I left', 'I left', 'did I leave'], answer: 1, explanation: 'After "Hardly" at the start, we invert: had + subject + past participle.' },
  { key: 'b2-05', level: 'B2', skill: 'VOCABULARY', prompt: 'The new policy had a significant ___ on small businesses.', options: ['affect', 'effort', 'impact', 'reason'], answer: 2, explanation: '"Have an impact on" is the correct collocation; "affect" is a verb.' },
  { key: 'b2-06', level: 'B2', skill: 'GRAMMAR', prompt: "You ___ have told me earlier! Now it's too late.", options: ['should', 'must', 'would', 'can'], answer: 0, explanation: '"Should have" + past participle criticises a past action.' },
  { key: 'b2-07', level: 'B2', skill: 'GRAMMAR', prompt: "It's high time we ___ a decision.", options: ['make', 'will make', 'have made', 'made'], answer: 3, explanation: '"It\'s high time" is followed by the past simple.' },
  {
    key: 'b2-08', level: 'B2', skill: 'READING',
    passage: "Although the museum's new wing was praised by architects, visitor numbers fell in its first year. Critics argued that the high ticket prices, rather than the design, discouraged families from coming.",
    prompt: 'What do critics blame for the fall in visitors?',
    options: ['The design of the new wing', 'The cost of tickets', 'The opinion of architects', "Families' lack of interest in art"],
    answer: 1, explanation: 'Critics blamed "the high ticket prices, rather than the design".',
  },

  // ---------------- C1 ----------------
  { key: 'c1-01', level: 'C1', skill: 'GRAMMAR', prompt: 'Not until the results were published ___ how serious the problem was.', options: ['we realised', 'did we realise', 'we did realise', 'had realised we'], answer: 1, explanation: '"Not until…" at the start of a sentence causes inversion in the main clause.' },
  { key: 'c1-02', level: 'C1', skill: 'GRAMMAR', prompt: '___ for your help, I would have missed the deadline.', options: ['Had it not been', 'Were it not', 'If it was not', 'Unless it had been'], answer: 0, explanation: 'Inverted third conditional: "Had it not been for…" + would have.' },
  { key: 'c1-03', level: 'C1', skill: 'VOCABULARY', prompt: 'The proposal was rejected on the ___ that it was too expensive.', options: ['reason', 'cause', 'purpose', 'grounds'], answer: 3, explanation: 'The fixed phrase is "on the grounds that".' },
  { key: 'c1-04', level: 'C1', skill: 'VOCABULARY', prompt: "The minister's comments ___ a storm of criticism.", options: ['sparked', 'lit', 'fired', 'burned'], answer: 0, explanation: '"Spark criticism / a storm of criticism" is the natural collocation.' },
  { key: 'c1-05', level: 'C1', skill: 'GRAMMAR', prompt: "I'd rather you ___ anyone about this.", options: ["don't tell", "won't tell", "didn't tell", 'not tell'], answer: 2, explanation: '"Would rather" + another subject takes the past simple.' },
  { key: 'c1-06', level: 'C1', skill: 'GRAMMAR', prompt: "The company's profits have risen ___ the economic downturn.", options: ['although', 'despite', 'in spite', 'even though'], answer: 1, explanation: '"Despite" is followed by a noun phrase; "in spite" needs "of".' },
  { key: 'c1-07', level: 'C1', skill: 'VOCABULARY', prompt: 'Her argument was so ___ that nobody could find a flaw in it.', options: ['waterlogged', 'watery', 'water-resistant', 'watertight'], answer: 3, explanation: 'A "watertight" argument has no weaknesses.' },
  {
    key: 'c1-08', level: 'C1', skill: 'READING',
    passage: "The author contends that the 'digital detox' movement, for all its good intentions, misdiagnoses the problem: it is not the devices themselves but the business models behind many apps, designed to maximise attention, that undermine wellbeing.",
    prompt: "What is the author's main point?",
    options: ['People should stop using digital devices', 'The digital detox movement has no good intentions', 'Apps designed to capture attention are the real problem', 'Devices improve wellbeing if used carefully'],
    answer: 2, explanation: 'The author blames "the business models behind many apps, designed to maximise attention".',
  },
];
