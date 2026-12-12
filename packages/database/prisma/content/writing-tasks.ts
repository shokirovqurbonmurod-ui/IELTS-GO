import type { CefrLevel, WritingChart, WritingKind } from '@ea/shared';

/**
 * Original IELTS GO writing tasks (written in-house, not taken from any test book).
 * Chart data in Task 1 prompts describes imaginary places and is invented for practice.
 */
export interface WritingTaskDef {
  title: string;
  prompt: string;
  kind: WritingKind;
  level: CefrLevel;
  minWords: number;
  timeLimitMin: number | null;
  tips: string[];
  chart?: WritingChart;
}

export const WRITING_TASKS: WritingTaskDef[] = [
  // Sentences and paragraphs
  { title: 'Five sentences about me', kind: 'SENTENCE', level: 'A1', minWords: 25, timeLimitMin: 10,
    prompt: 'Write five sentences about yourself: your name, age, city, job or school, and one thing you like.',
    tips: ['Start every sentence with a capital letter and finish with a full stop.', 'Use "I am", "I live in", "I like".'] },
  { title: 'My favourite food', kind: 'SENTENCE', level: 'A1', minWords: 30, timeLimitMin: 10,
    prompt: 'Write about your favourite food. What is it? When do you eat it? Who makes it? Why do you like it?',
    tips: ['Answer every question in one sentence.', 'Use "because" once.'] },
  { title: 'A day off', kind: 'PARAGRAPH', level: 'A2', minWords: 60, timeLimitMin: 15,
    prompt: 'Write a paragraph about your last day off. Where did you go, what did you do and how did you feel?',
    tips: ['Use the past simple: went, saw, ate, was.', 'Use time words: first, then, after that, in the evening.'] },
  { title: 'My best friend', kind: 'PARAGRAPH', level: 'A2', minWords: 60, timeLimitMin: 15,
    prompt: 'Describe your best friend. How did you meet? What does he or she look like? Why are you good friends?',
    tips: ['Use adjectives for character: kind, funny, honest.', 'Give one short story as an example.'] },
  { title: 'My dream job', kind: 'PARAGRAPH', level: 'B1', minWords: 100, timeLimitMin: 20,
    prompt: 'Write a paragraph about the job you would like to have in ten years. What would you do every day, and why does it suit you?',
    tips: ['Use "would" and "I\'d like to".', 'Start with a topic sentence, then give two reasons with examples.'] },

  // Emails
  { title: 'Email to a friend: a weekend plan', kind: 'EMAIL', level: 'A2', minWords: 70, timeLimitMin: 15,
    prompt: 'Write an email to your friend Aziz. Invite him to spend Saturday with you. Say where you want to go, what you can do there and what time to meet.',
    tips: ['Open with "Hi Aziz," and close with "See you soon," and your name.', 'Use "Let\'s…", "How about…?", "We can…".'] },
  { title: 'Email to a language school', kind: 'EMAIL', level: 'B1', minWords: 120, timeLimitMin: 20,
    prompt: 'You want to join an evening English course. Write an email to the school. Introduce yourself, say why you want to study, and ask about the timetable, the price and the level test.',
    tips: ['Use a polite, semi-formal tone: "Dear Sir or Madam," … "Kind regards,".', 'Put each question in its own short paragraph.'] },
  { title: 'Complaint about an online order', kind: 'EMAIL', level: 'B2', minWords: 150, timeLimitMin: 20,
    prompt: 'You ordered headphones online. They arrived late and one side does not work. Write to the shop: explain what happened, describe the problem and say what you want them to do.',
    tips: ['Stay polite but firm.', 'Give dates and details; end with a clear request (refund or replacement).'] },

  // Essays
  { title: 'Living in a city or a village', kind: 'ESSAY', level: 'B1', minWords: 150, timeLimitMin: 30,
    prompt: 'Is it better to grow up in a big city or in a village? Write an essay giving advantages of both and your own opinion.',
    tips: ['Four paragraphs: introduction, city, village, conclusion.', 'Use "On the one hand… On the other hand…".'] },
  { title: 'Should homework be banned?', kind: 'ESSAY', level: 'B2', minWords: 200, timeLimitMin: 35,
    prompt: 'Some people think schoolchildren should not get any homework. Write an essay saying whether you agree or disagree, with reasons and examples.',
    tips: ['State your opinion clearly in the introduction and again in the conclusion.', 'One main idea per body paragraph, supported by an example.'] },

  // IELTS Task 1
  { title: 'Task 1 · Library visitors', kind: 'IELTS_TASK1', level: 'B2', minWords: 150, timeLimitMin: 20,
    prompt: 'The bar chart shows the number of visitors to three libraries in the imaginary town of Westbrook in 2010, 2015 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    tips: ['Write an overview: the biggest trend in one or two sentences.', 'Do not give your opinion; describe and compare numbers.', 'Use "rose", "fell", "remained stable", "the highest".'],
    chart: { type: 'bar', title: 'Visitors to Westbrook libraries', unit: 'thousand visitors per year', labels: ['2010', '2015', '2020'],
      series: [{ name: 'Central Library', values: [120, 95, 70] }, { name: 'University Library', values: [80, 90, 110] }, { name: 'Children\'s Library', values: [30, 45, 50] }] } },
  { title: 'Task 1 · Ways to travel to work', kind: 'IELTS_TASK1', level: 'B2', minWords: 150, timeLimitMin: 20,
    prompt: 'The line graph shows how workers in the imaginary city of Lakeside travelled to work between 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    tips: ['Group similar trends together.', 'Mention the start and end figures and any crossing points.'],
    chart: { type: 'line', title: 'How Lakeside workers travel to work', unit: '% of workers', labels: ['2000', '2005', '2010', '2015', '2020'],
      series: [{ name: 'Car', values: [55, 58, 52, 45, 38] }, { name: 'Bus', values: [30, 26, 25, 24, 22] }, { name: 'Bicycle', values: [5, 6, 10, 16, 24] }, { name: 'Walking', values: [10, 10, 13, 15, 16] }] } },
  { title: 'Task 1 · Household spending', kind: 'IELTS_TASK1', level: 'C1', minWords: 150, timeLimitMin: 20,
    prompt: 'The table shows the average share of monthly household spending in the imaginary country of Norland in 1995 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    tips: ['Choose the biggest changes; you do not have to mention every number.', 'Use "accounted for", "a third of", "doubled".'],
    chart: { type: 'table', title: 'Household spending in Norland', unit: '% of monthly spending', labels: ['Food', 'Housing', 'Transport', 'Leisure', 'Communication', 'Other'],
      series: [{ name: '1995', values: [34, 22, 12, 8, 2, 22] }, { name: '2020', values: [21, 30, 14, 13, 7, 15] }] } },
  { title: 'Task 1 · Energy sources', kind: 'IELTS_TASK1', level: 'C1', minWords: 150, timeLimitMin: 20,
    prompt: 'The pie charts show where the electricity of the imaginary island of Calder came from in 2005 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    tips: ['Compare the two years source by source.', 'Use "rose from … to …", "made up", "the largest share".'],
    chart: { type: 'pie', title: 'Electricity sources on Calder', unit: '%', labels: ['Gas', 'Coal', 'Wind', 'Solar', 'Hydro'],
      series: [{ name: '2005', values: [40, 35, 10, 2, 13] }, { name: '2025', values: [30, 10, 28, 20, 12] }] } },

  // IELTS Task 2
  { title: 'Task 2 · Working from home', kind: 'IELTS_TASK2', level: 'B2', minWords: 250, timeLimitMin: 40,
    prompt: 'More and more people now work from home for at least part of the week. Do the advantages of this trend outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience.',
    tips: ['Answer the exact question: do the advantages OUTWEIGH the disadvantages?', 'Plan for 5 minutes: introduction, two body paragraphs, conclusion.'] },
  { title: 'Task 2 · Learning foreign languages early', kind: 'IELTS_TASK2', level: 'B2', minWords: 250, timeLimitMin: 40,
    prompt: 'Some people believe children should start learning a foreign language at primary school, while others think it is better to begin in secondary school. Discuss both views and give your own opinion.',
    tips: ['Give each view its own paragraph.', 'Your opinion must be clear in the introduction and conclusion.'] },
  { title: 'Task 2 · Tourism and local culture', kind: 'IELTS_TASK2', level: 'C1', minWords: 250, timeLimitMin: 40,
    prompt: 'International tourism brings money to many places, but some people say it damages local culture and the environment. What problems can tourism cause, and what can be done to solve them?',
    tips: ['Problem–solution structure: one paragraph of problems, one of matching solutions.', 'Support ideas with specific examples.'] },
  { title: 'Task 2 · Technology and friendship', kind: 'IELTS_TASK2', level: 'C1', minWords: 250, timeLimitMin: 40,
    prompt: 'Social media makes it easier to stay in touch, yet many people feel lonelier than before. Why is this the case, and is it a positive or negative development overall?',
    tips: ['This is a two-part question: answer both parts.', 'Avoid memorised phrases; use precise, natural vocabulary.'] },
];
