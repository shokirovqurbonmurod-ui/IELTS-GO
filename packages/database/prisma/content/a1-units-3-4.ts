/**
 * IELTS GO — A1 units 3–4. ORIGINAL content written for this platform
 * (no publisher text, exercise or audio is reproduced).
 */
import type { SeedUnit } from "./a1-course";
import { gap, mc, order, t, tf } from "./helpers";

const PS_I = t("I / you / we / they + verb: I work.", "I / you / we / they + fe’l: I work.", "I / you / we / they + глагол: I work.");
const PS_HE = t("he / she / it + verb + -s: she works.", "he / she / it bilan fe’lga -s qo‘shiladi: she works.", "С he / she / it к глаголу добавляется -s: she works.");
const PS_ES = t("After -ch, -sh, -s, -x, -o add -es: watches, goes.", "-ch, -sh, -s, -x, -o dan keyin -es qo‘shiladi: watches, goes.", "После -ch, -sh, -s, -x, -o добавляем -es: watches, goes.");
const PS_DOESNT = t("Negative with he / she / it: doesn't + verb (no -s): she doesn't work.", "he / she / it inkori: doesn’t + fe’l (-s siz): she doesn’t work.", "Отрицание с he / she / it: doesn’t + глагол (без -s): she doesn’t work.");
const PS_DO = t("Questions: Do I / you / we / they…? Does he / she / it…?", "So‘roq: Do I / you / we / they…? Does he / she / it…?", "Вопрос: Do I / you / we / they…? Does he / she / it…?");
const THERE_IS = t("there is + one thing (singular).", "Bitta narsa uchun there is.", "Для одного предмета — there is.");
const THERE_ARE = t("there are + two or more things (plural).", "Ikki va undan ortiq narsa uchun there are.", "Для двух и более предметов — there are.");
const ANY = t("Use any in negatives and questions with plural nouns: Are there any…? There aren't any…", "Inkor va so‘roqda ko‘plikdagi otlar bilan any ishlatiladi: Are there any…? There aren’t any…", "В отрицаниях и вопросах с существительными во множественном числе — any: Are there any…? There aren’t any…");

/* ================================ UNIT 3 ================================ */

