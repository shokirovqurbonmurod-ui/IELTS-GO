/**
 * IELTS GO — A2 Elementary, units 1–2. ORIGINAL content written for this platform
 * (no publisher text, exercise or audio is reproduced).
 */
import type { SeedUnit } from "./a1-course";
import { gap, mc, order, t, tf } from "./helpers";

const WAS = t("was with I / he / she / it; were with you / we / they.", "was — I / he / she / it bilan; were — you / we / they bilan.", "was — с I / he / she / it; were — с you / we / they.");
const ED = t("Regular verbs: add -ed (play → played, live → lived, study → studied).", "To‘g‘ri fe’llar: -ed qo‘shiladi (play → played, live → lived, study → studied).", "Правильные глаголы: добавляем -ed (play → played, live → lived, study → studied).");
const IRR = t("Irregular verbs have their own past form: go → went, see → saw, buy → bought.", "Noto‘g‘ri fe’llarning o‘tgan zamon shakli alohida: go → went, see → saw, buy → bought.", "У неправильных глаголов своя форма прошедшего времени: go → went, see → saw, buy → bought.");
const DIDNT = t("Negative: didn't + base verb (no -ed): I didn't go.", "Inkor: didn’t + fe’lning asosiy shakli (-ed siz): I didn’t go.", "Отрицание: didn’t + начальная форма (без -ed): I didn’t go.");
const DID_Q = t("Question: Did + subject + base verb? Did you see it?", "So‘roq: Did + ega + fe’lning asosiy shakli? Did you see it?", "Вопрос: Did + подлежащее + начальная форма? Did you see it?");
const PC = t("Present continuous: am / is / are + verb-ing for actions happening now.", "Present continuous: hozir bo‘layotgan ish uchun am / is / are + fe’l-ing.", "Present continuous: am / is / are + глагол-ing для действий, происходящих сейчас.");
const PS_HABIT = t("Present simple for habits and routines (every day, usually, on Mondays).", "Odatlar va muntazam ishlar uchun present simple (every day, usually, on Mondays).", "Present simple — для привычек и регулярных действий (every day, usually, on Mondays).");
const STATE = t("Some verbs are not usually used in the continuous: like, love, want, know, need.", "Ba’zi fe’llar odatda continuous shaklda ishlatilmaydi: like, love, want, know, need.", "Некоторые глаголы обычно не употребляются в continuous: like, love, want, know, need.");

/* ================================ UNIT 1 ================================ */

