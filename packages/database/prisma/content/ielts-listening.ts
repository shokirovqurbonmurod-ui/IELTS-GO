/**
 * Full IELTS-format listening tests, written for IELTS GO. Every script, name, place and
 * number is invented; nothing is taken from Cambridge, IDP or British Council papers.
 * The format follows the public description of the test: 4 parts, 40 questions, audio
 * played once, form/notes completion, multiple choice and matching.
 */

export type MockGroup = {
  from: number;
  to: number;
  kind: 'form' | 'notes' | 'sentence' | 'mc' | 'match';
  instructions: string;
  /** Heading of a form, a set of notes, or the matching question. */
  title?: string;
  /** Word limit for completion tasks. */
  maxWords?: number;
  /** Shared answer letters for matching tasks. */
  letters?: { letter: string; text: string }[];
};

export type MockQuestion =
  | { n: number; gap: string; answers: string[] }
  | { n: number; mc: string; options: [string, string, string]; answer: 'A' | 'B' | 'C' }
  | { n: number; match: string; answer: string };

export type MockPart = {
  title: string;
  /** Seconds to read the questions before the recording starts. */
  preview: number;
  script: string;
  groups: MockGroup[];
  questions: MockQuestion[];
};

export type MockTest = { slug: string; title: string; parts: [MockPart, MockPart, MockPart, MockPart] };

const ONE = 'Write ONE WORD AND/OR A NUMBER for each answer.';
const ONE_ONLY = 'Write ONE WORD ONLY for each answer.';
const TWO = 'Write NO MORE THAN TWO WORDS for each answer.';
const MC = 'Choose the correct letter, A, B or C.';