export const unit3: SeedUnit = {
  number: 3,
  title: "Every day",
  description: "Talk about your daily routine. Grammar: present simple (positive, negative, questions).",
  lessons: [
    {
      slug: "u3-vocabulary", title: "Daily routine", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Name everyday activities.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Learn 10 words and phrases to talk about your day.", "Kuningiz haqida gapirish uchun 10 ta so‘z va ibora o‘rganing.", "Выучите 10 слов и выражений, чтобы рассказывать о своём дне.") },
        {
          type: "vocab",
          words: [
            { en: "get up", pos: "PHRASAL_VERB", ipa: "/ɡet ʌp/", uz: "o‘rnidan turmoq", ru: "вставать", example: "I get up at seven o'clock." },
            { en: "have breakfast", pos: "PHRASE", ipa: "/hæv ˈbrekfəst/", uz: "nonushta qilmoq", ru: "завтракать", example: "We have breakfast at home." },
            { en: "go to school", pos: "PHRASE", ipa: "/ɡəʊ tə skuːl/", uz: "maktabga bormoq", ru: "ходить в школу", example: "My brother goes to school by bus." },
            { en: "start", pos: "VERB", ipa: "/stɑːt/", uz: "boshlanmoq, boshlamoq", ru: "начинать(ся)", example: "Lessons start at half past eight." },
            { en: "finish", pos: "VERB", ipa: "/ˈfɪnɪʃ/", uz: "tugamoq, tugatmoq", ru: "заканчивать(ся)", example: "School finishes at two." },
            { en: "have lunch", pos: "PHRASE", ipa: "/hæv lʌntʃ/", uz: "tushlik qilmoq", ru: "обедать", example: "I have lunch with my friends." },
            { en: "do homework", pos: "PHRASE", ipa: "/duː ˈhəʊmwɜːk/", uz: "uy vazifasini bajarmoq", ru: "делать домашнее задание", example: "She does her homework after dinner." },
            { en: "watch TV", pos: "PHRASE", ipa: "/wɒtʃ ˌtiː ˈviː/", uz: "televizor ko‘rmoq", ru: "смотреть телевизор", example: "My grandfather watches TV in the evening." },
            { en: "go to bed", pos: "PHRASE", ipa: "/ɡəʊ tə bed/", uz: "uxlashga yotmoq", ru: "ложиться спать", example: "I go to bed at ten." },
            { en: "usually", pos: "ADVERB", ipa: "/ˈjuːʒuəli/", uz: "odatda", ru: "обычно", example: "I usually walk to school." },
          ],
        },
        { type: "tip", text: t("Time: at seven o'clock, at half past eight (8:30), at quarter to nine (8:45).", "Vaqt: at seven o’clock (7:00), at half past eight (8:30), at quarter to nine (8:45).", "Время: at seven o’clock (7:00), at half past eight (8:30), at quarter to nine (8:45).") },
      ],
      exercises: [
        {
          title: "Choose the right phrase", instructions: "Choose the correct answer.",
          questions: [
            mc("In the morning I ___ at 7:00 and wash my face.", ["get up", "go to bed", "finish", "watch TV"], 0),
            mc("I eat eggs and bread when I ___.", ["do homework", "have breakfast", "go to bed", "start"], 1),
            mc("Lessons ___ at 8:30 and finish at 13:30.", ["finish", "start", "get up", "have"], 1),
            mc("At 22:00 I'm tired, so I ___.", ["go to school", "have lunch", "go to bed", "get up"], 2),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("I always do my ___ before dinner.", ["homework"]),
            gap("We ___ lunch at school at one o'clock.", ["have"]),
            gap("I ___ walk to school, but on rainy days I take the bus.", ["usually"]),
          ],
        },
      ],
    },
    {
      slug: "u3-grammar", title: "Present simple", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Talk about habits and routines with the present simple.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "grammar",
          title: "Present simple — I work / she works",
          explanation: t(
            "Use the present simple for habits, routines and facts. With I / you / we / they use the base verb (I play). With he / she / it add -s (she plays). Negative: don't / doesn't + base verb. Questions: Do / Does + subject + base verb.",
            "Present simple odatlar, kundalik ishlar va faktlar uchun ishlatiladi. I / you / we / they bilan fe’l o‘zgarmaydi (I play). he / she / it bilan fe’lga -s qo‘shiladi (she plays). Inkor: don’t / doesn’t + fe’l. So‘roq: Do / Does + ega + fe’l. Diqqat: doesn’t va does dan keyin fe’lga -s qo‘shilmaydi.",
            "Present simple используется для привычек, распорядка дня и фактов. С I / you / we / they глагол не меняется (I play). С he / she / it добавляем -s (she plays). Отрицание: don’t / doesn’t + глагол. Вопрос: Do / Does + подлежащее + глагол. Внимание: после does и doesn’t окончание -s не нужно.",
          ),
          rules: [
            { form: "I / you / we / they + verb", example: "We live in Tashkent." },
            { form: "he / she / it + verb + -s / -es", example: "She watches TV every evening." },
            { form: "negative: don't / doesn't + verb", example: "He doesn't like coffee." },
            { form: "question: Do / Does … + verb?", example: "Does your sister work?" },
            { form: "short answer: Yes, I do. / No, she doesn't.", example: "A: Do you cook? B: Yes, I do." },
          ],
          mistakes: [
            { wrong: "She go to school by bus.", right: "She goes to school by bus.", why: PS_ES },
            { wrong: "He doesn't plays football.", right: "He doesn't play football.", why: PS_DOESNT },
            { wrong: "Do she like music?", right: "Does she like music?", why: PS_DO },
          ],
        },
      ],
      exercises: [
        {
          title: "Make the verb correct", instructions: "Type the correct form of the verb in brackets.",
          questions: [
            gap("My mother ___ (work) in a hospital.", ["works"], PS_HE),
            gap("We ___ (live) near the park.", ["live"], PS_I),
            gap("Bobur ___ (watch) football on Sundays.", ["watches"], PS_ES),
            gap("My cat ___ (sleep) all day.", ["sleeps"], PS_HE),
            gap("Lessons ___ (finish) at two.", ["finish"], t("Lessons = they → no -s.", "Lessons = they → -s qo‘shilmaydi.", "Lessons = they → без -s.")),
          ],
        },
        {
          title: "Negatives and questions", instructions: "Choose the correct answer.",
          questions: [
            mc("I ___ like milk.", ["don't", "doesn't", "isn't", "not"], 0, PS_I),
            mc("She ___ eat meat.", ["don't", "doesn't", "isn't", "not"], 1, PS_DOESNT),
            mc("___ you play the piano?", ["Does", "Are", "Do", "Is"], 2, PS_DO),
            mc("___ your father drive?", ["Do", "Does", "Is", "Are"], 1, PS_DO),
            mc("A: Does Malika speak English? B: Yes, she ___.", ["does", "do", "is", "speaks"], 0, t("Short answer: Yes, she does.", "Qisqa javob: Yes, she does.", "Краткий ответ: Yes, she does.")),
          ],
        },
      ],
    },
    {
      slug: "u3-reading", title: "A day in Aziza's life", type: "READING", skill: "READING",
      objective: "Understand a text about a daily routine.", minutes: 12, xp: 20,
      blocks: [
        { type: "intro", text: t("Read about Aziza's day. Then answer the questions.", "Azizaning kuni haqida o‘qing va savollarga javob bering.", "Прочитайте о дне Азизы и ответьте на вопросы.") },
        {
          type: "reading", title: "A day in Aziza's life",
          text: "Aziza is sixteen and she lives in Namangan with her parents and her little brother. On school days she gets up at half past six. She has breakfast with her family: bread, eggs and green tea. She doesn't drink coffee. School starts at eight o'clock and finishes at one. After lunch, Aziza goes to an English course three times a week. In the evening she does her homework and helps her mother in the kitchen. Her brother watches cartoons, but Aziza doesn't watch TV much. She usually reads a book and goes to bed at half past ten.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Aziza lives in Namangan.", "True"),
            tf("She drinks coffee in the morning.", "False", t("The text says: She doesn't drink coffee.", "Matnda: She doesn’t drink coffee.", "В тексте: She doesn’t drink coffee.")),
            tf("School finishes at two o'clock.", "False", t("It finishes at one.", "Maktab soat birda tugaydi.", "Школа заканчивается в час.")),
            tf("Her English course is expensive.", "Not given"),
            tf("Aziza usually reads before bed.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("What time does Aziza get up?", ["6:00", "6:30", "7:00", "7:30"], 1),
            mc("How often does she go to the English course?", ["every day", "once a week", "three times a week", "at weekends"], 2),
          ],
        },
      ],
    },
    {
      slug: "u3-listening", title: "Weekend plans", type: "LISTENING", skill: "LISTENING",
      objective: "Understand times and activities in a conversation.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Listen to two friends talking about their weekends. Answer before you read the transcript.", "Ikki do‘stning dam olish kunlari haqidagi suhbatini tinglang. Matnni o‘qishdan oldin javob bering.", "Послушайте разговор двух друзей о выходных. Ответьте до того, как прочитаете текст.") },
        {
          type: "listening", title: "Weekend plans",
          script: "Kamol: Hi, Lola! What do you do at the weekend?\nLola: On Saturday I get up late, at about ten. Then I go to the market with my mum.\nKamol: Do you study on Saturdays?\nLola: Yes, I do. I have a maths lesson at four o'clock. What about you?\nKamol: I play football with my cousins every Saturday morning.\nLola: And on Sunday?\nKamol: On Sunday my family visits my grandparents in Chirchiq. We have a big lunch together.\nLola: That sounds nice. I usually stay at home on Sunday and watch a film.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("What time does Lola get up on Saturday?", ["at eight", "at nine", "at ten", "at twelve"], 2),
            mc("What does Lola do at four o'clock on Saturday?", ["She plays football.", "She has a maths lesson.", "She goes to the market.", "She watches a film."], 1),
            mc("Who does Kamol play football with?", ["his friends", "his brother", "his cousins", "his father"], 2),
            mc("Where do Kamol's grandparents live?", ["Tashkent", "Chirchiq", "Samarkand", "Namangan"], 1),
          ],
        },
      ],
    },
    {
      slug: "u3-speaking", title: "Talk about your day", type: "SPEAKING", skill: "SPEAKING",
      objective: "Describe your daily routine with times.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Answer the questions aloud. Use times and the words usually, always, never.", "Savollarga ovoz chiqarib javob bering. Vaqtlar va usually, always, never so‘zlaridan foydalaning.", "Ответьте на вопросы вслух. Используйте время и слова usually, always, never.") },
        {
          type: "speaking",
          prompts: ["What time do you get up?", "What do you have for breakfast?", "How do you go to school or work?", "What do you do after lunch?", "What time do you go to bed?"],
          model: "I usually get up at seven. For breakfast I have bread, cheese and tea. I go to school by bus. After lunch I do my homework and sometimes play football. I never go to bed late on school days — I go to bed at ten.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Describe your day aloud for one minute, then compare with the model answer." }] }],
    },
    {
      slug: "u3-writing", title: "An email about my day", type: "WRITING", skill: "WRITING",
      objective: "Write an email about your routine.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "writing",
          task: "Your new pen friend, Sam, asks: 'What is a normal day for you?' Write an email to Sam. Say when you get up, what you do in the morning, afternoon and evening.",
          minWords: 40,
          model: "Hi Sam,\nThanks for your email! On a normal day I get up at half past six. I have breakfast and go to school at quarter to eight. Lessons finish at one. In the afternoon I go to a computer course. In the evening I do my homework and talk to my friends. I go to bed at ten.\nBest wishes,\nDilshod",
        },
        { type: "tip", text: t("Start with 'Hi' or 'Dear' and finish with 'Best wishes' and your name. Check -s with he / she / it.", "Xatni “Hi” yoki “Dear” bilan boshlang, “Best wishes” va ismingiz bilan tugating. he / she / it bilan -s ni tekshiring.", "Начните письмо с «Hi» или «Dear», закончите «Best wishes» и своим именем. Проверьте -s с he / she / it.") },
      ],
      exercises: [{ title: "Your email", instructions: "Write at least 40 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your email to Sam here.", minWords: 40 }] }],
    },
    {
      slug: "u3-workbook", title: "Practice: present simple", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 20,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("What time do you get up?"), order("She doesn't watch TV."), order("We usually have lunch at school.")] },
        {
          title: "-s, -es or -ies?", instructions: "Type the he / she form.",
          questions: [
            gap("go → she ___", ["goes"], PS_ES),
            gap("study → he ___", ["studies"], t("Consonant + y → -ies: study → studies.", "Undosh + y → -ies: study → studies.", "Согласная + y → -ies: study → studies.")),
            gap("play → it ___", ["plays"], t("Vowel + y → just -s: play → plays.", "Unli + y → faqat -s: play → plays.", "Гласная + y → просто -s: play → plays.")),
            gap("wash → she ___", ["washes"], PS_ES),
          ],
        },
      ],
    },
    {
      slug: "u3-test", title: "Unit 3 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 4.", minutes: 15, xp: 50,
      blocks: [{ type: "intro", text: t("10 questions on Unit 3. You need 70% to open the next unit. You can try again.", "Unit 3 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 3. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 3 test", instructions: "Choose the correct answer.",
          questions: [
            mc("My brother ___ at seven every day.", ["get up", "gets up", "getting up", "is get up"], 1, PS_HE),
            mc("We ___ breakfast at home.", ["has", "have", "haves", "having"], 1, PS_I),
            mc("She ___ like fish.", ["don't", "doesn't", "isn't", "not"], 1, PS_DOESNT),
            mc("___ they live in Bukhara?", ["Does", "Is", "Are", "Do"], 3, PS_DO),
            mc("Rustam ___ TV in the evening.", ["watch", "watchs", "watches", "watching"], 2, PS_ES),
            mc("A: Does your mum work? B: Yes, she ___.", ["works", "do", "does", "is"], 2),
            mc("I ___ to bed at eleven. It's too late!", ["never go", "go never", "never goes", "don't never go"], 0, t("Adverbs like never and usually go before the main verb.", "never, usually kabi ravishlar asosiy fe’ldan oldin keladi.", "Наречия never, usually стоят перед основным глаголом.")),
            mc("Lessons ___ at 8:30.", ["starts", "start", "starting", "is start"], 1),
            mc("He ___ his homework after dinner.", ["do", "dos", "does", "doing"], 2, PS_ES),
            mc("Choose the correct question.", ["What time you get up?", "What time do you get up?", "What time does you get up?", "What time you do get up?"], 1, PS_DO),
          ],
        },
      ],
    },
  ],
};