export const a2unit1: SeedUnit = {
  number: 1,
  title: "Last weekend",
  description: "Talk about the past. Grammar: was / were and the past simple (regular and irregular verbs).",
  lessons: [
    {
      slug: "u1-vocabulary", title: "Weekend activities and time words", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Talk about past activities and when they happened.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Learn 10 words and phrases to talk about last weekend.", "O‘tgan dam olish kunlari haqida gapirish uchun 10 ta so‘z va ibora o‘rganing.", "Выучите 10 слов и выражений, чтобы рассказывать о прошлых выходных.") },
        {
          type: "vocab",
          words: [
            { en: "yesterday", pos: "ADVERB", ipa: "/ˈjestədeɪ/", uz: "kecha", ru: "вчера", example: "I visited my aunt yesterday." },
            { en: "last week", pos: "PHRASE", ipa: "/lɑːst wiːk/", uz: "o‘tgan hafta", ru: "на прошлой неделе", example: "We had a test last week." },
            { en: "ago", pos: "ADVERB", ipa: "/əˈɡəʊ/", uz: "oldin (… avval)", ru: "назад", example: "I started English two years ago." },
            { en: "visit", pos: "VERB", ipa: "/ˈvɪzɪt/", uz: "tashrif buyurmoq, borib ko‘rmoq", ru: "навещать, посещать", example: "We visited the Registan on Saturday." },
            { en: "stay at home", pos: "PHRASE", ipa: "/steɪ ət həʊm/", uz: "uyda qolmoq", ru: "оставаться дома", example: "It rained, so I stayed at home." },
            { en: "go out", pos: "PHRASAL_VERB", ipa: "/ɡəʊ aʊt/", uz: "ko‘chaga chiqmoq, sayrga chiqmoq", ru: "выходить (погулять)", example: "We went out for dinner on Friday." },
            { en: "relax", pos: "VERB", ipa: "/rɪˈlæks/", uz: "dam olmoq", ru: "отдыхать, расслабляться", example: "On Sunday I just relaxed and read a book." },
            { en: "trip", pos: "NOUN", ipa: "/trɪp/", uz: "sayohat, safar", ru: "поездка", example: "Our school trip to Khiva was amazing." },
            { en: "tired", pos: "ADJECTIVE", ipa: "/ˈtaɪəd/", uz: "charchagan", ru: "уставший", example: "I was very tired after the trip." },
            { en: "boring", pos: "ADJECTIVE", ipa: "/ˈbɔːrɪŋ/", uz: "zerikarli", ru: "скучный", example: "The film was boring, so we left." },
          ],
        },
        { type: "tip", text: t("Time words for the past: yesterday, last night, last Saturday, two days ago, in 2020.", "O‘tgan zamon uchun vaqt so‘zlari: yesterday, last night, last Saturday, two days ago, in 2020.", "Слова времени для прошлого: yesterday, last night, last Saturday, two days ago, in 2020.") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("I saw Aziz ___ — on Monday. Today is Tuesday.", ["yesterday", "ago", "last week", "tomorrow"], 0),
            mc("My grandparents moved here ten years ___.", ["last", "ago", "yesterday", "before"], 1),
            mc("It was cold and rainy, so we ___.", ["went out", "stayed at home", "visited", "had a trip"], 1),
            mc("Nothing happened in the film. It was ___.", ["tired", "boring", "relaxed", "interesting"], 1),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("We went on a school ___ to Samarkand.", ["trip"]),
            gap("After ten hours of work I was very ___.", ["tired"]),
            gap("On Sunday I didn't do anything. I just ___.", ["relaxed"]),
          ],
        },
      ],
    },
    {
      slug: "u1-grammar", title: "was / were and past simple", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Talk about finished actions in the past.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "grammar",
          title: "Past simple — I was / I played / I went",
          explanation: t(
            "Use the past simple for finished actions at a time in the past (yesterday, last week, in 2019). The past of be is was / were. Regular verbs add -ed. Irregular verbs have special forms (go → went, have → had). In negatives and questions use did / didn't + the base verb.",
            "Past simple o‘tmishda tugagan ish uchun ishlatiladi (yesterday, last week, in 2019). be ning o‘tgan zamoni — was / were. To‘g‘ri fe’llarga -ed qo‘shiladi. Noto‘g‘ri fe’llarning maxsus shakli bor (go → went, have → had). Inkor va so‘roqda did / didn’t + fe’lning asosiy shakli: I didn’t go (went emas!).",
            "Past simple используется для завершённых действий в прошлом (yesterday, last week, in 2019). Прошедшее время от be — was / were. К правильным глаголам добавляем -ed. У неправильных — особые формы (go → went, have → had). В отрицаниях и вопросах: did / didn’t + начальная форма: I didn’t go (не went!).",
          ),
          rules: [
            { form: "I / he / she / it was; you / we / they were", example: "We were at the park yesterday." },
            { form: "regular: verb + -ed", example: "She watched a film last night." },
            { form: "irregular: special form", example: "I went to Bukhara in May." },
            { form: "negative: didn't + base verb", example: "They didn't come to the party." },
            { form: "question: Did … + base verb?", example: "Did you have a good weekend?" },
          ],
          mistakes: [
            { wrong: "I didn't went to school.", right: "I didn't go to school.", why: DIDNT },
            { wrong: "Did you saw the match?", right: "Did you see the match?", why: DID_Q },
            { wrong: "They was at home.", right: "They were at home.", why: WAS },
          ],
        },
      ],
      exercises: [
        {
          title: "Past forms", instructions: "Type the past simple form of the verb in brackets.",
          questions: [
            gap("Last summer we ___ (visit) Khiva.", ["visited"], ED),
            gap("I ___ (go) to the cinema on Friday.", ["went"], IRR),
            gap("She ___ (study) for three hours yesterday.", ["studied"], ED),
            gap("We ___ (have) plov for dinner.", ["had"], IRR),
            gap("He ___ (buy) a new phone last week.", ["bought"], IRR),
          ],
        },
        {
          title: "was, were, did, didn't", instructions: "Choose the correct answer.",
          questions: [
            mc("The weather ___ terrible on Saturday.", ["was", "were", "did", "is"], 0, WAS),
            mc("My friends ___ at the wedding.", ["was", "were", "did", "be"], 1, WAS),
            mc("___ you watch the match last night?", ["Were", "Was", "Did", "Do"], 2, DID_Q),
            mc("I ___ like the film. It was boring.", ["didn't", "wasn't", "don't", "weren't"], 0, DIDNT),
            mc("A: Did they enjoy the trip? B: Yes, they ___.", ["did", "were", "enjoyed", "do"], 0, t("Short answer: Yes, they did.", "Qisqa javob: Yes, they did.", "Краткий ответ: Yes, they did.")),
          ],
        },
      ],
    },
    {
      slug: "u1-reading", title: "A weekend in Samarkand", type: "READING", skill: "READING",
      objective: "Understand a story about a past trip.", minutes: 12, xp: 25,
      blocks: [
        { type: "intro", text: t("Read Diyora's blog about her weekend. Then answer the questions.", "Diyoraning dam olish kunlari haqidagi blogini o‘qing va savollarga javob bering.", "Прочитайте блог Дийоры о выходных и ответьте на вопросы.") },
        {
          type: "reading", title: "A weekend in Samarkand",
          text: "Last weekend I went to Samarkand with my parents and my best friend, Mohira. We took the fast train from Tashkent on Saturday morning. The journey was only two hours! First we visited the Registan. It was crowded, but the buildings were incredible. We took hundreds of photos. For lunch we ate Samarkand plov in a small café. In the afternoon it was very hot, so we went back to the hotel and relaxed. In the evening there was a light show at the Registan. On Sunday we visited Shah-i-Zinda and bought some souvenirs for our grandparents. We were very tired when we got home, but it was the best weekend of the year.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Diyora travelled by car.", "False", t("They took the fast train.", "Ular tezyurar poyezdda borishdi.", "Они поехали скоростным поездом.")),
            tf("The journey took two hours.", "True"),
            tf("The Registan was quiet.", "False", t("It was crowded.", "U yerda odam ko‘p edi.", "Там было многолюдно.")),
            tf("The café was expensive.", "Not given"),
            tf("They bought souvenirs on Sunday.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("Why did they go back to the hotel in the afternoon?", ["It was very hot.", "It was raining.", "Mohira was ill.", "The Registan was closed."], 0),
            mc("What happened in the evening?", ["a concert", "a light show", "a football match", "a wedding"], 1),
          ],
        },
      ],
    },
    {
      slug: "u1-listening", title: "How was your weekend?", type: "LISTENING", skill: "LISTENING",
      objective: "Understand people talking about past events.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Listen to two colleagues on Monday morning. Answer the questions.", "Dushanba ertalab ikki hamkasbning suhbatini tinglang va savollarga javob bering.", "Послушайте разговор двух коллег в понедельник утром и ответьте на вопросы.") },
        {
          type: "listening", title: "How was your weekend?",
          script: "Nodir: Morning, Rano! How was your weekend?\nRano: It was great, thanks. My sister got married on Saturday!\nNodir: Congratulations! Was it a big wedding?\nRano: Yes, there were about four hundred guests. We danced until midnight.\nNodir: Wow. You must be tired.\nRano: A little. On Sunday I stayed at home and slept. What about you?\nNodir: I didn't do much. I helped my father in the garden on Saturday, and on Sunday I watched the football.\nRano: Did your team win?\nNodir: No, they didn't. They lost two–one.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("What happened on Saturday for Rano?", ["Her sister got married.", "She had a birthday.", "She moved house.", "She went on a trip."], 0),
            mc("How many guests were at the wedding?", ["about 40", "about 140", "about 400", "about 1,000"], 2),
            mc("What did Nodir do on Saturday?", ["He watched football.", "He helped his father in the garden.", "He went to a wedding.", "He slept all day."], 1),
            mc("What was the football score?", ["His team won 2–1.", "His team lost 2–1.", "It was 1–1.", "His team won 3–0."], 1),
          ],
        },
      ],
    },
    {
      slug: "u1-speaking", title: "Tell me about your weekend", type: "SPEAKING", skill: "SPEAKING",
      objective: "Describe a past weekend in detail.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Answer aloud in the past simple. Add one extra detail to every answer.", "Past simple’da ovoz chiqarib javob bering. Har bir javobga bitta qo‘shimcha tafsilot qo‘shing.", "Отвечайте вслух в past simple. Добавляйте к каждому ответу одну деталь.") },
        {
          type: "speaking",
          prompts: ["Where were you last Saturday?", "What did you do in the morning?", "Who did you spend time with?", "Did you eat anything special?", "Was it a good weekend? Why?"],
          model: "Last Saturday I was at my grandparents' house in Chirchiq. In the morning I helped my grandmother in the garden — we picked tomatoes. I spent the afternoon with my cousins and we played football. In the evening we ate somsa from the tandoor. Yes, it was a great weekend, because I love the quiet life there.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Talk about last weekend for one minute, then compare with the model answer." }] }],
    },
    {
      slug: "u1-writing", title: "A short story about a trip", type: "WRITING", skill: "WRITING",
      objective: "Write about a past trip in order.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "writing",
          task: "Write about a trip or a day out you remember. Where did you go? Who did you go with? What did you do? How did you feel?",
          minWords: 60,
          model: "Two years ago I went to Chimgan with my class. We left Tashkent early in the morning by bus. First, we walked up the mountain for three hours. It was hard, but the view was beautiful. Then we had a picnic next to a small river. After lunch some of my friends swam in the cold water, but I didn't. In the evening we sang songs on the bus. I was very tired, but it was one of the best days of my life.",
        },
        { type: "tip", text: t("Put events in order with first, then, after that, in the end.", "Voqealarni first, then, after that, in the end so‘zlari bilan tartiblang.", "Расставляйте события по порядку: first, then, after that, in the end.") },
      ],
      exercises: [{ title: "Your story", instructions: "Write at least 60 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your story here.", minWords: 60 }] }],
    },
    {
      slug: "u1-workbook", title: "Practice: past simple", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 25,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("Where did you go last weekend?"), order("We didn't see the film."), order("The hotel was very nice.")] },
        {
          title: "Irregular verbs", instructions: "Type the past form.",
          questions: [
            gap("see → ___", ["saw"], IRR),
            gap("eat → ___", ["ate"], IRR),
            gap("take → ___", ["took"], IRR),
            gap("get → ___", ["got"], IRR),
          ],
        },
      ],
    },
    {
      slug: "u1-test", title: "Unit 1 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 2.", minutes: 15, xp: 60,
      blocks: [{ type: "intro", text: t("10 questions on Unit 1. You need 70% to open the next unit. You can try again.", "Unit 1 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 1. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 1 test", instructions: "Choose the correct answer.",
          questions: [
            mc("I ___ at home yesterday evening.", ["was", "were", "did", "am"], 0, WAS),
            mc("We ___ to Bukhara last summer.", ["go", "goed", "went", "gone"], 2, IRR),
            mc("She ___ her grandmother on Sunday.", ["visit", "visited", "visits", "visiting"], 1, ED),
            mc("They ___ the bus. They walked.", ["didn't take", "didn't took", "don't took", "weren't take"], 0, DIDNT),
            mc("___ you have a good time?", ["Were", "Did", "Was", "Do"], 1, DID_Q),
            mc("The film was very ___. I nearly fell asleep.", ["tired", "boring", "relaxed", "excited"], 1),
            mc("I started this job three years ___.", ["ago", "last", "before", "yesterday"], 0),
            mc("A: Was the test difficult? B: No, it ___.", ["didn't", "wasn't", "weren't", "isn't"], 1, WAS),
            mc("We ___ a lot of photos on our trip.", ["take", "taked", "took", "taken"], 2, IRR),
            mc("Choose the correct question.", ["Where you went?", "Where did you go?", "Where did you went?", "Where went you?"], 1, DID_Q),
          ],
        },
      ],
    },
  ],
};