export const IELTS_LISTENING_TESTS: MockTest[] = [
  {
    slug: 'ielts-listening-1',
    title: 'IELTS Listening Practice Test 1',
    parts: [
      {
        title: 'Booking bikes for a weekend trip',
        preview: 30,
        groups: [{ from: 1, to: 10, kind: 'form', title: 'LAKEVIEW CYCLE HIRE — Booking form', instructions: `Complete the form below. ${ONE}`, maxWords: 1 }],
        questions: [
          { n: 1, gap: 'Customer surname: ___', answers: ['Fairbrook'] },
          { n: 2, gap: 'Number of bikes: ___', answers: ['6', 'six'] },
          { n: 3, gap: 'Date: Saturday ___ June', answers: ['14', '14th', 'fourteenth'] },
          { n: 4, gap: 'Type of bike for adults: ___', answers: ['hybrid', 'hybrids'] },
          { n: 5, gap: 'Extra item: one child ___', answers: ['seat'] },
          { n: 6, gap: 'Collection time: ___ a.m.', answers: ['9.30', '9:30', '0930', '09:30', '09.30'] },
          { n: 7, gap: 'Recommended route: the ___ Trail', answers: ['Heron'] },
          { n: 8, gap: 'Price per bike for the day: £___', answers: ['18'] },
          { n: 9, gap: 'Each adult must show a ___ licence', answers: ['driving'] },
          { n: 10, gap: 'Meeting point: the shop on ___ Street', answers: ['Mercer'] },
        ],
        script: `ANNOUNCER: Part 1. You will hear a man phoning a bicycle hire company. First you have some time to look at questions 1 to 10.
EMMA: Good morning, Lakeview Cycle Hire, Emma speaking. How can I help?
DANIEL: Hi. I'd like to book some bikes for this weekend, for a group of friends.
EMMA: Of course. Can I start with your name, please?
DANIEL: Yes, it's Daniel Fairbrook.
EMMA: Could you spell your surname for me?
DANIEL: Sure. F, A, I, R, B, R, O, O, K.
EMMA: Thank you. And how many bikes will you need?
DANIEL: Well, there were going to be seven of us, but one friend has hurt his knee, so it'll be six in the end.
EMMA: Six bikes. And which day is it for?
DANIEL: Saturday. That's the fourteenth of June.
EMMA: Saturday the fourteenth. Fine, we still have plenty of bikes that day. Now, what kind of bikes are you looking for? We have road bikes, mountain bikes and hybrids.
DANIEL: I was thinking of mountain bikes, but they're quite heavy, aren't they?
EMMA: They are, and if you're staying on the lakeside paths you really don't need them. Most groups choose hybrid bikes. They're lighter and comfortable on gravel.
DANIEL: OK, hybrids for all the adults, then. Oh, and one of my friends is bringing her little boy. He's three.
EMMA: Then you'll want a child seat. We fit those for free.
DANIEL: Great, one child seat, please.
EMMA: What time would you like to collect the bikes? We open at eight.
DANIEL: Eight is a bit early for us. Could we say nine o'clock?
EMMA: Nine is our busiest time, I'm afraid. Could you make it half past nine?
DANIEL: Yes, nine thirty is fine.
EMMA: Lovely. Have you decided on a route?
DANIEL: Not really. Someone mentioned the Kingfisher Trail.
EMMA: That one's closed for repairs this month. I'd recommend the Heron Trail instead. That's H, E, R, O, N. It goes all the way round the lake and it's almost completely flat.
DANIEL: Sounds perfect. And what does it cost?
EMMA: For a full day it's eighteen pounds per bike. A half day is twelve.
DANIEL: We'll take the full day, so eighteen each.
EMMA: Right. When you arrive, every adult has to show some identification. We ask for a driving licence. A passport isn't enough, I'm afraid, because we need a photo card with an address.
DANIEL: OK, I'll tell everyone to bring their driving licence.
EMMA: And one last thing. We've just moved, so please don't go to our old shop by the station. We're now on Mercer Street. M, E, R, C, E, R.
DANIEL: Mercer Street. Got it. Thanks very much.
ANNOUNCER: That is the end of Part 1.`,
      },
      {
        title: 'A talk about the renovated town library',
        preview: 30,
        groups: [
          { from: 11, to: 15, kind: 'mc', instructions: MC },
          {
            from: 16,
            to: 20,
            kind: 'match',
            title: 'Where in the new library can visitors find the following?',
            instructions: 'Choose FIVE answers from the box and write the correct letter, A–F, next to questions 16–20.',
            letters: [
              { letter: 'A', text: 'basement' },
              { letter: 'B', text: 'ground floor, next to the café' },
              { letter: 'C', text: 'ground floor, near the entrance' },
              { letter: 'D', text: 'first floor' },
              { letter: 'E', text: 'second floor' },
              { letter: 'F', text: 'garden building' },
            ],
          },
        ],
        questions: [
          { n: 11, mc: 'Why was the library closed for two years?', options: ['The roof needed replacing.', 'The building was too small.', 'The heating system had failed.'], answer: 'B' },
          { n: 12, mc: 'Most of the money for the work came from', options: ['the town council.', 'a national arts fund.', 'local businesses.'], answer: 'B' },
          { n: 13, mc: 'What is new about borrowing books?', options: ['Members can borrow twice as many books.', 'There are no fines for late returns.', 'Books can be returned at any time of day.'], answer: 'C' },
          { n: 14, mc: 'The library now opens on Sundays because', options: ['families asked for it.', 'students need somewhere to study.', 'staff wanted to work flexible hours.'], answer: 'A' },
          { n: 15, mc: 'What does the speaker say about the café?', options: ['It is run by volunteers.', 'Its profits pay for children’s events.', 'It sells food from the town market.'], answer: 'B' },
          { n: 16, match: 'quiet study rooms', answer: 'E' },
          { n: 17, match: "children's section", answer: 'B' },
          { n: 18, match: 'local history collection', answer: 'A' },
          { n: 19, match: 'computers and printers', answer: 'C' },
          { n: 20, match: 'exhibition space', answer: 'F' },
        ],
        script: `ANNOUNCER: Part 2. You will hear a library manager talking to a group of local residents. First you have some time to look at questions 11 to 15.
MANAGER: Good evening, everyone, and thank you for coming to the reopening of Brookfield Library. I know many of you have been waiting a long time for this. A lot of people assumed we closed because of the old roof, which did leak now and then, but that was easy to fix. The real reason was space. The town has grown so much in the last twenty years that the old building simply couldn't hold the people, the books and the activities we wanted to offer.
MANAGER: People often ask who paid for all this. The town council gave us some money, and a few local businesses helped with furniture, but the largest part, about seventy per cent, came from a national arts fund that supports libraries and museums.
MANAGER: So, what's changed for members? You can still borrow up to ten books at a time, and I'm sorry to say we still charge small fines for late returns. But the big change is the new return machine outside the front door. You can drop your books in at any hour, day or night, and they're checked in automatically.
MANAGER: We're also open on Sundays now, from ten until four. We thought it would mainly be students preparing for exams, but in fact, when we did our survey, it was parents who asked for it most. Weekends are when families have time to come in together.
MANAGER: And finally, the café. It's run by a small local company, not by volunteers as some people think. They pay us rent, and every penny of that goes towards our children's events, like story time and the summer reading club.
ANNOUNCER: Now look at questions 16 to 20.
MANAGER: Let me tell you where to find things. The building has three floors and a basement, plus a separate building in the garden. When you come in through the main entrance, the first thing you'll see is a row of computers and printers on your left. We put them near the door because they're the busiest part of the library.
MANAGER: Further along the ground floor, there's the café, and right next to it is the children's section. We wanted parents to be able to sit with a coffee while the kids choose their books.
MANAGER: The first floor is our main adult lending library, with fiction and non-fiction. If you need complete silence, keep going up to the second floor. That's where the quiet study rooms are, and they can be booked online for up to three hours.
MANAGER: Our local history collection, including old maps and newspapers, is kept in the basement. The temperature there is easier to control, which protects the paper.
MANAGER: And the garden building, which used to be a storage shed, is now our exhibition space. This month it's showing photographs of the town from the nineteen fifties.
ANNOUNCER: That is the end of Part 2.`,
      },
      {
        title: 'Two students planning a presentation on food waste',
        preview: 30,
        groups: [
          { from: 21, to: 25, kind: 'mc', instructions: MC },
          {
            from: 26,
            to: 30,
            kind: 'match',
            title: 'Who will prepare each part of the presentation?',
            instructions: 'Write the correct letter, A, B or C, next to questions 26–30.',
            letters: [
              { letter: 'A', text: 'Lucas' },
              { letter: 'B', text: 'Nadia' },
              { letter: 'C', text: 'both students together' },
            ],
          },
        ],
        questions: [
          { n: 21, mc: 'Why did the students choose the university canteen for their study?', options: ['It was easy to collect data there.', 'Their tutor suggested it.', 'It had received complaints about waste.'], answer: 'A' },
          { n: 22, mc: 'What surprised Nadia about the survey results?', options: ['How much bread was thrown away.', 'How few students finished their vegetables.', 'How much waste came from the kitchen itself.'], answer: 'C' },
          { n: 23, mc: 'The tutor thinks the students’ weighing method', options: ['should be explained more clearly.', 'was too complicated.', 'needs to be repeated.'], answer: 'A' },
          { n: 24, mc: 'Which solution do the students think will work best?', options: ['offering smaller portions', 'reducing prices at the end of the day', 'giving food to a local charity'], answer: 'A' },
          { n: 25, mc: 'What does the tutor say about their recommendations?', options: ['They are too expensive.', 'They should be supported with evidence from other studies.', 'They should focus on staff training.'], answer: 'B' },
          { n: 26, match: 'introduction', answer: 'B' },
          { n: 27, match: 'charts of survey results', answer: 'A' },
          { n: 28, match: 'quotes from interviews', answer: 'B' },
          { n: 29, match: 'recommendations', answer: 'C' },
          { n: 30, match: 'handout', answer: 'A' },
        ],
        script: `ANNOUNCER: Part 3. You will hear two students, Lucas and Nadia, talking to their tutor about a presentation. First you have some time to look at questions 21 to 25.
TUTOR: So, Lucas, Nadia, tell me how the food waste project is going. Why did you settle on the university canteen in the end?
LUCAS: Well, we did think about the supermarket near campus, and you mentioned the hospital kitchen, but in the end the canteen was the obvious choice because we could get in every day and weigh things ourselves. Getting data anywhere else would have taken weeks of emails.
TUTOR: Fair enough. And what did you find?
NADIA: We expected students to leave a lot of vegetables, and they did, and bread was a problem too. But what really surprised me was the kitchen. Nearly a third of all the waste came from food that was prepared and never served.
TUTOR: That's an interesting finding. Now, I read your draft. Your method of weighing the bins is fine, actually, it's quite simple, but at the moment a reader wouldn't understand exactly when and how you did it. You need to describe it step by step.
LUCAS: OK, we can do that.
TUTOR: And solutions?
NADIA: We looked at three. Lower prices at the end of the day helps a bit, and the canteen already gives some food to a charity. But we both think smaller portions, with free second helpings, would have the biggest effect, because so much of the waste is on the plates.
TUTOR: I agree it's promising. My only concern is that at the moment the recommendations are just your opinion. Find two or three other studies that tried the same thing and show what happened. That will make your argument much stronger.
ANNOUNCER: Now look at questions 26 to 30.
TUTOR: So, how are you going to divide up the presentation?
LUCAS: Nadia's better at starting things off, so she'll do the introduction.
NADIA: Fine by me. And Lucas made all the spreadsheets, so he should do the charts of the survey results.
LUCAS: Yes, I'll do those. What about the interviews with the kitchen staff?
NADIA: I did most of those interviews, so I'll choose the quotes.
TUTOR: And the recommendations?
LUCAS: We thought we'd present those together, taking turns, because we both worked on them.
TUTOR: Good idea. Anything else?
NADIA: The handout. I was going to do it, but I've got two other deadlines that week.
LUCAS: Don't worry, I'll make the handout. It's mostly the charts anyway.
ANNOUNCER: That is the end of Part 3.`,
      },
      {
        title: 'A lecture on light produced by living things',
        preview: 45,
        groups: [{ from: 31, to: 40, kind: 'notes', title: 'Bioluminescence', instructions: `Complete the notes below. ${ONE_ONLY}`, maxWords: 1 }],
        questions: [
          { n: 31, gap: 'Light is produced by a chemical reaction that needs ___', answers: ['oxygen'] },
          { n: 32, gap: 'Very little energy is lost as ___', answers: ['heat'] },
          { n: 33, gap: 'About three quarters of animals in the deep ___ can produce light', answers: ['ocean'] },
          { n: 34, gap: 'Most deep-sea light is ___ because it travels furthest in water', answers: ['blue'] },
          { n: 35, gap: 'Some fish use light on their bellies as ___ against predators below', answers: ['camouflage'] },
          { n: 36, gap: 'The anglerfish uses a glowing lure to attract ___', answers: ['prey'] },
          { n: 37, gap: 'Some squid release a cloud of glowing ___ to escape', answers: ['ink'] },
          { n: 38, gap: 'On land, fireflies flash in patterns to find a ___', answers: ['partner'] },
          { n: 39, gap: 'Glowing fungi may attract insects that spread their ___', answers: ['spores'] },
          { n: 40, gap: 'Scientists use the light-producing genes in medical ___', answers: ['research'] },
        ],
        script: `ANNOUNCER: Part 4. You will hear a lecture about bioluminescence. First you have some time to look at questions 31 to 40.
LECTURER: Today I want to talk about bioluminescence, which simply means light produced by living things. It isn't the same as reflecting light, like a cat's eyes at night. The organism makes the light itself, through a chemical reaction. A substance called luciferin reacts with oxygen, with the help of an enzyme, and the energy released comes out as light.
LECTURER: What makes this so remarkable is efficiency. An old-fashioned light bulb wastes most of its energy as heat. Bioluminescence is often called cold light, because almost none of the energy is lost as heat.
LECTURER: Where do we find it? Mostly in the sea. Some estimates suggest that around three quarters of the animals living in the deep ocean can produce light. In a world without sunlight, that makes sense. And you might ask what colour this light is. In the deep sea it is almost always blue, because blue light travels furthest through water. Red light disappears after just a few metres.
LECTURER: Animals use their light in several ways. The first is hiding. Some fish have light organs on their bellies. When a predator looks up from below, the fish's shape would normally show up as a dark shadow against the faint light from the surface. By glowing gently, the fish blends in. This is a form of camouflage called counter-illumination.
LECTURER: The second use is hunting. The best-known example is the anglerfish, which has a glowing lure hanging in front of its mouth. Small creatures swim towards the light, thinking it is food, and become prey themselves.
LECTURER: Third, defence. Some squid, when attacked, release a cloud of glowing ink. The predator follows the bright cloud while the squid escapes in the dark.
LECTURER: On land, bioluminescence is much rarer. The most familiar example is the firefly. Each species flashes in its own pattern, and the insects use these signals to find a partner of the same species.
LECTURER: There are also glowing fungi in some forests. For a long time nobody knew why they glowed. One recent study suggests that the light attracts insects at night, and the insects then carry the fungi's spores to new places.
LECTURER: Finally, bioluminescence has become very useful to science. The genes that allow jellyfish and fireflies to make light can be added to other cells. When those cells glow, researchers can follow them under a microscope. This is now a standard tool in medical research, for example in studying how diseases spread through the body.
ANNOUNCER: That is the end of Part 4. You now have two minutes to check your answers.`,
      },
    ],
  },
  {
    slug: 'ielts-listening-2',
    title: 'IELTS Listening Practice Test 2',
    parts: [
      {
        title: 'Enquiring about a weekend cooking course',
        preview: 30,
        groups: [{ from: 1, to: 10, kind: 'notes', title: 'Silver Spoon Cookery School', instructions: `Complete the notes below. ${ONE}`, maxWords: 1 }],
        questions: [
          { n: 1, gap: 'Course recommended: ___ cooking for beginners', answers: ['vegetarian'] },
          { n: 2, gap: 'Number of students in a class: maximum ___', answers: ['12', 'twelve'] },
          { n: 3, gap: 'Starts at ___ on Saturday morning', answers: ['10', '10.00', '10:00', 'ten'] },
          { n: 4, gap: 'Cost: £___ including all ingredients', answers: ['145'] },
          { n: 5, gap: 'Students should bring an ___', answers: ['apron'] },
          { n: 6, gap: 'Lunch is eaten in the school’s ___', answers: ['garden'] },
          { n: 7, gap: 'On Sunday, students make ___ to take home', answers: ['bread'] },
          { n: 8, gap: 'Nearest car park: on ___ Road', answers: ['Whitlow'] },
          { n: 9, gap: 'A ___ is needed to book a place', answers: ['deposit'] },
          { n: 10, gap: 'Caller’s email: k.osei@___.com', answers: ['brightmail'] },
        ],
        script: `ANNOUNCER: Part 1. You will hear a woman phoning a cookery school. First you have some time to look at questions 1 to 10.
TOM: Silver Spoon Cookery School, Tom speaking.
KOFI: Hello. I'm interested in one of your weekend courses, but I'm not sure which one is right for me.
TOM: Happy to help. Have you done much cooking before?
KOFI: Not really. And I don't eat meat, so the Italian course looked a bit difficult.
TOM: Then I'd suggest vegetarian cooking for beginners. It's our most popular weekend course.
KOFI: That sounds good. How big are the classes?
TOM: We used to take up to fifteen people, but we found that was too many, so now it's a maximum of twelve.
KOFI: Twelve, that's fine. And what time does it start?
TOM: On Saturday we start at ten and finish around four. Sunday is a shorter day.
KOFI: And how much is it?
TOM: The weekend costs one hundred and forty-five pounds, and that includes all the ingredients.
KOFI: Do I need to bring knives or anything?
TOM: No, we provide all the equipment. Just bring an apron. Our students get quite messy!
KOFI: And what about lunch?
TOM: You eat what you've cooked. If the weather's good, we have lunch in the garden behind the school. Otherwise it's in the dining room.
KOFI: Lovely. What happens on Sunday?
TOM: Sunday morning is baking. Everyone makes their own bread, and you take it home with you.
KOFI: Is there parking near the school?
TOM: Not on our street, I'm afraid. The nearest car park is on Whitlow Road. That's W, H, I, T, L, O, W. It's about two minutes' walk.
KOFI: And how do I book?
TOM: You can book online, or I can do it now. We just need a deposit of thirty pounds to keep your place.
KOFI: Let's do it now. My name is Kofi Osei.
TOM: And an email address?
KOFI: It's k dot osei at brightmail dot com. Brightmail is all one word.
TOM: Thank you, Kofi. You'll get a confirmation shortly.
ANNOUNCER: That is the end of Part 1.`,
      },
      {
        title: 'Information for new volunteers at a wildlife park',
        preview: 30,
        groups: [
          { from: 11, to: 15, kind: 'mc', instructions: MC },
          {
            from: 16,
            to: 20,
            kind: 'match',
            title: 'What is the main job of volunteers in each area of the park?',
            instructions: 'Choose FIVE answers from the box and write the correct letter, A–F, next to questions 16–20.',
            letters: [
              { letter: 'A', text: 'counting visitors' },
              { letter: 'B', text: 'answering questions' },
              { letter: 'C', text: 'preparing food' },
              { letter: 'D', text: 'repairing paths and fences' },
              { letter: 'E', text: 'recording animal behaviour' },
              { letter: 'F', text: 'helping with school groups' },
            ],
          },
        ],
        questions: [
          { n: 11, mc: 'Volunteers must work at least', options: ['one day a week.', 'two days a month.', 'four days a month.'], answer: 'B' },
          { n: 12, mc: 'What will all new volunteers receive on their first day?', options: ['a uniform', 'a map of the park', 'a safety talk'], answer: 'C' },
          { n: 13, mc: 'Volunteers are not allowed to', options: ['take photographs of the animals.', 'touch any of the animals.', 'bring food into the park.'], answer: 'B' },
          { n: 14, mc: 'The park was first opened in order to', options: ['protect a rare species of bird.', 'care for injured animals.', 'teach children about farming.'], answer: 'B' },
          { n: 15, mc: 'What does the speaker say about volunteer meals?', options: ['They are free of charge.', 'They must be booked in advance.', 'They are cheaper than for visitors.'], answer: 'A' },
          { n: 16, match: 'the wetland centre', answer: 'E' },
          { n: 17, match: 'the farm', answer: 'F' },
          { n: 18, match: 'the woodland walk', answer: 'D' },
          { n: 19, match: 'the animal kitchen', answer: 'C' },
          { n: 20, match: 'the visitor centre', answer: 'B' },
        ],
        script: `ANNOUNCER: Part 2. You will hear the volunteer coordinator at a wildlife park speaking to new volunteers. First you have some time to look at questions 11 to 15.
COORDINATOR: Welcome, everyone, to Oakridge Wildlife Park, and thank you for offering your time. Let me start with a few practical points. We know everyone is busy, so we don't ask for a lot. Some of our volunteers come every week, which is wonderful, but the minimum we ask is two days a month.
COORDINATOR: You'll get your uniform after you've completed three shifts, and you can pick up a map at reception any time. But on your very first day, before you do anything else, everyone has a safety talk with one of our keepers. That's compulsory.
COORDINATOR: One rule I must mention. You are welcome to take photographs, and we actually love it when volunteers share them online. But you must never touch any of the animals, even the ones that seem friendly. Many of them are recovering from injuries, and they are easily stressed.
COORDINATOR: That's really how the park began, actually. Forty years ago, a local vet started taking in injured animals from the roads around here, foxes, owls, deer, and caring for them until they could be released. The visitor side came much later.
COORDINATOR: And lunch. Our café is open to everyone, but volunteers eat for free. You don't need to book, just show your badge.
ANNOUNCER: Now look at questions 16 to 20.
COORDINATOR: Now, the park is divided into areas, and each area needs a different kind of help. At the wetland centre, our researchers are studying the water birds, so volunteers there spend most of their time watching and recording how the birds behave, especially when they're feeding.
COORDINATOR: The farm is where most school visits happen, so if you enjoy working with children, that's the place for you. You'll help teachers keep their groups together and run some of the activities.
COORDINATOR: The woodland walk is the hardest physical work. After winter storms there's always something to fix, so volunteers there repair the paths and fences.
COORDINATOR: In the animal kitchen, as you'd expect, the job is preparing food. Every animal has its own diet, so there are careful instructions to follow.
COORDINATOR: Finally, the visitor centre. We have a counting machine on the gate, so you don't need to count anyone. What we need there is people who can answer visitors' questions about the park and the animals.
ANNOUNCER: That is the end of Part 2.`,
      },
      {
        title: 'Discussing research on learning with podcasts',
        preview: 30,
        groups: [
          { from: 21, to: 26, kind: 'mc', instructions: MC },
          { from: 27, to: 30, kind: 'sentence', instructions: `Complete the sentences below. ${TWO}`, maxWords: 2 },
        ],
        questions: [
          { n: 21, mc: 'Why did Mira become interested in this topic?', options: ['She uses podcasts to learn Spanish.', 'She read an article about memory.', 'Her younger brother learns from podcasts.'], answer: 'A' },
          { n: 22, mc: 'How many participants took part in the study?', options: ['24', '40', '64'], answer: 'B' },
          { n: 23, mc: 'What did the group who listened while walking do better on?', options: ['remembering facts', 'understanding main ideas', 'learning new words'], answer: 'B' },
          { n: 24, mc: 'Jake thinks the main weakness of the study was', options: ['the length of the podcasts.', 'the age of the participants.', 'the short time period.'], answer: 'C' },
          { n: 25, mc: 'The tutor suggests that next time they should', options: ['include a group who read the same material.', 'interview the participants.', 'use a different podcast topic.'], answer: 'A' },
          { n: 26, mc: 'What do the students agree about podcasts?', options: ['They are best for revision.', 'They cannot replace lectures.', 'They suit some learners more than others.'], answer: 'C' },
          { n: 27, gap: 'Participants took a short quiz after each ___', answers: ['episode'] },
          { n: 28, gap: 'The final test was held after ___', answers: ['two weeks', '2 weeks'] },
          { n: 29, gap: 'Jake will write the section on ___', answers: ['limitations'] },
          { n: 30, gap: 'The report must be submitted by ___', answers: ['Friday'] },
        ],
        script: `ANNOUNCER: Part 3. You will hear two students, Mira and Jake, discussing their research project with their tutor. First you have some time to look at questions 21 to 26.
TUTOR: Hello, you two. So, remind me where the idea for this project came from.
MIRA: Well, it started with me, really. I've been learning Spanish mostly from podcasts on the bus, and I wondered whether it was actually working or I was just enjoying it.
TUTOR: A good question. How many people did you have in the end?
JAKE: We wanted sixty-four, but quite a few dropped out, so in the end it was forty.
TUTOR: Forty is still reasonable. And the main result?
MIRA: We had two groups. One listened sitting at a desk, the other listened while walking. For remembering facts there wasn't much difference, and new vocabulary was about the same too. But the walking group was clearly better at understanding the main ideas.
TUTOR: Interesting. What are the weaknesses, do you think?
JAKE: People might say the podcasts were too long, but they were only fifteen minutes. And our participants were all students, which is normal for this kind of study. For me the real problem is that it only lasted a short time. We can't say anything about long-term learning.
TUTOR: I agree. And if you did it again, I'd add a third group who read the same material as a text. Then you could compare listening with reading, which is what most people really want to know.
MIRA: That's a good idea.
TUTOR: So, overall, what's your view of podcasts?
JAKE: I think we both feel they work well for some people but not for everyone. It depends how you like to learn.
MIRA: Yes, definitely.
ANNOUNCER: Now look at questions 27 to 30.
TUTOR: Let's check the details for the report. How did you test them?
MIRA: There was a short quiz after each episode, just five questions.
TUTOR: And the final test?
JAKE: We planned to do it after one week, but the holidays got in the way, so it was after two weeks.
TUTOR: That's fine, just explain why. Who's writing what?
MIRA: I'll do the introduction and the method.
JAKE: And I'll write the section on limitations, since I've been thinking about them the most.
TUTOR: Good. Remember the deadline has moved. It's now Friday, not Monday.
ANNOUNCER: That is the end of Part 3.`,
      },
      {
        title: 'A lecture on caravanserais along old trade routes',
        preview: 45,
        groups: [{ from: 31, to: 40, kind: 'notes', title: 'Caravanserais', instructions: `Complete the notes below. ${ONE_ONLY}`, maxWords: 1 }],
        questions: [
          { n: 31, gap: 'Built about one day’s ___ apart', answers: ['journey'] },
          { n: 32, gap: 'Thick walls and one large gate gave ___', answers: ['security'] },
          { n: 33, gap: 'Animals were kept on the ___ floor', answers: ['ground'] },
          { n: 34, gap: 'Merchants could stay for up to three days without ___', answers: ['payment', 'paying'] },
          { n: 35, gap: 'Many were paid for by local ___', answers: ['rulers'] },
          { n: 36, gap: 'Travellers exchanged ___ as well as goods', answers: ['ideas'] },
          { n: 37, gap: 'Their decline began when trade moved to the ___', answers: ['sea'] },
          { n: 38, gap: 'Later, the arrival of the ___ reduced travel by land caravan', answers: ['railway', 'railways'] },
          { n: 39, gap: 'Some buildings are now used as ___', answers: ['hotels'] },
          { n: 40, gap: 'Restorers must use traditional ___', answers: ['materials'] },
        ],
        script: `ANNOUNCER: Part 4. You will hear a lecture about caravanserais. First you have some time to look at questions 31 to 40.
LECTURER: In today's lecture I'll look at caravanserais, the roadside inns that once stood along the great trade routes of Central Asia, Persia and the Middle East. For centuries, merchants crossed deserts and mountains with long lines of camels, and they needed somewhere safe to rest. Caravanserais were usually built about one day's journey apart, roughly thirty to forty kilometres, which is how far a loaded camel could walk in a day.
LECTURER: The design was remarkably similar from place to place. A caravanserai was a square building around an open courtyard, with thick walls and just one large gate. This single entrance was the key to its security. At night the gate was closed, and both people and goods were protected from bandits.
LECTURER: Inside, the space was carefully organised. Animals were kept on the ground floor, often in stables along the walls, while the merchants slept in small rooms above them, or in rooms around the courtyard. There was usually a well or a water tank in the centre.
LECTURER: What surprises many students is the cost. In many caravanserais, travellers could stay for up to three days without payment. So who paid? Many were built and maintained by local rulers, who understood that busy trade routes brought taxes and wealth to their cities.
LECTURER: These buildings were not only about business. Travellers from very different cultures met there every night, and they exchanged ideas, along with silk, spices and paper. Historians believe that new technologies, religions and even recipes travelled along the routes partly thanks to these meetings.
LECTURER: So why did they disappear? The decline began in the sixteenth century, when European merchants found ways to move goods by sea, which was cheaper for large loads. Much later, in the nineteenth century, the railway made the old camel caravans almost unnecessary.
LECTURER: Today, many caravanserais lie in ruins, but some have been restored. A number of them are now used as hotels, which gives visitors a chance to sleep where merchants once slept. Restoration is not simple, though. To protect the character of the buildings, restorers must use traditional materials, such as local brick and lime, rather than modern concrete.
ANNOUNCER: That is the end of Part 4. You now have two minutes to check your answers.`,
      },
    ],
  },
];
