import type { CefrLevel } from '@ea/shared';
import type { SeedQuestion } from './a1-course';
import { gap, mc, tf } from './helpers';

/**
 * Original IELTS GO reading passages and listening scripts (written in-house; people and places are invented).
 * Listening is played by the browser's speech engine from the script, so no recordings are needed.
 */
export interface ReadingDef {
  slug: string;
  title: string;
  level: CefrLevel;
  ielts: boolean;
  minutes: number;
  body: string;
  questions: SeedQuestion[];
}
export interface ListeningDef {
  slug: string;
  title: string;
  level: CefrLevel;
  ielts: boolean;
  /** null = replay freely; a number = plays allowed (exam-style). */
  maxPlays: number | null;
  /** "Speaker: line" per line. */
  script: string;
  questions: SeedQuestion[];
}

export const READINGS: ReadingDef[] = [
  {
    slug: 'a-new-neighbour', title: 'A new neighbour', level: 'A1', ielts: false, minutes: 8,
    body: `My name is Laylo. I live in a small flat on the third floor. Last month a new neighbour moved into the flat next to mine. Her name is Mrs Karimova and she is seventy years old.

Mrs Karimova has a cat called Pista. The cat is white and very friendly. Every morning it sits by my door and waits for me.

Mrs Karimova is a retired teacher. She taught maths for forty years. Now she grows tomatoes and flowers on her balcony. On Sundays she makes plov and always gives me a plate. I help her with her shopping on Saturdays because the shop is far and her bags are heavy.

I am happy she is my neighbour.`,
    questions: [
      mc('Where does Laylo live?', ['In a house', 'In a flat', 'In a hotel'], 1),
      mc('How old is Mrs Karimova?', ['Forty', 'Sixty', 'Seventy'], 2),
      gap('The cat\'s name is ___.', ['Pista']),
      tf('Mrs Karimova was a maths teacher.', 'True'),
      tf('The cat is black.', 'False'),
      tf('Mrs Karimova has two children.', 'Not given'),
      mc('When does Laylo help with the shopping?', ['On Saturdays', 'On Sundays', 'Every morning'], 0),
    ],
  },
  {
    slug: 'the-school-trip', title: 'The school trip', level: 'A1', ielts: false, minutes: 8,
    body: `On Friday, class 6B went on a trip to the zoo. The bus left the school at eight o'clock. The trip took one hour.

At the zoo, the children saw lions, monkeys and a big brown bear. Their favourite animal was the elephant. It was very tall and it ate a lot of apples.

At twelve o'clock they had lunch in the park near the zoo. Most children brought sandwiches. Timur forgot his lunch, so his friend Bobur gave him half of his sandwich.

In the afternoon it started to rain, so they went to the reptile house. They saw snakes and a small crocodile. The bus came back to school at four o'clock. Everyone was tired but happy.`,
    questions: [
      gap('The bus left the school at ___ o\'clock.', ['eight', '8']),
      mc('Which animal did the children like most?', ['The bear', 'The elephant', 'The lion'], 1),
      tf('The children had lunch in a park.', 'True'),
      tf('Timur gave Bobur his sandwich.', 'False'),
      mc('Why did they go to the reptile house?', ['It was cold', 'It was raining', 'The teacher was tired'], 1),
      gap('They came back to school at ___ o\'clock.', ['four', '4']),
    ],
  },
  {
    slug: 'a-weekend-in-bukhara', title: 'A weekend in Bukhara', level: 'A2', ielts: false, minutes: 10,
    body: `Last spring, Sardor and his sister Nodira spent a weekend in Bukhara. They took the fast train from Tashkent early on Saturday morning, and the journey took about four hours.

Their hotel was a traditional house with a small garden in the middle. The owner, an old man called Rustam aka, made them green tea and told them stories about the city.

On Saturday afternoon they walked around the old town. They visited a market where people sold carpets, spices and handmade knives. Nodira bought a blue scarf, but Sardor didn't buy anything because everything was too expensive for him.

In the evening they watched a dance show in an old madrasa. Nodira loved the music, but Sardor fell asleep in the middle of it!

On Sunday they climbed a tower to see the whole city from above. They took the train back home in the evening. Sardor says he wants to visit Khiva next year.`,
    questions: [
      mc('How did they travel to Bukhara?', ['By car', 'By plane', 'By train'], 2),
      gap('The journey took about ___ hours.', ['four', '4']),
      tf('Their hotel had a garden.', 'True'),
      tf('Sardor bought a knife at the market.', 'False'),
      mc('What happened during the dance show?', ['Nodira left early', 'Sardor fell asleep', 'The music stopped'], 1),
      tf('Rustam aka used to be a teacher.', 'Not given'),
      gap('Next year Sardor wants to visit ___.', ['Khiva']),
    ],
  },
  {
    slug: 'the-cafe-that-uses-no-plastic', title: 'The café that uses no plastic', level: 'A2', ielts: false, minutes: 10,
    body: `Malika opened her small café in Samarkand three years ago. From the first day, she decided not to use any plastic.

Instead of plastic cups, she uses glass or paper ones. Customers who bring their own cup get a ten per cent discount. Straws are made of paper, and food for takeaway goes into boxes made from old cardboard.

At first, it was difficult. Paper cups cost almost twice as much as plastic ones, and some customers complained that the paper straws got soft too quickly. "In the first year I nearly closed the café," Malika says.

But slowly, things changed. Students from the nearby university started coming every day, and many of them brought their own cups. A local newspaper wrote an article about the café, and now tourists come too.

Today the café has six workers. Malika is planning to open a second café next year, and she wants to start selling cups made by local artists.`,
    questions: [
      mc('When did Malika open her café?', ['One year ago', 'Three years ago', 'Six years ago'], 1),
      gap('Customers with their own cup get a ___ per cent discount.', ['ten', '10']),
      tf('Paper cups are cheaper than plastic cups.', 'False'),
      tf('Some customers did not like the paper straws.', 'True'),
      mc('Who helped the café become popular first?', ['Tourists', 'University students', 'Local artists'], 1),
      tf('The newspaper article was on the front page.', 'Not given'),
      gap('The café now has ___ workers.', ['six', '6']),
    ],
  },
  {
    slug: 'why-we-forget', title: 'Why we forget', level: 'B1', ielts: false, minutes: 12,
    body: `Have you ever walked into a room and completely forgotten why you went there? You are not alone. Scientists say that forgetting is not always a sign of a bad memory. In fact, it can be useful.

Our brains receive a huge amount of information every day. If we remembered everything — every car we saw, every word we heard — it would be very hard to find the information we really need. Forgetting helps the brain to clear away details that are not important.

One reason we forget is that we never stored the information properly in the first place. If you are tired, stressed or thinking about something else, your brain may not pay enough attention. This is why students who study while looking at their phones often remember less.

Another reason is time. In the nineteenth century, a German researcher tested his own memory by learning lists of nonsense words. He found that people forget most new information within the first day, unless they review it.

The good news is that there are simple ways to remember more. Reviewing new words after one day, then after a week, and then after a month helps them stay in long-term memory. Sleep is also important: during sleep, the brain organises what we have learned during the day.`,
    questions: [
      mc('According to the writer, forgetting can be…', ['dangerous', 'useful', 'rare'], 1),
      tf('The brain can easily find information even if it remembers everything.', 'False'),
      tf('Students who study with their phones nearby often remember less.', 'True'),
      mc('The German researcher tested…', ['his students', 'his own memory', 'children'], 1),
      gap('People forget most new information within the first ___.', ['day']),
      tf('The researcher\'s experiment took ten years.', 'Not given'),
      mc('What does the brain do during sleep?', ['It deletes all new words', 'It organises what we learned', 'It stops working'], 1),
      gap('The writer suggests reviewing after a day, a week and a ___.', ['month']),
    ],
  },
  {
    slug: 'the-four-day-week', title: 'The four-day week', level: 'B1', ielts: false, minutes: 12,
    body: `A software company in an imaginary city called Riverton recently tried something unusual: for six months, its 120 workers worked only four days a week, but they were paid the same salary.

The managers were worried at first. They thought the company would produce less and customers would be unhappy. However, the results surprised everyone. The amount of work finished stayed almost the same, and the number of days workers took off sick fell by a third.

Workers said they used their extra day for family, sport and hobbies. "I finally have time to take my daughter to swimming lessons," said one programmer. Many also said they felt less tired on Monday mornings.

Not everything was perfect. The customer support team found it difficult, because customers still called on Fridays. The company solved this by letting the team choose different days off, so that someone was always available.

After the trial, the company decided to keep the four-day week. Other companies in the city are now watching closely, but some business owners think the idea would not work in shops, hospitals or factories.`,
    questions: [
      gap('The trial lasted ___ months.', ['six', '6']),
      tf('Workers earned less money during the trial.', 'False'),
      mc('What happened to sick days?', ['They doubled', 'They fell by a third', 'They stayed the same'], 1),
      tf('The programmer used the extra day to learn to swim.', 'False'),
      mc('Which team had problems?', ['Customer support', 'Programmers', 'Managers'], 0),
      tf('The company will continue the four-day week.', 'True'),
      tf('A hospital in Riverton has started a four-day week.', 'Not given'),
    ],
  },
  {
    slug: 'urban-beekeeping', title: 'Urban beekeeping', level: 'B2', ielts: true, minutes: 18,
    body: `A. Ten years ago, few people would have imagined keeping bees on the roof of an office building. Today, beehives can be found on hotels, museums and apartment blocks in many large cities. Supporters of urban beekeeping say it helps reconnect people with nature; critics worry that it may be doing more harm than good.

B. One surprising finding is that bees often do well in cities. Urban areas contain a wide variety of plants in parks, gardens and along streets, and many of these flower at different times of year. In contrast, the countryside around some cities is dominated by a single crop, which provides food for only a few weeks. As a result, honey from city hives is sometimes more varied in flavour than honey from farms.

C. However, ecologists point out that honeybees are only one of hundreds of bee species. Wild bees, many of which live alone rather than in hives, compete with honeybees for the same flowers. When too many hives are placed in a small area, there may not be enough food for everyone, and wild species are usually the losers. Some researchers have suggested that cities should limit the number of hives per square kilometre.

D. There are also practical concerns. A single hive can contain up to 50,000 bees, and neighbours are not always pleased to find a swarm on their balcony. Beekeepers must check their hives regularly, which can be difficult on high or windy rooftops. In several cities, new rules now require beekeepers to register their hives and complete a short training course.

E. Perhaps the most valuable effect of urban beekeeping is educational. Schools that keep hives report that pupils become more interested in science and in the plants around them. For many city children, seeing bees at work is the first time they understand where their food comes from. Many experts therefore argue that the best way to help bees is not to add more hives, but to plant more flowers.`,
    questions: [
      mc('Paragraph B mainly explains…', ['why city honey is expensive', 'why bees can do well in cities', 'how to build a rooftop hive'], 1),
      tf('Farmland near some cities provides food for bees for only a short period.', 'True'),
      tf('Most wild bee species live in large hives.', 'False'),
      gap('Some researchers want to limit the number of hives per square ___.', ['kilometre', 'kilometer', 'km']),
      tf('Honey from city hives always tastes better than farm honey.', 'False'),
      gap('A single hive can contain up to ___ bees.', ['50,000', '50000', 'fifty thousand']),
      tf('Every city now requires beekeepers to register their hives.', 'False'),
      mc('According to many experts, the best way to help bees is to…', ['keep more hives', 'plant more flowers', 'ban rooftop hives'], 1),
      tf('Pupils at schools with hives get higher exam results in maths.', 'Not given'),
    ],
  },
  {
    slug: 'the-science-of-queues', title: 'The science of queues', level: 'C1', ielts: true, minutes: 20,
    body: `A. Few everyday experiences generate as much frustration as waiting in line. Yet queues are not merely an inconvenience to be endured; they have become the subject of serious academic study. Mathematicians, psychologists and economists have all examined why queues form, how long they last, and — perhaps most interestingly — why some waits feel so much longer than others.

B. The mathematical study of queues began in the early twentieth century, when a Danish engineer tried to work out how many telephone operators a city exchange required. His insight was that even when, on average, there are enough servers to meet demand, random fluctuations in arrivals mean that queues will still form. A system running at ninety per cent of its capacity, for example, will generate dramatically longer waits than one running at seventy per cent, because there is so little spare capacity to absorb sudden bursts of customers.

C. Psychologists, meanwhile, have shown that the perceived length of a wait often matters more than its actual duration. Unoccupied time feels longer than occupied time, which is why some buildings install mirrors beside lifts: people waiting for a lift spend time looking at themselves rather than at their watches. Uncertain waits also feel longer than known ones. When people are told how long they will wait, even a long delay becomes easier to accept.

D. Fairness is another powerful factor. Studies suggest that people would generally rather wait longer in a single line that feeds several counters than wait a shorter time in one of several parallel lines, where they constantly compare their progress with that of others. The feeling that someone who arrived later has been served first can cause more anger than the delay itself.

E. These findings have practical consequences. Some airports have deliberately lengthened the walk from the arrival gate to baggage reclaim, so that passengers spend less time standing at the belt. Theme parks display estimated waiting times that are slightly longer than reality, so that visitors are pleasantly surprised. Critics argue that such techniques manipulate customers, but their defenders reply that a wait which feels shorter is, for the person waiting, genuinely shorter.`,
    questions: [
      mc('The Danish engineer was trying to calculate…', ['the cost of telephone calls', 'the number of operators needed', 'the speed of telephone lines'], 1),
      tf('Queues only form when there are too few servers on average.', 'False'),
      gap('A system at ninety per cent capacity has much longer waits because there is little spare ___.', ['capacity']),
      tf('Mirrors beside lifts make the wait feel shorter.', 'True'),
      mc('According to paragraph C, which wait feels longest?', ['A short, known wait', 'An occupied wait', 'An uncertain, unoccupied wait'], 2),
      tf('Most people prefer several parallel lines to one shared line.', 'False'),
      tf('The airport strategy was first used in Denmark.', 'Not given'),
      mc('Why do theme parks show waiting times that are slightly too long?', ['To reduce the number of visitors', 'So that visitors are pleasantly surprised', 'Because of a legal rule'], 1),
      mc('What is the writer\'s main purpose?', ['To criticise theme parks', 'To show that queues are studied from several angles', 'To explain telephone history'], 1),
    ],
  },
];