/* ================================ UNIT 2 ================================ */

export const a2unit2: SeedUnit = {
  number: 2,
  title: "Right now",
  description: "Describe what is happening now. Grammar: present continuous vs present simple.",
  lessons: [
    {
      slug: "u2-vocabulary", title: "Clothes and the weather", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Describe clothes and the weather.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Learn 10 words to describe the weather and what people are wearing.", "Ob-havo va odamlar nima kiyganini tasvirlash uchun 10 ta so‘z o‘rganing.", "Выучите 10 слов, чтобы описывать погоду и одежду.") },
        {
          type: "vocab",
          words: [
            { en: "sunny", pos: "ADJECTIVE", ipa: "/ˈsʌni/", uz: "quyoshli", ru: "солнечный", example: "It's sunny today, let's go to the park." },
            { en: "rainy", pos: "ADJECTIVE", ipa: "/ˈreɪni/", uz: "yomg‘irli", ru: "дождливый", example: "Take an umbrella — it's rainy." },
            { en: "windy", pos: "ADJECTIVE", ipa: "/ˈwɪndi/", uz: "shamolli", ru: "ветреный", example: "It's very windy near the lake." },
            { en: "freezing", pos: "ADJECTIVE", ipa: "/ˈfriːzɪŋ/", uz: "juda sovuq", ru: "очень холодный, морозный", example: "In January it's freezing in Tashkent at night." },
            { en: "wear", pos: "VERB", ipa: "/weə(r)/", uz: "kiymoq (kiyib yurmoq)", ru: "носить, быть одетым", example: "She's wearing a red dress." },
            { en: "jacket", pos: "NOUN", ipa: "/ˈdʒækɪt/", uz: "kurtka, kamzul", ru: "куртка, пиджак", example: "Put on your jacket, it's cold." },
            { en: "trainers", pos: "NOUN", ipa: "/ˈtreɪnəz/", uz: "krossovka", ru: "кроссовки", example: "I wear trainers when I go running." },
            { en: "scarf", pos: "NOUN", ipa: "/skɑːf/", uz: "sharf", ru: "шарф", example: "My grandmother made this scarf for me." },
            { en: "umbrella", pos: "NOUN", ipa: "/ʌmˈbrelə/", uz: "soyabon", ru: "зонт", example: "Don't forget your umbrella." },
            { en: "at the moment", pos: "PHRASE", ipa: "/ət ðə ˈməʊmənt/", uz: "ayni paytda", ru: "в данный момент", example: "I'm reading a great book at the moment." },
          ],
        },
        { type: "tip", text: t("It's + weather adjective: It's sunny. It's raining (verb) = It's rainy (adjective).", "It’s + ob-havo sifati: It’s sunny. It’s raining (fe’l) = It’s rainy (sifat).", "It’s + прилагательное о погоде: It’s sunny. It’s raining (глагол) = It’s rainy (прилагательное).") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("It's -10°C outside. It's ___!", ["sunny", "freezing", "windy", "rainy"], 1),
            mc("Take an ___. It's going to rain.", ["umbrella", "trainers", "scarf", "jacket"], 0),
            mc("For football I need my ___.", ["scarf", "umbrella", "trainers", "jacket"], 2),
            mc("I'm very busy ___ — can I call you later?", ["at the moment", "yesterday", "ago", "last week"], 0),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("Today is ___. There isn't a cloud in the sky.", ["sunny"]),
            gap("What are you ___ to the party? Your blue dress?", ["wearing"]),
            gap("It's cold. Wear a ___ around your neck.", ["scarf"]),
          ],
        },
      ],
    },
    {
      slug: "u2-grammar", title: "Present continuous vs present simple", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Choose between the present continuous and the present simple.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "grammar",
          title: "I am working now / I work every day",
          explanation: t(
            "Use the present continuous (am / is / are + -ing) for actions happening now or around now: I'm studying for an exam this week. Use the present simple for habits, routines and facts: I study every evening. Time words help: now, at the moment, today → continuous; every day, usually, often → simple.",
            "Present continuous (am / is / are + -ing) hozir yoki shu kunlarda bo‘layotgan ish uchun: I’m studying for an exam this week. Present simple odatlar, muntazam ishlar va faktlar uchun: I study every evening. Vaqt so‘zlari yordam beradi: now, at the moment, today → continuous; every day, usually, often → simple. O‘zbek tilida ikkalasi ham “o‘qiyapman / o‘qiyman” — farqqa e’tibor bering.",
            "Present continuous (am / is / are + -ing) — для действий, происходящих сейчас или в этот период: I’m studying for an exam this week. Present simple — для привычек, распорядка и фактов: I study every evening. Подсказки: now, at the moment, today → continuous; every day, usually, often → simple. В русском обе формы переводятся как «занимаюсь» — обращайте внимание на контекст.",
          ),
          rules: [
            { form: "am / is / are + verb-ing (now)", example: "Look! It's snowing." },
            { form: "negative: am not / isn't / aren't + -ing", example: "She isn't working today." },
            { form: "question: Am / Is / Are … + -ing?", example: "What are you doing?" },
            { form: "present simple: habits and facts", example: "It snows a lot in Chimgan in winter." },
            { form: "state verbs: like, want, know, need (simple)", example: "I want a coffee. (not I'm wanting)" },
          ],
          mistakes: [
            { wrong: "Listen! She sings.", right: "Listen! She's singing.", why: PC },
            { wrong: "I'm going to the gym every Monday.", right: "I go to the gym every Monday.", why: PS_HABIT },
            { wrong: "I'm knowing the answer.", right: "I know the answer.", why: STATE },
          ],
        },
      ],
      exercises: [
        {
          title: "Make the continuous", instructions: "Type the present continuous form (e.g. is reading).",
          questions: [
            gap("Shh! The baby ___ (sleep).", ["is sleeping", "'s sleeping"], PC),
            gap("We ___ (wait) for the bus.", ["are waiting", "'re waiting"], PC),
            gap("I ___ (not / watch) TV. You can turn it off.", ["am not watching", "'m not watching"], PC),
            gap("___ you listening to me?", ["Are"], t("Question: Are you + -ing?", "So‘roq: Are you + -ing?", "Вопрос: Are you + -ing?")),
          ],
        },
        {
          title: "Simple or continuous?", instructions: "Choose the correct answer.",
          questions: [
            mc("Look! It ___.", ["snows", "is snowing", "snowing", "snow"], 1, PC),
            mc("It ___ a lot here in April.", ["rains", "is raining", "raining", "rain"], 0, PS_HABIT),
            mc("I ___ the answer to this question.", ["know", "am knowing", "knowing", "knows"], 0, STATE),
            mc("My brother usually ___ to work by metro.", ["is going", "goes", "go", "going"], 1, PS_HABIT),
            mc("Sorry, I can't talk. I ___ dinner.", ["cook", "cooks", "am cooking", "cooking"], 2, PC),
          ],
        },
      ],
    },
    {
      slug: "u2-reading", title: "Messages from a holiday", type: "READING", skill: "READING",
      objective: "Understand short messages about what is happening now.", minutes: 12, xp: 25,
      blocks: [
        { type: "intro", text: t("Read the messages Bekzod sends from a holiday. Then answer the questions.", "Bekzodning ta’tildan yuborgan xabarlarini o‘qing va savollarga javob bering.", "Прочитайте сообщения Бекзода из отпуска и ответьте на вопросы.") },
        {
          type: "reading", title: "Messages from a holiday",
          text: "Monday, 9:00 — Hi Mum! We're in Chimgan. It's freezing, but it's sunny and the mountains look amazing. Right now I'm sitting in a café and drinking hot tea. Dad is skiing with the instructor. He usually works all the time, so I'm happy he's relaxing!\nMonday, 15:30 — Now it's snowing a lot. Nobody is skiing at the moment. Lola is building a snowman with some children from Almaty. They don't speak Uzbek, but they're speaking a little English and Russian together.\nTuesday, 8:15 — We're having breakfast. The hotel serves fresh bread and honey every morning. Today we're taking the cable car to the top. I'm wearing two jackets and a scarf!",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("On Monday morning it was sunny.", "True"),
            tf("Bekzod's dad doesn't work very much normally.", "False", t("He usually works all the time.", "U odatda doim ishlaydi.", "Обычно он всё время работает.")),
            tf("In the afternoon people were skiing.", "False", t("Nobody is skiing at the moment.", "Ayni paytda hech kim chang‘i uchmayapti.", "Сейчас никто не катается.")),
            tf("The children from Almaty are eight years old.", "Not given"),
            tf("The hotel gives guests honey every morning.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("What is Lola doing on Monday afternoon?", ["skiing", "drinking tea", "building a snowman", "taking the cable car"], 2),
            mc("What are they doing on Tuesday?", ["going home", "taking the cable car", "visiting Almaty", "skiing with Dad"], 1),
          ],
        },
      ],
    },
    {
      slug: "u2-listening", title: "A phone call", type: "LISTENING", skill: "LISTENING",
      objective: "Understand what people are doing now and usually do.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Listen to Zarina calling her friend. Answer the questions.", "Zarinaning dugonasiga qo‘ng‘irog‘ini tinglang va savollarga javob bering.", "Послушайте звонок Зарины подруге и ответьте на вопросы.") },
        {
          type: "listening", title: "A phone call",
          script: "Zarina: Hi, Shoira! Are you busy?\nShoira: A little. I'm cooking dinner for my family.\nZarina: Oh, sorry! What are you making?\nShoira: Lagman. I usually cook on Wednesdays, because my mum works late.\nZarina: Nice. I'm sitting at the bus stop. The bus is late again, and it's raining.\nShoira: Oh no! Have you got an umbrella?\nZarina: No, I haven't. I'm wearing my new jacket, and now it's wet!\nShoira: Why don't you come here? We're eating at seven.\nZarina: Really? Thanks! I'm coming!",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("What is Shoira doing?", ["eating dinner", "cooking dinner", "waiting for a bus", "shopping"], 1),
            mc("Why does Shoira cook on Wednesdays?", ["Her mum works late.", "She loves cooking.", "Her sister is busy.", "It's a holiday."], 0),
            mc("Where is Zarina?", ["at home", "at work", "at the bus stop", "in a café"], 2),
            mc("What time are they eating?", ["at six", "at seven", "at eight", "at half past seven"], 1),
          ],
        },
      ],
    },
    {
      slug: "u2-speaking", title: "Describe a photo", type: "SPEAKING", skill: "SPEAKING",
      objective: "Describe what people are doing and wearing.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Think of a busy place you know (a market, a park, a station). Describe it as if you are looking at a photo now.", "O‘zingiz biladigan gavjum joyni tasavvur qiling (bozor, park, vokzal). Uni hozir rasmga qarab turgandek tasvirlang.", "Представьте знакомое оживлённое место (рынок, парк, вокзал). Опишите его так, будто сейчас смотрите на фотографию.") },
        {
          type: "speaking",
          prompts: ["Where is this place?", "What is the weather like?", "What are the people doing?", "What are they wearing?", "Do you often go there? What do you usually do?"],
          model: "This is Chorsu market on a Saturday morning. It's sunny but quite cold. A lot of people are buying fruit and bread. An old man is selling melons and he's talking to a customer. Two girls are wearing warm jackets and scarves. I often go there with my mother — we usually buy vegetables and fresh bread.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Describe the place for one minute, then compare with the model answer." }] }],
    },
    {
      slug: "u2-writing", title: "A message to a friend", type: "WRITING", skill: "WRITING",
      objective: "Write a message about what you are doing these days.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "writing",
          task: "Write a message to a friend you haven't seen for a long time. Tell them what you are doing these days (studies, work, hobbies) and what you usually do at the weekend.",
          minWords: 60,
          model: "Hi Kamila!\nHow are you? I'm sorry I didn't write for so long. I'm very busy at the moment because I'm preparing for my IELTS exam. I'm studying with a teacher three times a week and I'm reading English books in my free time. I'm also learning to drive! At the weekend I usually visit my grandparents, and on Sunday evenings I play volleyball with my cousins. What are you doing these days? Write soon!\nLove,\nNargiza",
        },
        { type: "tip", text: t("Use the present continuous for 'these days' (I'm studying a lot) and the present simple for routines (I usually…).", "“Shu kunlarda” uchun present continuous (I’m studying a lot), odatlar uchun present simple (I usually…).", "Для «в эти дни» — present continuous (I’m studying a lot), для привычек — present simple (I usually…).") },
      ],
      exercises: [{ title: "Your message", instructions: "Write at least 60 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your message here.", minWords: 60 }] }],
    },
    {
      slug: "u2-workbook", title: "Practice: now and every day", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 25,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("What are you doing now?"), order("It isn't raining today."), order("She usually wears trainers.")] },
        {
          title: "-ing spelling", instructions: "Type the -ing form.",
          questions: [
            gap("sit → ___", ["sitting"], t("Double the last consonant: sit → sitting.", "Oxirgi undosh ikkilanadi: sit → sitting.", "Последняя согласная удваивается: sit → sitting.")),
            gap("make → ___", ["making"], t("Drop -e: make → making.", "-e tushadi: make → making.", "-e выпадает: make → making.")),
            gap("run → ___", ["running"]),
            gap("study → ___", ["studying"]),
          ],
        },
      ],
    },
    {
      slug: "u2-test", title: "Unit 2 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 3.", minutes: 15, xp: 60,
      blocks: [{ type: "intro", text: t("10 questions on Unit 2. You need 70% to open the next unit. You can try again.", "Unit 2 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 2. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 2 test", instructions: "Choose the correct answer.",
          questions: [
            mc("Look! The children ___ in the snow.", ["play", "are playing", "plays", "is playing"], 1, PC),
            mc("My father ___ coffee every morning.", ["drinks", "is drinking", "drink", "drinking"], 0, PS_HABIT),
            mc("I ___ a new phone. Mine is broken.", ["need", "am needing", "needing", "needs"], 0, STATE),
            mc("What ___ you reading at the moment?", ["do", "are", "is", "does"], 1, PC),
            mc("She ___ working today. She's at home.", ["isn't", "doesn't", "aren't", "not"], 0, PC),
            mc("It's ___. Take an umbrella.", ["sunny", "rainy", "freezing", "windy"], 1),
            mc("I always wear ___ when I go running.", ["a scarf", "trainers", "an umbrella", "a dress"], 1),
            mc("It ___ a lot in Chimgan in winter.", ["snows", "is snowing", "snowing", "snow"], 0, PS_HABIT),
            mc("A: Are you listening? B: Yes, I ___.", ["do", "am", "listen", "is"], 1, PC),
            mc("Choose the correct sentence.", ["I'm wanting a drink.", "I want a drink.", "I wanting a drink.", "I am want a drink."], 1, STATE),
          ],
        },
      ],
    },
  ],
};
