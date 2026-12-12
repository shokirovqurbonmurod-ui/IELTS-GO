/**
 * IELTS GO — A2 Elementary, units 3–4. ORIGINAL content written for this platform
 * (no publisher text, exercise or audio is reproduced).
 */
import type { SeedUnit } from "./a1-course";
import { gap, mc, order, t, tf } from "./helpers";

const ER = t("Short adjectives: add -er (+ than): cheap → cheaper than.", "Qisqa sifatlar: -er qo‘shiladi (+ than): cheap → cheaper than.", "Короткие прилагательные: добавляем -er (+ than): cheap → cheaper than.");
const MORE = t("Long adjectives (2+ syllables, not ending in -y): more + adjective: more expensive.", "Uzun sifatlar (2+ bo‘g‘in, -y bilan tugamaydigan): more + sifat: more expensive.", "Длинные прилагательные (2+ слога, не на -y): more + прилагательное: more expensive.");
const IER = t("Adjectives ending in -y: -y → -ier / -iest: easy → easier → the easiest.", "-y bilan tugaydigan sifatlar: -y → -ier / -iest: easy → easier → the easiest.", "Прилагательные на -y: -y → -ier / -iest: easy → easier → the easiest.");
const EST = t("Superlatives: the + -est or the most: the biggest, the most beautiful.", "Orttirma daraja: the + -est yoki the most: the biggest, the most beautiful.", "Превосходная степень: the + -est или the most: the biggest, the most beautiful.");
const IRREG = t("Irregular: good → better → the best; bad → worse → the worst; far → further → the furthest.", "Noto‘g‘ri shakllar: good → better → the best; bad → worse → the worst; far → further → the furthest.", "Исключения: good → better → the best; bad → worse → the worst; far → further → the furthest.");
const GOING = t("be going to + verb for plans you have already decided: I'm going to study medicine.", "Oldindan qaror qilingan rejalar uchun be going to + fe’l: I’m going to study medicine.", "Для заранее решённых планов — be going to + глагол: I’m going to study medicine.");
const WILL = t("will + verb for predictions, promises and quick decisions: I think it will rain. I'll help you!", "Bashorat, va’da va shu zahoti qilingan qaror uchun will + fe’l: I think it will rain. I’ll help you!", "Для предсказаний, обещаний и спонтанных решений — will + глагол: I think it will rain. I’ll help you!");
const WONT = t("Negative of will: won't (will not) + verb.", "will inkori: won’t (will not) + fe’l.", "Отрицание will: won’t (will not) + глагол.");

/* ================================ UNIT 3 ================================ */

