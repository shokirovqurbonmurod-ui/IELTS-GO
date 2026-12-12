import type { CefrLevel } from '@ea/shared';

/** Original IELTS GO speaking prompts (written in-house, not taken from any test book). */
export interface SpeakingTaskDef {
  title: string;
  prompt: string;
  level: CefrLevel;
  ieltsPart: 1 | 2 | 3 | null;
  cueCard?: string[];
  prepSeconds: number;
  speakSeconds: number;
}

export const SPEAKING_TASKS: SpeakingTaskDef[] = [
  // General speaking by level
  { title: 'Introduce yourself', prompt: 'Say your name, where you are from, how old you are and what you do. Then say one thing you like.', level: 'A1', ieltsPart: null, prepSeconds: 15, speakSeconds: 45 },
  { title: 'My family', prompt: 'Talk about your family. Who are they? What do they do? What do you like doing together?', level: 'A1', ieltsPart: null, prepSeconds: 20, speakSeconds: 60 },
  { title: 'My day', prompt: 'Describe a usual day. What time do you get up? What do you do in the morning, afternoon and evening?', level: 'A1', ieltsPart: null, prepSeconds: 20, speakSeconds: 60 },
  { title: 'My home town', prompt: 'Describe your town or city. What is there? What do you like about it, and what don\'t you like?', level: 'A2', ieltsPart: null, prepSeconds: 30, speakSeconds: 75 },
  { title: 'Last weekend', prompt: 'Tell me about last weekend. Where did you go, who were you with and what did you do?', level: 'A2', ieltsPart: null, prepSeconds: 30, speakSeconds: 75 },
  { title: 'Plans for the summer', prompt: 'What are you going to do this summer? Talk about your plans and say why.', level: 'A2', ieltsPart: null, prepSeconds: 30, speakSeconds: 75 },
  { title: 'A useful skill', prompt: 'Talk about a skill you learned (for example cooking, driving or coding). How did you learn it, and how does it help you?', level: 'B1', ieltsPart: null, prepSeconds: 45, speakSeconds: 90 },
  { title: 'Online or classroom learning?', prompt: 'Compare studying online and studying in a classroom. Which do you prefer and why? Give examples.', level: 'B1', ieltsPart: null, prepSeconds: 45, speakSeconds: 90 },
  { title: 'Technology and young people', prompt: 'Do smartphones help or harm teenagers? Give your opinion with reasons and an example.', level: 'B2', ieltsPart: null, prepSeconds: 60, speakSeconds: 120 },
  // IELTS Part 1
  { title: 'Part 1 · Home and accommodation', prompt: 'Do you live in a house or a flat? What do you like most about it? Would you like to move somewhere else in the future? Why?', level: 'B1', ieltsPart: 1, prepSeconds: 0, speakSeconds: 90 },
  { title: 'Part 1 · Work or studies', prompt: 'Do you work or are you a student? Why did you choose this? What do you find most difficult about it?', level: 'B1', ieltsPart: 1, prepSeconds: 0, speakSeconds: 90 },
  { title: 'Part 1 · Free time', prompt: 'What do you usually do in your free time? Has this changed since you were a child? Do you prefer spending free time alone or with others?', level: 'B1', ieltsPart: 1, prepSeconds: 0, speakSeconds: 90 },
  { title: 'Part 1 · Food', prompt: 'What is your favourite meal? Do you cook at home? Is there any food you didn\'t like as a child but enjoy now?', level: 'B1', ieltsPart: 1, prepSeconds: 0, speakSeconds: 90 },
  // IELTS Part 2 (1 minute to prepare, up to 2 minutes to speak)
  { title: 'Part 2 · A place you enjoyed visiting', prompt: 'Describe a place you visited that you really enjoyed.', level: 'B2', ieltsPart: 2, cueCard: ['where it was', 'when you went there and who with', 'what you did there', 'and explain why you enjoyed it so much'], prepSeconds: 60, speakSeconds: 120 },
  { title: 'Part 2 · A person who helped you', prompt: 'Describe a person who helped you to achieve something.', level: 'B2', ieltsPart: 2, cueCard: ['who this person is', 'what you wanted to achieve', 'how they helped you', 'and explain how you felt about their help'], prepSeconds: 60, speakSeconds: 120 },
  { title: 'Part 2 · A celebration', prompt: 'Describe a family celebration you remember well.', level: 'B2', ieltsPart: 2, cueCard: ['what the celebration was', 'where and when it happened', 'what people did', 'and explain why you remember it'], prepSeconds: 60, speakSeconds: 120 },
  // IELTS Part 3
  { title: 'Part 3 · Tourism', prompt: 'How has tourism changed in your country in recent years? What are the benefits and the problems of international tourism for local people?', level: 'C1', ieltsPart: 3, prepSeconds: 0, speakSeconds: 150 },
  { title: 'Part 3 · Education', prompt: 'Should schools teach practical life skills, such as managing money? Who is more responsible for a child\'s education: parents or teachers?', level: 'C1', ieltsPart: 3, prepSeconds: 0, speakSeconds: 150 },
];