export const LISTENINGS: ListeningDef[] = [
  {
    slug: 'at-the-cafe', title: 'At the café', level: 'A1', ielts: false, maxPlays: null,
    script: `Waiter: Good morning! What would you like?
Aziza: Good morning. Can I have a cup of tea, please?
Waiter: Black tea or green tea?
Aziza: Green tea, please. And one cheese sandwich.
Waiter: Anything else?
Aziza: Yes, a small chocolate cake, please.
Waiter: OK. That's one green tea, one cheese sandwich and a chocolate cake. That's twenty-five thousand sum.
Aziza: Here you are.
Waiter: Thank you. Please sit down. I'll bring it to your table.`,
    questions: [
      mc('What does Aziza drink?', ['Coffee', 'Black tea', 'Green tea'], 2),
      mc('What sandwich does she order?', ['Chicken', 'Cheese', 'Egg'], 1),
      gap('She also orders a small chocolate ___.', ['cake']),
      mc('How much does she pay?', ['15,000 sum', '25,000 sum', '35,000 sum'], 1),
    ],
  },
  {
    slug: 'my-new-phone-number', title: 'A new phone number', level: 'A1', ielts: false, maxPlays: null,
    script: `Jamshid: Hi Dilshod, it's Jamshid. I have a new phone number.
Dilshod: Oh, OK. Wait, I need a pen. OK, go ahead.
Jamshid: It's nine-zero, four-five-six, seven-eight, one-two.
Dilshod: Nine-zero, four-five-six, seven-eight, one-two. Right?
Jamshid: Yes, that's right. And my new address is 14 Navoi Street, flat 7.
Dilshod: Flat 7. Great. Are you free on Saturday?
Jamshid: Yes. Come to my new flat at five o'clock. My mum is making plov.
Dilshod: Perfect. See you on Saturday!`,
    questions: [
      gap('Jamshid\'s new number: 90 456 78 ___', ['12', 'one-two', 'one two']),
      gap('His new address is ___ Navoi Street.', ['14', 'fourteen']),
      mc('Which flat does he live in?', ['Flat 4', 'Flat 7', 'Flat 14'], 1),
      mc('When should Dilshod come?', ['Saturday at 5', 'Sunday at 5', 'Saturday at 7'], 0),
    ],
  },
  {
    slug: 'booking-a-hotel-room', title: 'Booking a hotel room', level: 'A2', ielts: false, maxPlays: null,
    script: `Receptionist: Good afternoon, Silk Road Hotel. How can I help you?
Guest: Hello. I'd like to book a room for next weekend, please.
Receptionist: Of course. Which dates exactly?
Guest: From Friday the twelfth to Sunday the fourteenth. Two nights.
Receptionist: A single or a double room?
Guest: A double room, please. It's for me and my wife.
Receptionist: We have a double room with a city view for nine hundred thousand sum a night, or a garden view for seven hundred and fifty thousand.
Guest: The garden view, please. It's quieter, I think.
Receptionist: Yes, it is. Breakfast is included. Can I have your name, please?
Guest: Yes, it's Akmal Tursunov. T-U-R-S-U-N-O-V.
Receptionist: Thank you, Mr Tursunov. Check-in is from two o'clock.`,
    questions: [
      mc('How many nights does the guest want?', ['One', 'Two', 'Three'], 1),
      mc('What kind of room does he book?', ['A single room', 'A double room with city view', 'A double room with garden view'], 2),
      gap('The room he chooses costs ___ thousand sum a night.', ['750', 'seven hundred and fifty', 'seven hundred fifty']),
      mc('What is included in the price?', ['Breakfast', 'Dinner', 'Parking'], 0),
      gap('The guest\'s surname is ___.', ['Tursunov']),
      gap('Check-in starts at ___ o\'clock.', ['two', '2']),
    ],
  },
  {
    slug: 'weekend-plans', title: 'Weekend plans', level: 'A2', ielts: false, maxPlays: null,
    script: `Madina: Are you doing anything this weekend, Otabek?
Otabek: On Saturday morning I'm playing football with my brother. Why?
Madina: There's a new photography exhibition at the museum. Do you want to come?
Otabek: Sounds interesting. When does it open?
Madina: At ten. But I'd like to go in the afternoon, at about three.
Otabek: Three is fine. How much are the tickets?
Madina: Normally thirty thousand, but students pay half.
Otabek: Great, I've got my student card. Shall we meet at the museum?
Madina: Let's meet at the bus stop in front of the park. It's closer for both of us.
Otabek: OK. See you at quarter to three, then.`,
    questions: [
      mc('What is Otabek doing on Saturday morning?', ['Visiting a museum', 'Playing football', 'Studying'], 1),
      gap('The exhibition is about ___.', ['photography', 'photos', 'photographs']),
      gap('Students pay ___ thousand sum.', ['15', 'fifteen']),
      mc('Where will they meet?', ['At the museum', 'At the bus stop by the park', 'At Otabek\'s house'], 1),
      mc('What time will they meet?', ['2:45', '3:00', '3:15'], 0),
    ],
  },
  {
    slug: 'a-radio-interview-with-a-runner', title: 'A radio interview with a runner', level: 'B1', ielts: false, maxPlays: null,
    script: `Host: Today I'm talking to Shahlo Yusupova, who has just finished her first marathon. Congratulations, Shahlo!
Shahlo: Thank you! I'm still very tired, but happy.
Host: When did you start running?
Shahlo: Only two years ago, actually. I worked in an office and I didn't do any sport. My doctor told me I needed to move more, so I started running for ten minutes before work.
Host: Ten minutes! And now forty-two kilometres.
Shahlo: Yes, step by step. The most important thing was a running club. Running alone was boring, but with the club I had friends and a coach who made a plan for me.
Host: What was the hardest part of the race?
Shahlo: Kilometre thirty-five. My legs hurt, and I wanted to stop. But my sister was standing there with a sign that said "You can do it", so I kept going.
Host: What's your next goal?
Shahlo: I don't want to run a faster marathon. I'd like to help other beginners. Next month I'm starting a free group for women who have never run before.`,
    questions: [
      gap('Shahlo started running ___ years ago.', ['two', '2']),
      mc('Why did she start running?', ['Her friend asked her', 'Her doctor advised it', 'She wanted to win a race'], 1),
      mc('What helped her most?', ['A running club', 'Expensive shoes', 'A fitness app'], 0),
      gap('The hardest moment was at kilometre ___.', ['35', 'thirty-five', 'thirty five']),
      mc('Who was holding a sign?', ['Her coach', 'Her mother', 'Her sister'], 2),
      mc('What is her next goal?', ['To run faster', 'To help beginners', 'To run abroad'], 1),
    ],
  },
  {
    slug: 'a-guided-tour-of-a-science-museum', title: 'A tour of a science museum', level: 'B1', ielts: false, maxPlays: null,
    script: `Guide: Welcome to the City Science Museum. My name is Farrukh and I'll be your guide this morning. The tour lasts about an hour and a half.
Guide: We're now in the main hall. On your left is the café, and the shop is next to the main entrance. Toilets are downstairs.
Guide: We'll start on the first floor with the space gallery. There you can see a real piece of a meteorite that fell in the desert in nineteen ninety-eight. Please don't touch it — it's very old and very valuable.
Guide: After that we'll go to the second floor, where you'll find the human body exhibition. Children usually love the giant model of a heart. You can actually walk inside it.
Guide: At eleven thirty there's a short film in the cinema on the ground floor. It's about the deep ocean and it's included in your ticket.
Guide: Photos are allowed everywhere except in the cinema. Right, if you'd like to follow me, we'll take the stairs — the lift is only for visitors with buggies or wheelchairs.`,
    questions: [
      mc('How long is the tour?', ['One hour', 'An hour and a half', 'Two hours'], 1),
      mc('Where is the shop?', ['Next to the main entrance', 'Downstairs', 'On the first floor'], 0),
      gap('The meteorite fell in ___.', ['1998', 'nineteen ninety-eight', 'nineteen ninety eight']),
      mc('What can visitors walk inside?', ['A rocket', 'A model of a heart', 'A meteorite'], 1),
      gap('The film is about the deep ___.', ['ocean', 'sea']),
      mc('Where are photos NOT allowed?', ['In the space gallery', 'In the cinema', 'In the main hall'], 1),
    ],
  },
  {
    slug: 'ielts-part-1-joining-a-gym', title: 'IELTS-style Part 1: Joining a sports centre', level: 'B2', ielts: true, maxPlays: 1,
    script: `Receptionist: Good morning, Greenfield Sports Centre. How can I help?
Caller: Hi, I'm interested in becoming a member. Could you tell me about the options?
Receptionist: Certainly. We have three types of membership. Basic is two hundred thousand sum a month and includes the gym only. Standard is three hundred and twenty thousand and includes the gym and the swimming pool.
Caller: And the third?
Receptionist: That's Premium — four hundred and fifty thousand. You get everything in Standard plus unlimited fitness classes and one session a month with a personal trainer.
Caller: I think Standard would suit me. I mainly want to swim. What are the pool hours?
Receptionist: The pool is open from six in the morning until ten at night, except on Mondays, when it opens at noon for cleaning.
Caller: That's fine. What do I need to join?
Receptionist: Just bring a passport and a recent photo. There's also a one-off joining fee of fifty thousand sum, but this month it's free if you sign up for six months or more.
Caller: Great. Can I have your name in case I need to call back?
Receptionist: Of course. I'm Gulnora — that's G-U-L-N-O-R-A.
Caller: Thank you, Gulnora. I'll come in on Thursday.`,
    questions: [
      gap('Basic membership costs ___ thousand sum a month.', ['200', 'two hundred']),
      mc('What does Standard membership include?', ['Gym only', 'Gym and pool', 'Gym, pool and classes'], 1),
      gap('Premium includes one session a month with a personal ___.', ['trainer']),
      gap('On Mondays the pool opens at ___.', ['noon', '12', '12 pm', 'midday', 'twelve']),
      mc('What must new members bring?', ['A passport and a photo', 'A bank card only', 'A doctor\'s letter'], 0),
      gap('The joining fee is free for contracts of ___ months or more.', ['six', '6']),
      gap('The receptionist\'s name is ___.', ['Gulnora']),
    ],
  },
  {
    slug: 'ielts-part-4-sleep-and-memory', title: 'IELTS-style Part 4: Sleep and learning', level: 'C1', ielts: true, maxPlays: 1,
    script: `Lecturer: Good afternoon. Today's lecture looks at the relationship between sleep and learning, a topic that has attracted considerable research over the past two decades.
Lecturer: Let's begin with what happens in the brain during sleep. Sleep is not a single state; it moves through cycles of roughly ninety minutes. Each cycle includes deep sleep and a stage known as REM, or rapid eye movement sleep.
Lecturer: Deep sleep appears to be particularly important for facts — the kind of information you might learn for a history exam. During deep sleep, memories are transferred from a short-term store to longer-term storage in the brain's outer layer, the cortex.
Lecturer: REM sleep, by contrast, seems to support skills and creativity. In one well-known type of experiment, participants who slept after practising a difficult puzzle were more likely to discover a hidden shortcut than those who stayed awake for the same period.
Lecturer: What does this mean for students? First, staying up all night before an exam is counterproductive. Students who sacrificed sleep remembered significantly less than those who slept, even though they had studied for longer.
Lecturer: Second, timing matters. Reviewing material shortly before going to bed seems to give that information priority during the night.
Lecturer: Finally, a word on naps. A short nap of around twenty minutes can improve alertness, but longer naps may leave people feeling groggy, because they wake up during deep sleep.`,
    questions: [
      gap('A sleep cycle lasts roughly ___ minutes.', ['90', 'ninety']),
      mc('Deep sleep is especially important for remembering…', ['facts', 'physical skills', 'dreams'], 0),
      gap('During deep sleep, memories move to the brain\'s outer layer, called the ___.', ['cortex']),
      mc('In the puzzle experiments, people who slept were more likely to…', ['give up', 'find a hidden shortcut', 'forget the rules'], 1),
      mc('Students who stayed up all night…', ['remembered more', 'remembered less', 'remembered the same'], 1),
      gap('The lecturer recommends reviewing material shortly before going to ___.', ['bed', 'sleep']),
      gap('A good nap lasts around ___ minutes.', ['20', 'twenty']),
    ],
  },
];