export const a2unit3: SeedUnit = {
  number: 3,
  title: "Cities and places",
  description: "Compare places and things. Grammar: comparative and superlative adjectives.",
  lessons: [
    {
      slug: "u3-vocabulary", title: "Describing places", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Use adjectives to describe cities and places.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Learn 10 adjectives to describe and compare places.", "Joylarni tasvirlash va taqqoslash uchun 10 ta sifat o‘rganing.", "Выучите 10 прилагательных, чтобы описывать и сравнивать места.") },
        {
          type: "vocab",
          words: [
            { en: "crowded", pos: "ADJECTIVE", ipa: "/ˈkraʊdɪd/", uz: "gavjum, odam ko‘p", ru: "многолюдный", example: "The metro is very crowded at 8 a.m." },
            { en: "quiet", pos: "ADJECTIVE", ipa: "/ˈkwaɪət/", uz: "tinch, sokin", ru: "тихий", example: "Our village is quieter than the city." },
            { en: "modern", pos: "ADJECTIVE", ipa: "/ˈmɒdn/", uz: "zamonaviy", ru: "современный", example: "Tashkent City has a lot of modern buildings." },
            { en: "ancient", pos: "ADJECTIVE", ipa: "/ˈeɪnʃənt/", uz: "qadimiy", ru: "древний", example: "Bukhara is an ancient city." },
            { en: "expensive", pos: "ADJECTIVE", ipa: "/ɪkˈspensɪv/", uz: "qimmat", ru: "дорогой", example: "Hotels in the centre are more expensive." },
            { en: "cheap", pos: "ADJECTIVE", ipa: "/tʃiːp/", uz: "arzon", ru: "дешёвый", example: "Fruit is cheap in summer." },
            { en: "dangerous", pos: "ADJECTIVE", ipa: "/ˈdeɪndʒərəs/", uz: "xavfli", ru: "опасный", example: "This road is dangerous at night." },
            { en: "polluted", pos: "ADJECTIVE", ipa: "/pəˈluːtɪd/", uz: "ifloslangan", ru: "загрязнённый", example: "Big cities are often polluted." },
            { en: "population", pos: "NOUN", ipa: "/ˌpɒpjuˈleɪʃn/", uz: "aholi", ru: "население", example: "The population of Tashkent is about three million." },
            { en: "capital", pos: "NOUN", ipa: "/ˈkæpɪtl/", uz: "poytaxt", ru: "столица", example: "Tashkent is the capital of Uzbekistan." },
          ],
        },
        { type: "tip", text: t("Opposites help you remember: crowded ↔ quiet, modern ↔ ancient, expensive ↔ cheap.", "Zid ma’noli juftliklar eslab qolishga yordam beradi: crowded ↔ quiet, modern ↔ ancient, expensive ↔ cheap.", "Антонимы помогают запомнить: crowded ↔ quiet, modern ↔ ancient, expensive ↔ cheap.") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("Samarkand is more than 2,500 years old. It's very ___.", ["modern", "ancient", "cheap", "crowded"], 1),
            mc("There are too many cars, and the air is ___.", ["quiet", "polluted", "cheap", "ancient"], 1),
            mc("Paris is the ___ of France.", ["population", "capital", "village", "country"], 1),
            mc("This phone costs 20 million sum. It's very ___.", ["cheap", "expensive", "quiet", "polluted"], 1),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("The market is always ___ on Saturdays — there are thousands of people.", ["crowded"]),
            gap("The ___ of our town is about 50,000 people.", ["population"]),
            gap("Don't swim here. The river is ___.", ["dangerous"]),
          ],
        },
      ],
    },
    {
      slug: "u3-grammar", title: "Comparatives and superlatives", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Compare two or more things.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "grammar",
          title: "bigger than / the biggest",
          explanation: t(
            "To compare two things, use a comparative + than: Tashkent is bigger than Andijan. Short adjectives take -er; long ones take more. To say something is number one in a group, use the + superlative: Tashkent is the biggest city in Uzbekistan. Learn the irregular forms: good, better, the best; bad, worse, the worst.",
            "Ikki narsani taqqoslash uchun qiyosiy daraja + than: Tashkent is bigger than Andijan. Qisqa sifatlarga -er, uzunlariga more qo‘shiladi. Biror narsa guruhda birinchi ekanini aytish uchun the + orttirma daraja: Tashkent is the biggest city in Uzbekistan. O‘zbek tilidagi “eng” = the …-est / the most. Noto‘g‘ri shakllarni yodlang: good, better, the best; bad, worse, the worst.",
            "Чтобы сравнить два предмета, используем сравнительную степень + than: Tashkent is bigger than Andijan. К коротким прилагательным добавляем -er, к длинным — more. Чтобы сказать «самый», используем the + превосходную степень: Tashkent is the biggest city in Uzbekistan. Запомните исключения: good, better, the best; bad, worse, the worst.",
          ),
          rules: [
            { form: "short: adjective + -er than", example: "My flat is smaller than yours." },
            { form: "long: more + adjective + than", example: "Taxis are more expensive than buses." },
            { form: "-y → -ier / the -iest", example: "Maths is easier than physics." },
            { form: "the + -est / the most + adjective", example: "It's the most beautiful mosque in the city." },
            { form: "good → better → the best; bad → worse → the worst", example: "This is the best café in town." },
          ],
          mistakes: [
            { wrong: "Bukhara is more old than Tashkent.", right: "Bukhara is older than Tashkent.", why: ER },
            { wrong: "This is the more expensive hotel.", right: "This is the most expensive hotel.", why: EST },
            { wrong: "My English is more good now.", right: "My English is better now.", why: IRREG },
          ],
        },
      ],
      exercises: [
        {
          title: "Comparatives", instructions: "Type the comparative form (e.g. cheaper, more modern).",
          questions: [
            gap("A bus is ___ (cheap) than a taxi.", ["cheaper"], ER),
            gap("This exercise is ___ (easy) than the last one.", ["easier"], IER),
            gap("Tashkent is ___ (modern) than Khiva.", ["more modern"], MORE),
            gap("The weather today is ___ (bad) than yesterday.", ["worse"], IRREG),
            gap("Big cities are ___ (polluted) than villages.", ["more polluted"], MORE),
          ],
        },
        {
          title: "Superlatives", instructions: "Choose the correct answer.",
          questions: [
            mc("Mount Everest is ___ mountain in the world.", ["the higher", "the highest", "highest", "more high"], 1, EST),
            mc("It was ___ day of my life!", ["the best", "the better", "the goodest", "best"], 0, IRREG),
            mc("This is ___ restaurant in the city.", ["the most expensive", "the expensivest", "more expensive", "most expensive than"], 0, EST),
            mc("Lola is ___ girl in our class.", ["the funnier", "the funniest", "the most funny", "funniest"], 1, IER),
            mc("Choose the correct sentence.", ["A car is faster that a bike.", "A car is faster than a bike.", "A car is more fast than a bike.", "A car is fastest than a bike."], 1, ER),
          ],
        },
      ],
    },
    {
      slug: "u3-reading", title: "Two cities, two lives", type: "READING", skill: "READING",
      objective: "Understand a text that compares two places.", minutes: 12, xp: 25,
      blocks: [
        { type: "intro", text: t("Read Shohrux's article comparing his hometown and the capital. Then answer the questions.", "Shohruxning tug‘ilgan shahri va poytaxtni taqqoslagan maqolasini o‘qing va savollarga javob bering.", "Прочитайте статью Шохруха, где он сравнивает родной город и столицу, и ответьте на вопросы.") },
        {
          type: "reading", title: "Two cities, two lives",
          text: "I grew up in Termez, in the south of Uzbekistan, but two years ago I moved to Tashkent to study at university. The two cities are very different. Tashkent is much bigger and more modern. It has the biggest metro system in Central Asia, so travelling around is easy and cheap. But it's also more crowded and more polluted than Termez, especially in summer. Life in Tashkent is more expensive too: my small room costs more than my parents' whole house! Termez is quieter and the people are friendlier — everyone knows everyone. It's also hotter: in July it's often 45°C. For me, Tashkent is the best place to study, but Termez is the best place to relax.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Shohrux moved to Tashkent two years ago.", "True"),
            tf("Termez is more polluted than Tashkent.", "False", t("Tashkent is more polluted.", "Toshkent ko‘proq ifloslangan.", "Ташкент более загрязнён.")),
            tf("Shohrux's room in Tashkent is cheap.", "False", t("It costs more than his parents' house.", "U ota-onasining uyidan ham qimmat.", "Она стоит дороже, чем дом его родителей.")),
            tf("Shohrux studies medicine.", "Not given"),
            tf("Termez is hotter than Tashkent.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("Why is travelling in Tashkent easy?", ["Taxis are cheap.", "It has a big metro system.", "It's a small city.", "Everyone has a car."], 1),
            mc("What does Shohrux say about people in Termez?", ["They are busier.", "They are friendlier.", "They are richer.", "They are younger."], 1),
          ],
        },
      ],
    },
    {
      slug: "u3-listening", title: "Choosing a hotel", type: "LISTENING", skill: "LISTENING",
      objective: "Understand comparisons in a conversation.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("A couple is choosing a hotel in Khiva. Listen and answer the questions.", "Er-xotin Xivada mehmonxona tanlamoqda. Tinglang va savollarga javob bering.", "Пара выбирает гостиницу в Хиве. Послушайте и ответьте на вопросы.") },
        {
          type: "listening", title: "Choosing a hotel",
          script: "Anvar: OK, there are two hotels. The Silk Road Hotel is inside the old city.\nGulnora: That's the most interesting place! How much is it?\nAnvar: Sixty dollars a night. The Oasis Hotel is cheaper — forty dollars. But it's further from the old city.\nGulnora: How far?\nAnvar: About twenty minutes on foot. But the rooms at the Oasis are bigger, and it has a swimming pool.\nGulnora: A pool! It's the hottest month of the year…\nAnvar: True. But the Silk Road Hotel has better reviews. People say the breakfast is the best in Khiva.\nGulnora: Hmm. Let's take the Silk Road. We can walk everywhere.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("How much is the Silk Road Hotel?", ["$40 a night", "$50 a night", "$60 a night", "$20 a night"], 2),
            mc("Which hotel has bigger rooms?", ["the Silk Road", "the Oasis", "they are the same", "we don't know"], 1),
            mc("What is special about the Silk Road Hotel's breakfast?", ["It's free.", "It's the best in Khiva.", "It's very early.", "It's in the garden."], 1),
            mc("Which hotel do they choose?", ["the Oasis", "the Silk Road", "neither", "both"], 1),
          ],
        },
      ],
    },
    {
      slug: "u3-speaking", title: "Compare two places", type: "SPEAKING", skill: "SPEAKING",
      objective: "Compare places using comparatives and superlatives.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Choose two places you know (two cities, two parks, two schools). Answer aloud.", "O‘zingiz biladigan ikki joyni tanlang (ikki shahar, ikki park, ikki maktab). Ovoz chiqarib javob bering.", "Выберите два знакомых места (два города, два парка, две школы). Ответьте вслух.") },
        {
          type: "speaking",
          prompts: ["Which place is bigger?", "Which one is more expensive?", "Which one is quieter?", "What is the best thing about each place?", "Which place do you prefer? Why?"],
          model: "I want to compare Tashkent and my grandparents' village. Tashkent is much bigger and it's more expensive, of course. The village is quieter and the air is cleaner. The best thing about Tashkent is the metro — it's very fast. The best thing about the village is the fruit from the garden. I prefer the village in summer, but the city is better for work.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Compare your two places for one minute, then compare with the model answer." }] }],
    },
    {
      slug: "u3-writing", title: "A city guide", type: "WRITING", skill: "WRITING",
      objective: "Write a short guide to a city.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "writing",
          task: "Write a short guide to a city in your country for tourists. Where is it? What are the best places to visit? What is the best time to go? Where is the cheapest or best food?",
          minWords: 60,
          model: "Bukhara is one of the oldest cities in Central Asia. It's in the centre of Uzbekistan and you can get there from Tashkent by fast train in about four hours. The most famous place is the Kalon Minaret, but the old trading domes are more interesting for shopping. The best time to visit is April or October, because summer is very hot. For the best plov, go to a small café near Lyabi-Hauz — it's cheaper than the big restaurants and the food is better.",
        },
        { type: "tip", text: t("Use superlatives to recommend: the best time, the most famous place, the cheapest food.", "Tavsiya uchun orttirma darajadan foydalaning: the best time, the most famous place, the cheapest food.", "Используйте превосходную степень для рекомендаций: the best time, the most famous place, the cheapest food.") },
      ],
      exercises: [{ title: "Your guide", instructions: "Write at least 60 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your city guide here.", minWords: 60 }] }],
    },
    {
      slug: "u3-workbook", title: "Practice: comparing", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 25,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("Tashkent is bigger than Samarkand."), order("This is the cheapest hotel."), order("Is English easier than Russian?")] },
        {
          title: "Superlative forms", instructions: "Type the superlative with the (e.g. the biggest).",
          questions: [
            gap("big → ___", ["the biggest"], t("One vowel + one consonant: double it. big → the biggest.", "Bitta unli + bitta undosh: undosh ikkilanadi. big → the biggest.", "Одна гласная + одна согласная: удваиваем. big → the biggest.")),
            gap("happy → ___", ["the happiest"], IER),
            gap("good → ___", ["the best"], IRREG),
            gap("interesting → ___", ["the most interesting"], EST),
          ],
        },
      ],
    },
    {
      slug: "u3-test", title: "Unit 3 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 4.", minutes: 15, xp: 60,
      blocks: [{ type: "intro", text: t("10 questions on Unit 3. You need 70% to open the next unit. You can try again.", "Unit 3 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 3. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 3 test", instructions: "Choose the correct answer.",
          questions: [
            mc("My brother is ___ than me.", ["tall", "taller", "tallest", "more tall"], 1, ER),
            mc("Gold is ___ than silver.", ["expensiver", "more expensive", "most expensive", "the expensive"], 1, MORE),
            mc("This is ___ film I know.", ["the funniest", "the funnier", "funniest", "most funny"], 0, IER),
            mc("Today is ___ than yesterday — it's raining and cold.", ["badder", "worse", "the worst", "more bad"], 1, IRREG),
            mc("Tashkent is ___ city in Uzbekistan.", ["the bigger", "bigger", "the biggest", "most big"], 2, EST),
            mc("Bukhara is a very ___ city — more than 2,000 years old.", ["modern", "ancient", "polluted", "crowded"], 1),
            mc("Tashkent is the ___ of Uzbekistan.", ["population", "capital", "village", "country"], 1),
            mc("A: Is the metro cheaper than a taxi? B: Yes, it's much ___.", ["cheap", "cheaper", "the cheapest", "more cheap"], 1, ER),
            mc("It was ___ meal of the holiday.", ["the best", "the better", "better", "the goodest"], 0, IRREG),
            mc("Choose the correct sentence.", ["Khiva is more small than Tashkent.", "Khiva is smaller than Tashkent.", "Khiva is smallest than Tashkent.", "Khiva is the smaller than Tashkent."], 1, ER),
          ],
        },
      ],
    },
  ],
};