/* ================================ UNIT 4 ================================ */

export const unit4: SeedUnit = {
  number: 4,
  title: "Home and town",
  description: "Describe your home and your town. Grammar: there is / there are and prepositions of place.",
  lessons: [
    {
      slug: "u4-vocabulary", title: "Rooms, furniture and places", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Name rooms, furniture and places in a town.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Learn 10 words to describe your home and your town.", "Uyingiz va shahringizni tasvirlash uchun 10 ta so‘z o‘rganing.", "Выучите 10 слов, чтобы описывать свой дом и город.") },
        {
          type: "vocab",
          words: [
            { en: "kitchen", pos: "NOUN", ipa: "/ˈkɪtʃɪn/", uz: "oshxona", ru: "кухня", example: "My mum cooks in the kitchen." },
            { en: "bedroom", pos: "NOUN", ipa: "/ˈbedruːm/", uz: "yotoqxona", ru: "спальня", example: "There are two beds in my bedroom." },
            { en: "bathroom", pos: "NOUN", ipa: "/ˈbɑːθruːm/", uz: "hammom, vannaxona", ru: "ванная комната", example: "The bathroom is next to the kitchen." },
            { en: "living room", pos: "NOUN", ipa: "/ˈlɪvɪŋ ruːm/", uz: "mehmonxona (xona)", ru: "гостиная", example: "We watch TV in the living room." },
            { en: "sofa", pos: "NOUN", ipa: "/ˈsəʊfə/", uz: "divan", ru: "диван", example: "The cat is on the sofa." },
            { en: "wardrobe", pos: "NOUN", ipa: "/ˈwɔːdrəʊb/", uz: "kiyim javoni", ru: "шкаф для одежды", example: "My clothes are in the wardrobe." },
            { en: "park", pos: "NOUN", ipa: "/pɑːk/", uz: "bog‘, park", ru: "парк", example: "There is a big park near my house." },
            { en: "market", pos: "NOUN", ipa: "/ˈmɑːkɪt/", uz: "bozor", ru: "рынок", example: "We buy fruit at the market." },
            { en: "bus stop", pos: "NOUN", ipa: "/ˈbʌs stɒp/", uz: "avtobus bekati", ru: "автобусная остановка", example: "The bus stop is opposite the school." },
            { en: "next to", pos: "PREPOSITION", ipa: "/ˈnekst tə/", uz: "yonida", ru: "рядом с", example: "The bank is next to the hospital." },
          ],
        },
        { type: "tip", text: t("Prepositions of place: in, on, under, next to, between, opposite, behind, in front of.", "Joy predloglari: in (ichida), on (ustida), under (ostida), next to (yonida), between (orasida), opposite (qarshisida), behind (orqasida), in front of (oldida).", "Предлоги места: in (в), on (на), under (под), next to (рядом), between (между), opposite (напротив), behind (за), in front of (перед).") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("We cook dinner in the ___.", ["bedroom", "kitchen", "bathroom", "park"], 1),
            mc("I sleep in my ___.", ["bedroom", "living room", "market", "kitchen"], 0),
            mc("Put your jacket in the ___.", ["sofa", "wardrobe", "bus stop", "park"], 1),
            mc("People sell fruit and vegetables at the ___.", ["bathroom", "bus stop", "market", "wardrobe"], 2),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("We sit on the ___ and watch TV.", ["sofa"]),
            gap("Children play football in the ___.", ["park"]),
            gap("The pharmacy is ___ to the bank.", ["next"]),
          ],
        },
      ],
    },
    {
      slug: "u4-grammar", title: "there is / there are", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Say what there is in a place and where things are.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "grammar",
          title: "there is / there are + prepositions",
          explanation: t(
            "Use there is with one thing and there are with two or more things. Negative: there isn't a… / there aren't any… Questions: Is there a…? Are there any…? Use prepositions to say where: on the table, under the bed, next to the window.",
            "Biror joyda nima borligini aytish uchun there is (bitta narsa) va there are (ko‘p narsa) ishlatiladi. O‘zbek tilida “Xonada divan bor” deymiz, ingliz tilida esa joy oxirida keladi: There is a sofa in the room. Inkor: there isn’t a… / there aren’t any… So‘roq: Is there a…? Are there any…?",
            "Чтобы сказать, что где-то что-то есть, используем there is (один предмет) и there are (несколько). В русском место обычно в начале («В комнате есть диван»), а в английском — в конце: There is a sofa in the room. Отрицание: there isn’t a… / there aren’t any… Вопрос: Is there a…? Are there any…?",
          ),
          rules: [
            { form: "there is ('s) + a / an + singular noun", example: "There's a market near my house." },
            { form: "there are + plural noun", example: "There are three bedrooms in our flat." },
            { form: "negative: there isn't a / there aren't any", example: "There aren't any shops in my street." },
            { form: "question: Is there a…? / Are there any…?", example: "Is there a bus stop near here?" },
            { form: "preposition + the + place", example: "The keys are on the table." },
          ],
          mistakes: [
            { wrong: "There is two chairs.", right: "There are two chairs.", why: THERE_ARE },
            { wrong: "In my room there is a sofa have.", right: "There is a sofa in my room.", why: t("there is already means 'have / exist'. Don't add have.", "there is ning o‘zi “bor” degani — have qo‘shilmaydi.", "there is уже значит «есть» — have не нужно.") },
            { wrong: "Are there some parks?", right: "Are there any parks?", why: ANY },
          ],
        },
      ],
      exercises: [
        {
          title: "is or are?", instructions: "Type is or are.",
          questions: [
            gap("There ___ a big window in the kitchen.", ["is", "'s"], THERE_IS),
            gap("There ___ four chairs in the living room.", ["are"], THERE_ARE),
            gap("___ there a hospital in your town?", ["Is"], THERE_IS),
            gap("___ there any good cafés near here?", ["Are"], THERE_ARE),
            gap("There ___ a lot of books on the shelf.", ["are"], t("a lot of books = plural → are.", "a lot of books — ko‘plik → are.", "a lot of books — множественное число → are.")),
          ],
        },
        {
          title: "Where is it?", instructions: "Choose the correct preposition.",
          questions: [
            mc("The cat is ___ the bed. You can't see it!", ["on", "under", "opposite", "next"], 1),
            mc("The bank is ___ the café and the shop.", ["between", "under", "on", "in front"], 0),
            mc("The school is ___ the park — on the other side of the road.", ["in", "under", "opposite", "on"], 2),
            mc("Your phone is ___ the table, next to the cup.", ["on", "in", "under", "between"], 0),
            mc("Choose the correct sentence.", ["There isn't any shops.", "There aren't any shops.", "There not are shops.", "There aren't some shops."], 1, ANY),
          ],
        },
      ],
    },
    {
      slug: "u4-reading", title: "My town", type: "READING", skill: "READING",
      objective: "Understand a description of a town.", minutes: 12, xp: 20,
      blocks: [
        { type: "intro", text: t("Read Javlon's post about his town. Then answer the questions.", "Javlonning shahri haqidagi postini o‘qing va savollarga javob bering.", "Прочитайте пост Жавлона о его городе и ответьте на вопросы.") },
        {
          type: "reading", title: "My town",
          text: "I live in Kokand, a town in the Fergana Valley. It isn't very big, but there are a lot of interesting places. In the centre there is an old palace. Tourists love it! Next to the palace there is a beautiful park with a lake. There are two markets in Kokand. The big market is near the bus station, and the small one is opposite my school. My flat is in a quiet street. There are three rooms: a living room, a bedroom and a kitchen. There isn't a garden, but there is a balcony with lots of flowers. My favourite place is the café between the bookshop and the cinema.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Kokand is a very big city.", "False", t("It isn't very big.", "U unchalik katta emas.", "Он не очень большой.")),
            tf("There is a lake in the park.", "True"),
            tf("The small market is next to the bus station.", "False", t("The small market is opposite his school; the big one is near the bus station.", "Kichik bozor maktabi qarshisida, katta bozor avtovokzal yaqinida.", "Маленький рынок напротив школы, большой — у автовокзала.")),
            tf("Javlon's flat has a garden.", "False"),
            tf("The cinema is new.", "Not given"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("How many rooms are there in Javlon's flat?", ["two", "three", "four", "five"], 1),
            mc("Where is his favourite café?", ["next to the palace", "opposite the school", "between the bookshop and the cinema", "near the bus station"], 2),
          ],
        },
      ],
    },
    {
      slug: "u4-listening", title: "Finding the way", type: "LISTENING", skill: "LISTENING",
      objective: "Understand simple directions.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("A tourist asks for directions in Tashkent. Listen and answer the questions.", "Turist Toshkentda yo‘l so‘rayapti. Tinglang va savollarga javob bering.", "Турист спрашивает дорогу в Ташкенте. Послушайте и ответьте на вопросы.") },
        {
          type: "listening", title: "Finding the way",
          script: "Tourist: Excuse me, is there a pharmacy near here?\nWoman: Yes, there is. Go straight on and turn left at the bank.\nTourist: Left at the bank. OK.\nWoman: The pharmacy is next to a big supermarket, opposite the park.\nTourist: Thank you. And is there a metro station near the park?\nWoman: Yes, there are two. The nearest one is behind the museum.\nTourist: Is it far?\nWoman: No, it isn't. It's about five minutes on foot.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("What is the tourist looking for first?", ["a bank", "a pharmacy", "a museum", "a supermarket"], 1),
            mc("Where do you turn left?", ["at the park", "at the museum", "at the bank", "at the metro"], 2),
            mc("The pharmacy is next to…", ["a supermarket", "a bank", "a museum", "a café"], 0),
            mc("How long does it take to walk to the metro?", ["two minutes", "five minutes", "ten minutes", "fifteen minutes"], 1),
          ],
        },
      ],
    },
    {
      slug: "u4-speaking", title: "Describe your home", type: "SPEAKING", skill: "SPEAKING",
      objective: "Describe your home and your neighbourhood.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Answer aloud. Use there is / there are and prepositions.", "Ovoz chiqarib javob bering. there is / there are va predloglardan foydalaning.", "Ответьте вслух. Используйте there is / there are и предлоги.") },
        {
          type: "speaking",
          prompts: ["Do you live in a house or a flat?", "How many rooms are there?", "What is there in your bedroom?", "What places are there near your home?", "What is your favourite room? Why?"],
          model: "I live in a flat on the fourth floor. There are four rooms. In my bedroom there is a bed, a desk and a big wardrobe. There's a small park opposite our building and there are two shops next to it. My favourite room is the kitchen, because we eat and talk there together.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Describe your home aloud, then compare with the model answer." }] }],
    },
    {
      slug: "u4-writing", title: "My favourite place in my town", type: "WRITING", skill: "WRITING",
      objective: "Write a short description of a place.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "writing",
          task: "Write about your favourite place in your town or city. Where is it? What is there? Why do you like it?",
          minWords: 40,
          model: "My favourite place in Tashkent is Navoi Park. It's in the centre, next to a big shopping street. There is a lake with boats and there are a lot of trees and benches. In the evening there are many families there. I like it because it's quiet and green, and I often walk there with my friends.",
        },
        { type: "tip", text: t("Use and, but and because to join your ideas.", "Fikrlaringizni and, but va because bilan bog‘lang.", "Соединяйте мысли с помощью and, but и because.") },
      ],
      exercises: [{ title: "Your description", instructions: "Write at least 40 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write about your favourite place here.", minWords: 40 }] }],
    },
    {
      slug: "u4-workbook", title: "Practice: there is / there are", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 20,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("Is there a bank near here?"), order("There are two parks in my town."), order("The cat is under the table.")] },
        {
          title: "a or any?", instructions: "Type a or any.",
          questions: [
            gap("Is there ___ cinema in your town?", ["a"], THERE_IS),
            gap("There aren't ___ chairs in the kitchen.", ["any"], ANY),
            gap("Are there ___ good restaurants here?", ["any"], ANY),
            gap("There isn't ___ garden.", ["a"], THERE_IS),
          ],
        },
      ],
    },
    {
      slug: "u4-test", title: "Unit 4 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 5.", minutes: 15, xp: 50,
      blocks: [{ type: "intro", text: t("10 questions on Unit 4. You need 70% to open the next unit. You can try again.", "Unit 4 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 4. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 4 test", instructions: "Choose the correct answer.",
          questions: [
            mc("There ___ a sofa in the living room.", ["is", "are", "be", "am"], 0, THERE_IS),
            mc("There ___ three bedrooms in our house.", ["is", "are", "has", "have"], 1, THERE_ARE),
            mc("___ there a market near here?", ["Are", "Is", "Do", "Has"], 1, THERE_IS),
            mc("There aren't ___ shops in my street.", ["a", "some", "any", "no"], 2, ANY),
            mc("We cook in the ___.", ["bedroom", "kitchen", "bathroom", "wardrobe"], 1),
            mc("The bus stop is ___ the school, on the other side of the road.", ["opposite", "under", "in", "on"], 0),
            mc("The pen is ___ the book and the phone.", ["between", "next", "under to", "opposite of"], 0),
            mc("A: Are there any cafés here? B: Yes, ___.", ["there is", "there are", "they are", "it is"], 1),
            mc("My clothes are in the ___.", ["sofa", "wardrobe", "park", "market"], 1),
            mc("Choose the correct sentence.", ["There is two windows.", "There are a window.", "There are two windows.", "There is windows."], 2, THERE_ARE),
          ],
        },
      ],
    },
  ],
};