/* ================================ UNIT 4 ================================ */

export const a2unit4: SeedUnit = {
  number: 4,
  title: "Plans and predictions",
  description: "Talk about the future. Grammar: be going to and will.",
  lessons: [
    {
      slug: "u4-vocabulary", title: "Life plans and celebrations", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Talk about plans for the future.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Learn 10 words and phrases to talk about your future plans.", "Kelajakdagi rejalaringiz haqida gapirish uchun 10 ta so‘z va ibora o‘rganing.", "Выучите 10 слов и выражений, чтобы говорить о планах на будущее.") },
        {
          type: "vocab",
          words: [
            { en: "plan", pos: "NOUN", ipa: "/plæn/", uz: "reja", ru: "план", example: "What are your plans for the summer?" },
            { en: "graduate", pos: "VERB", ipa: "/ˈɡrædʒueɪt/", uz: "o‘qishni tamomlamoq", ru: "окончить (учебное заведение)", example: "My sister is going to graduate next year." },
            { en: "get a job", pos: "PHRASE", ipa: "/ɡet ə dʒɒb/", uz: "ishga joylashmoq", ru: "устроиться на работу", example: "I want to get a job in a bank." },
            { en: "save money", pos: "PHRASE", ipa: "/seɪv ˈmʌni/", uz: "pul yig‘moq", ru: "копить деньги", example: "I'm saving money for a new laptop." },
            { en: "abroad", pos: "ADVERB", ipa: "/əˈbrɔːd/", uz: "chet elda, chet elga", ru: "за границей, за границу", example: "He's going to study abroad." },
            { en: "celebrate", pos: "VERB", ipa: "/ˈselɪbreɪt/", uz: "nishonlamoq", ru: "праздновать", example: "We celebrate Navruz in March." },
            { en: "invite", pos: "VERB", ipa: "/ɪnˈvaɪt/", uz: "taklif qilmoq", ru: "приглашать", example: "I'm going to invite all my friends." },
            { en: "probably", pos: "ADVERB", ipa: "/ˈprɒbəbli/", uz: "ehtimol", ru: "вероятно", example: "It will probably rain tomorrow." },
            { en: "future", pos: "NOUN", ipa: "/ˈfjuːtʃə(r)/", uz: "kelajak", ru: "будущее", example: "In the future, cars will drive themselves." },
            { en: "dream", pos: "NOUN", ipa: "/driːm/", uz: "orzu", ru: "мечта", example: "My dream is to visit Japan." },
          ],
        },
        { type: "tip", text: t("Collocations: make a plan, have a dream, save money, get a job, study abroad.", "Birikmalar: make a plan, have a dream, save money, get a job, study abroad.", "Устойчивые сочетания: make a plan, have a dream, save money, get a job, study abroad.") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("After university I want to ___ in an IT company.", ["get a job", "graduate", "celebrate", "invite"], 0),
            mc("She wants to study ___, in Korea.", ["abroad", "future", "probably", "dream"], 0),
            mc("We ___ my grandfather's 80th birthday with a big party.", ["saved", "celebrated", "graduated", "invited"], 1),
            mc("I'm not sure, but I'll ___ come to the party.", ["probably", "abroad", "future", "plan"], 0),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("I'm going to ___ money for a car.", ["save"]),
            gap("My ___ is to become a doctor.", ["dream"]),
            gap("Let's ___ Jasur to dinner on Friday.", ["invite"]),
          ],
        },
      ],
    },
    {
      slug: "u4-grammar", title: "be going to and will", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Talk about plans, predictions and decisions.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "grammar",
          title: "I'm going to… / I'll…",
          explanation: t(
            "Use be going to for plans and intentions you decided before: I'm going to learn Korean next year. Use will for predictions (I think it will be hot), promises (I'll call you) and decisions you make at the moment of speaking (The phone is ringing — I'll answer it). Negative: I'm not going to… / I won't…",
            "Oldindan qaror qilingan reja va niyatlar uchun be going to: I’m going to learn Korean next year. will esa bashorat (I think it will be hot), va’da (I’ll call you) va gapirayotgan paytda qilingan qaror uchun ishlatiladi (The phone is ringing — I’ll answer it). Inkor: I’m not going to… / I won’t…",
            "Be going to — для планов и намерений, о которых вы решили заранее: I’m going to learn Korean next year. will — для предсказаний (I think it will be hot), обещаний (I’ll call you) и решений, принятых в момент речи (The phone is ringing — I’ll answer it). Отрицание: I’m not going to… / I won’t…",
          ),
          rules: [
            { form: "am / is / are going to + verb (plan)", example: "We're going to visit Samarkand in May." },
            { form: "will ('ll) + verb (prediction / promise)", example: "Don't worry, you'll pass the exam." },
            { form: "I'll + verb (decision now)", example: "It's cold. I'll close the window." },
            { form: "negative: not going to / won't", example: "I won't tell anyone." },
            { form: "question: Are you going to…? / Will you…?", example: "Will you help me with this bag?" },
          ],
          mistakes: [
            { wrong: "I will to study abroad.", right: "I will study abroad.", why: WILL },
            { wrong: "She going to buy a car.", right: "She is going to buy a car.", why: GOING },
            { wrong: "I'm not will come.", right: "I won't come.", why: WONT },
          ],
        },
      ],
      exercises: [
        {
          title: "going to", instructions: "Type the correct form of be going to (e.g. is going to).",
          questions: [
            gap("Look at the clouds! It ___ rain.", ["is going to", "'s going to"], GOING),
            gap("We ___ have a party on Saturday.", ["are going to", "'re going to"], GOING),
            gap("I ___ study medicine at university.", ["am going to", "'m going to"], GOING),
            gap("He ___ (not) buy a new phone this year.", ["isn't going to", "is not going to", "'s not going to"], GOING),
          ],
        },
        {
          title: "going to or will?", instructions: "Choose the best answer.",
          questions: [
            mc("A: I'm thirsty. B: I ___ get you some water.", ["'ll", "'m going to", "will to", "going to"], 0, WILL),
            mc("I've got the tickets! We ___ fly to Istanbul in June.", ["will", "are going to", "won't", "going"], 1, GOING),
            mc("I think computers ___ be cheaper in the future.", ["will", "are going", "going to", "won't to"], 0, WILL),
            mc("Don't worry, I ___ tell your secret.", ["won't", "am not going", "will not to", "don't"], 0, WONT),
            mc("Choose the correct question.", ["Are you going visit Aziz?", "Are you going to visit Aziz?", "Do you going to visit Aziz?", "Will you to visit Aziz?"], 1, GOING),
          ],
        },
      ],
    },
    {
      slug: "u4-reading", title: "My plans after school", type: "READING", skill: "READING",
      objective: "Understand a text about future plans.", minutes: 12, xp: 25,
      blocks: [
        { type: "intro", text: t("Read three students' plans for the future. Then answer the questions.", "Uch o‘quvchining kelajak rejalari haqida o‘qing va savollarga javob bering.", "Прочитайте о планах трёх учеников на будущее и ответьте на вопросы.") },
        {
          type: "reading", title: "My plans after school",
          text: "Komila (17): I'm going to finish school in June. Then I'm going to apply to a medical university in Tashkent. It's very difficult to get in, so I'm studying chemistry every evening. I think I'll be a good doctor because I like helping people.\n\nOtabek (18): I'm not going to go to university this year. My uncle has a small IT company, and I'm going to work there and save money. Next year I'm going to study computer science abroad, probably in Germany. I think programming will be even more important in the future.\n\nMalika (16): I don't have a clear plan yet! My parents want me to be a lawyer, but my dream is to open a café. Maybe I'll study business. One thing is sure: I'm going to improve my English this summer, because I'll need it for anything I do.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Komila is going to finish school in June.", "True"),
            tf("Otabek is going to university this year.", "False", t("He isn't going to go to university this year.", "U bu yil universitetga bormoqchi emas.", "В этом году он не собирается поступать.")),
            tf("Otabek's uncle lives in Germany.", "Not given"),
            tf("Malika has a clear plan.", "False", t("She doesn't have a clear plan yet.", "Uning hali aniq rejasi yo‘q.", "У неё пока нет чёткого плана.")),
            tf("Malika is going to work on her English this summer.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("Why is Komila studying chemistry every evening?", ["She loves chemistry.", "It's hard to get into medical university.", "Her parents are doctors.", "She has a test tomorrow."], 1),
            mc("What is Malika's dream?", ["to be a lawyer", "to open a café", "to study abroad", "to be a doctor"], 1),
          ],
        },
      ],
    },
    {
      slug: "u4-listening", title: "Planning a Navruz party", type: "LISTENING", skill: "LISTENING",
      objective: "Understand plans and quick decisions.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Two friends are planning a Navruz party. Listen and answer the questions.", "Ikki do‘st Navro‘z bayramini rejalashtirmoqda. Tinglang va savollarga javob bering.", "Два друга планируют праздник Навруз. Послушайте и ответьте на вопросы.") },
        {
          type: "listening", title: "Planning a Navruz party",
          script: "Sardor: So, the party is on the twenty-first. How many people are we going to invite?\nNilufar: About twenty. My mum is going to make sumalak — she starts the night before.\nSardor: Great! What about music?\nNilufar: My cousin is going to bring his speakers.\nSardor: And the food? Sumalak isn't enough!\nNilufar: Hmm, we haven't got any plans for that yet.\nSardor: OK, I'll make somsa. I'm good at that.\nNilufar: Perfect. And I'll buy fruit and drinks.\nSardor: Do you think it will rain?\nNilufar: The forecast says it will be sunny, so we're going to have the party in the garden.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("When is the party?", ["on the 12th", "on the 20th", "on the 21st", "on the 31st"], 2),
            mc("Who is going to make sumalak?", ["Sardor", "Nilufar", "Nilufar's mum", "Nilufar's cousin"], 2),
            mc("What does Sardor decide to make?", ["sumalak", "somsa", "plov", "a cake"], 1),
            mc("Where are they going to have the party?", ["in a café", "in the garden", "at school", "in the park"], 1),
          ],
        },
      ],
    },
    {
      slug: "u4-speaking", title: "Your future plans", type: "SPEAKING", skill: "SPEAKING",
      objective: "Talk about plans, hopes and predictions.", minutes: 10, xp: 25,
      blocks: [
        { type: "intro", text: t("Answer aloud. Use going to for plans and will for predictions.", "Ovoz chiqarib javob bering. Rejalar uchun going to, bashoratlar uchun will dan foydalaning.", "Ответьте вслух. Для планов используйте going to, для предсказаний — will.") },
        {
          type: "speaking",
          prompts: ["What are you going to do this weekend?", "What are your plans for next year?", "Are you going to study or work abroad one day?", "How do you think your city will change in ten years?", "What is your biggest dream?"],
          model: "This weekend I'm going to visit my cousins in Jizzakh. Next year I'm going to take the IELTS exam — I need 6.5 for university. I'm not sure about living abroad, but I'd like to study in the UK for one year. I think Tashkent will be much bigger in ten years and there will be more metro lines. My biggest dream is to start my own company.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Answer all five questions aloud, then compare with the model answer." }] }],
    },
    {
      slug: "u4-writing", title: "An invitation", type: "WRITING", skill: "WRITING",
      objective: "Write an invitation with plans and details.", minutes: 15, xp: 25,
      blocks: [
        {
          type: "writing",
          task: "You are going to have a party (a birthday, a graduation or a holiday). Write an email to invite a friend. Say when and where it is, what you are going to do, and what you will prepare.",
          minWords: 60,
          model: "Hi Davron,\nI finally graduated! I'm going to have a small party to celebrate on Saturday, 14th June, at my house. It's going to start at six o'clock. We're going to have dinner in the garden and then play some games. My mum is going to cook plov, and I'll make a big fruit salad. My brother will bring his guitar, so there will be music too. Please come — it won't be the same without you! Can you tell me by Thursday?\nSee you soon,\nAkmal",
        },
        { type: "tip", text: t("An invitation answers: What? When? Where? What are we going to do? Ask for a reply at the end.", "Taklifnoma savollarga javob beradi: Nima? Qachon? Qayerda? Nima qilamiz? Oxirida javob so‘rang.", "Приглашение отвечает на вопросы: Что? Когда? Где? Что будем делать? В конце попросите ответить.") },
      ],
      exercises: [{ title: "Your invitation", instructions: "Write at least 60 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your invitation here.", minWords: 60 }] }],
    },
    {
      slug: "u4-workbook", title: "Practice: future forms", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 25,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("What are you going to do?"), order("I think it will be sunny."), order("We aren't going to invite him.")] },
        {
          title: "will or won't?", instructions: "Type will or won't.",
          questions: [
            gap("Take a jacket. It ___ be cold in the mountains.", ["will"], WILL),
            gap("I promise I ___ be late again.", ["won't", "will not"], WONT),
            gap("Don't worry. The test ___ be difficult — it's only ten questions.", ["won't", "will not"], WONT),
            gap("A: The bag is heavy. B: I ___ help you.", ["will", "'ll"], WILL),
          ],
        },
      ],
    },
    {
      slug: "u4-test", title: "Unit 4 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to finish the unit.", minutes: 15, xp: 60,
      blocks: [{ type: "intro", text: t("10 questions on Unit 4. You need 70% to pass. You can try again.", "Unit 4 bo‘yicha 10 ta savol. O‘tish uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 4. Для сдачи нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 4 test", instructions: "Choose the correct answer.",
          questions: [
            mc("I've decided. I ___ study engineering.", ["am going to", "will to", "going to", "am go to"], 0, GOING),
            mc("A: There's no milk. B: OK, I ___ buy some.", ["'ll", "'m going", "going to", "will to"], 0, WILL),
            mc("I think it ___ snow tonight.", ["will", "is going", "goes to", "won't to"], 0, WILL),
            mc("They ___ going to move to Samarkand.", ["is", "are", "will", "do"], 1, GOING),
            mc("Don't worry, I ___ forget your birthday.", ["won't", "don't", "am not", "not will"], 0, WONT),
            mc("My brother wants to study ___, in Japan.", ["abroad", "future", "probably", "plan"], 0),
            mc("We're going to ___ Navruz with our neighbours.", ["celebrate", "graduate", "save", "invite"], 0),
            mc("A: Are you going to invite Lola? B: Yes, I ___.", ["am", "will", "do", "going"], 0, GOING),
            mc("I'm saving ___ for a new bike.", ["money", "plan", "job", "dream"], 0),
            mc("Choose the correct sentence.", ["She will to call you.", "She will call you.", "She wills call you.", "She will calls you."], 1, WILL),
          ],
        },
      ],
    },
  ],
};
