/**
 * IELTS GO — A1 units 5–6. ORIGINAL content written for this platform
 * (no publisher text, exercise or audio is reproduced).
 */
import type { SeedUnit } from "./a1-course";
import { gap, mc, order, t, tf } from "./helpers";

const CAN = t("can + base verb for every person: I can swim, she can swim (no -s, no to).", "can dan keyin fe’l o‘zgarmaydi, barcha shaxslar uchun bir xil: I can swim, she can swim (-s ham, to ham yo‘q).", "После can глагол в начальной форме для всех лиц: I can swim, she can swim (без -s и без to).");
const CANT = t("Negative: can't (cannot) + base verb.", "Inkor: can’t (cannot) + fe’l.", "Отрицание: can’t (cannot) + глагол.");
const CAN_Q = t("Question: Can + subject + verb? Short answers: Yes, I can. / No, I can't.", "So‘roq: Can + ega + fe’l? Qisqa javob: Yes, I can. / No, I can’t.", "Вопрос: Can + подлежащее + глагол? Краткие ответы: Yes, I can. / No, I can’t.");
const ING = t("like / love / hate + verb-ing: I love dancing.", "like / love / hate dan keyin fe’l -ing bilan: I love dancing.", "После like / love / hate — глагол с -ing: I love dancing.");
const COUNT = t("Countable nouns have a plural (apples, eggs). Uncountable nouns don't (rice, milk, water).", "Sanaladigan otlarning ko‘pligi bor (apples, eggs). Sanalmaydigan otlarning ko‘pligi yo‘q (rice, milk, water).", "У исчисляемых существительных есть множественное число (apples, eggs), у неисчисляемых — нет (rice, milk, water).");
const SOME = t("some in positive sentences: There is some milk. There are some eggs.", "Darak gapda some: There is some milk. There are some eggs.", "В утвердительных предложениях — some: There is some milk. There are some eggs.");
const ANY_Q = t("any in negatives and questions: Is there any bread? There aren't any apples.", "Inkor va so‘roqda any: Is there any bread? There aren’t any apples.", "В отрицаниях и вопросах — any: Is there any bread? There aren’t any apples.");
const MANY = t("How many + plural countable noun: How many eggs?", "How many + sanaladigan ot ko‘plikda: How many eggs?", "How many + исчисляемое во множественном числе: How many eggs?");
const MUCH = t("How much + uncountable noun: How much water? Also for prices: How much is it?", "How much + sanalmaydigan ot: How much water? Narx uchun ham: How much is it?", "How much + неисчисляемое: How much water? И для цены: How much is it?");

/* ================================ UNIT 5 ================================ */

export const unit5: SeedUnit = {
  number: 5,
  title: "Free time",
  description: "Talk about abilities and hobbies. Grammar: can / can't and like / love / hate + -ing.",
  lessons: [
    {
      slug: "u5-vocabulary", title: "Hobbies and abilities", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Name free-time activities.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Learn 10 words to talk about what you do in your free time.", "Bo‘sh vaqtingizda nima qilishingiz haqida gapirish uchun 10 ta so‘z o‘rganing.", "Выучите 10 слов, чтобы рассказывать о свободном времени.") },
        {
          type: "vocab",
          words: [
            { en: "swim", pos: "VERB", ipa: "/swɪm/", uz: "suzmoq", ru: "плавать", example: "I can swim very well." },
            { en: "ride a bike", pos: "PHRASE", ipa: "/raɪd ə baɪk/", uz: "velosiped haydamoq", ru: "кататься на велосипеде", example: "My sister can ride a bike." },
            { en: "play chess", pos: "PHRASE", ipa: "/pleɪ tʃes/", uz: "shaxmat o‘ynamoq", ru: "играть в шахматы", example: "My grandfather and I play chess on Fridays." },
            { en: "draw", pos: "VERB", ipa: "/drɔː/", uz: "rasm chizmoq", ru: "рисовать", example: "Nodira loves drawing animals." },
            { en: "sing", pos: "VERB", ipa: "/sɪŋ/", uz: "qo‘shiq aytmoq", ru: "петь", example: "He can sing in English." },
            { en: "cook", pos: "VERB", ipa: "/kʊk/", uz: "ovqat pishirmoq", ru: "готовить (еду)", example: "My father cooks plov on Sundays." },
            { en: "dance", pos: "VERB", ipa: "/dɑːns/", uz: "raqs tushmoq", ru: "танцевать", example: "We dance at weddings." },
            { en: "take photos", pos: "PHRASE", ipa: "/teɪk ˈfəʊtəʊz/", uz: "rasmga olmoq", ru: "фотографировать", example: "I like taking photos of the mountains." },
            { en: "free time", pos: "NOUN", ipa: "/ˌfriː ˈtaɪm/", uz: "bo‘sh vaqt", ru: "свободное время", example: "What do you do in your free time?" },
            { en: "favourite", pos: "ADJECTIVE", ipa: "/ˈfeɪvərɪt/", uz: "eng sevimli", ru: "любимый", example: "Football is my favourite sport." },
          ],
        },
        { type: "tip", text: t("play + games and sports (play football, play chess); go + -ing for many outdoor activities (go swimming, go cycling).", "play — o‘yin va sport bilan (play football, play chess); go + -ing — ko‘p ochiq havodagi mashg‘ulotlar bilan (go swimming, go cycling).", "play — с играми и видами спорта (play football, play chess); go + -ing — со многими занятиями на улице (go swimming, go cycling).") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("I love the sea because I can ___.", ["swim", "draw", "cook", "sing"], 0),
            mc("She has a new camera and loves ___.", ["playing chess", "taking photos", "riding a bike", "cooking"], 1),
            mc("My brother ___ plov for the whole family.", ["cooks", "draws", "dances", "swims"], 0),
            mc("What do you do in your ___ time?", ["favourite", "free", "chess", "photo"], 1),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("Can you ___ a bike?", ["ride"]),
            gap("I ___ chess with my friend every week.", ["play"]),
            gap("Blue is my ___ colour.", ["favourite", "favorite"]),
          ],
        },
      ],
    },
    {
      slug: "u5-grammar", title: "can / can't; like + -ing", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Talk about abilities, likes and dislikes.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "grammar",
          title: "can / can't and like / love / hate + -ing",
          explanation: t(
            "Use can for ability: I can swim. The verb after can never changes (she can swim — not 'cans' or 'can to swim'). Negative: can't. Questions: Can you…? For likes and dislikes use love / like / don't like / hate + verb-ing: I hate getting up early.",
            "Qobiliyat uchun can ishlatiladi: I can swim (“Men suza olaman”). can dan keyin fe’l hech qachon o‘zgarmaydi: she can swim (“cans” yoki “can to swim” emas). Inkor: can’t. So‘roq: Can you…? Yoqtirish va yoqtirmaslik uchun love / like / don’t like / hate + fe’l-ing: I hate getting up early.",
            "Для способности используем can: I can swim («Я умею плавать»). Глагол после can никогда не меняется: she can swim (не «cans» и не «can to swim»). Отрицание: can’t. Вопрос: Can you…? Для того, что нравится или не нравится: love / like / don’t like / hate + глагол-ing: I hate getting up early.",
          ),
          rules: [
            { form: "subject + can + verb", example: "My cousin can speak three languages." },
            { form: "subject + can't + verb", example: "I can't draw." },
            { form: "Can + subject + verb?", example: "Can you cook?" },
            { form: "love / like / don't like / hate + verb-ing", example: "We love dancing." },
            { form: "spelling: dance → dancing, swim → swimming", example: "She likes swimming." },
          ],
          mistakes: [
            { wrong: "She cans play the piano.", right: "She can play the piano.", why: CAN },
            { wrong: "I can to swim.", right: "I can swim.", why: CAN },
            { wrong: "I like read books.", right: "I like reading books.", why: ING },
          ],
        },
      ],
      exercises: [
        {
          title: "can or can't?", instructions: "Type can or can't.",
          questions: [
            gap("Fish ___ swim.", ["can"], CAN),
            gap("Babies ___ drive a car.", ["can't", "cannot", "can not"], CANT),
            gap("Birds ___ fly.", ["can"], CAN),
            gap("I ___ hear you. The music is too loud!", ["can't", "cannot", "can not"], CANT),
          ],
        },
        {
          title: "Choose the correct form", instructions: "Choose the correct answer.",
          questions: [
            mc("My brother ___ play the guitar.", ["can", "cans", "can to", "is can"], 0, CAN),
            mc("___ you speak Russian?", ["Do can", "Can", "Are", "Cans"], 1, CAN_Q),
            mc("A: Can your sister swim? B: No, she ___.", ["can", "can't", "doesn't", "isn't"], 1, CAN_Q),
            mc("I love ___ to music.", ["listen", "listens", "listening", "to listening"], 2, ING),
            mc("Sevara hates ___ up early.", ["get", "getting", "gets", "to getting"], 1, ING),
          ],
        },
      ],
    },
    {
      slug: "u5-reading", title: "Our hobby club", type: "READING", skill: "READING",
      objective: "Understand a text about hobbies and abilities.", minutes: 12, xp: 20,
      blocks: [
        { type: "intro", text: t("Read about a school hobby club. Then answer the questions.", "Maktab to‘garagi haqida o‘qing va savollarga javob bering.", "Прочитайте о школьном клубе по интересам и ответьте на вопросы.") },
        {
          type: "reading", title: "Our hobby club",
          text: "Every Thursday after school, there is a hobby club in our school library. It's free and everyone can come. My friend Sanjar loves playing chess. He can play really well, and he wants to be a champion. Dilnoza can't play chess, but she can draw beautiful pictures. She draws our teachers and they love it! I'm not good at drawing, but I can take good photos, so I make a photo album for the club. Our teacher, Mrs Karimova, can play the piano. Sometimes we sing English songs with her. We all hate the end of the club at five o'clock!",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("The club is on Thursdays.", "True"),
            tf("Students pay for the club.", "False", t("It's free.", "U bepul.", "Он бесплатный.")),
            tf("Dilnoza can play chess well.", "False", t("Dilnoza can't play chess.", "Dilnoza shaxmat o‘ynay olmaydi.", "Дильноза не умеет играть в шахматы.")),
            tf("Sanjar plays chess at home every evening.", "Not given"),
            tf("Mrs Karimova can play the piano.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("Where is the club?", ["in the gym", "in the library", "in a café", "in the park"], 1),
            mc("What does the writer do for the club?", ["draws pictures", "plays the piano", "makes a photo album", "teaches chess"], 2),
          ],
        },
      ],
    },
    {
      slug: "u5-listening", title: "Joining a sports centre", type: "LISTENING", skill: "LISTENING",
      objective: "Understand questions about abilities and times.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Listen to Shahzod joining a sports centre. Answer the questions.", "Shahzodning sport markaziga a’zo bo‘lishini tinglang va savollarga javob bering.", "Послушайте, как Шахзод записывается в спортивный центр, и ответьте на вопросы.") },
        {
          type: "listening", title: "Joining a sports centre",
          script: "Manager: Hello! How can I help you?\nShahzod: Hi. I'd like to join the swimming class.\nManager: Great. Can you swim?\nShahzod: Yes, I can, but not very well.\nManager: No problem. We have a beginners' class on Monday and Wednesday at six.\nShahzod: Six in the evening? Perfect.\nManager: Do you like any other sports?\nShahzod: I love playing basketball, but I can't play tennis.\nManager: We have a basketball team on Saturdays at ten in the morning.\nShahzod: Brilliant! I can come on Saturdays.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("Which class does Shahzod want first?", ["tennis", "swimming", "basketball", "chess"], 1),
            mc("How well can he swim?", ["very well", "not very well", "he can't swim", "perfectly"], 1),
            mc("When is the beginners' class?", ["Monday and Wednesday at six", "Tuesday at six", "Saturday at ten", "every day"], 0),
            mc("Which sport can't Shahzod play?", ["basketball", "football", "tennis", "volleyball"], 2),
          ],
        },
      ],
    },
    {
      slug: "u5-speaking", title: "What can you do?", type: "SPEAKING", skill: "SPEAKING",
      objective: "Talk about your abilities and hobbies.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Answer aloud. Use can / can't and love / like / hate + -ing.", "Ovoz chiqarib javob bering. can / can’t va love / like / hate + -ing dan foydalaning.", "Ответьте вслух. Используйте can / can’t и love / like / hate + -ing.") },
        {
          type: "speaking",
          prompts: ["What can you do well?", "What can't you do?", "What do you love doing at the weekend?", "Is there anything you hate doing?", "What new skill do you want to learn?"],
          model: "I can cook quite well — my plov is delicious! I can't swim, and I want to learn this summer. At the weekend I love playing football with my friends. I hate cleaning my room, but I do it every Saturday. I want to learn to play the guitar.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Answer all five questions aloud, then compare with the model answer." }] }],
    },
    {
      slug: "u5-writing", title: "A post about my hobby", type: "WRITING", skill: "WRITING",
      objective: "Write a short post about a hobby.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "writing",
          task: "Write a post for a hobby website. What is your hobby? When and where do you do it? What can you do? Why do you love it?",
          minWords: 40,
          model: "My hobby is photography. I love taking photos of people and old buildings. I usually take photos at the weekend in the old city of Bukhara. I can use a real camera, but I often use my phone too. I love my hobby because every photo tells a story.",
        },
        { type: "tip", text: t("Give a reason with because: I love it because…", "Sababni because bilan bering: I love it because…", "Объясняйте причину с because: I love it because…") },
      ],
      exercises: [{ title: "Your post", instructions: "Write at least 40 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your post here.", minWords: 40 }] }],
    },
    {
      slug: "u5-workbook", title: "Practice: can and -ing", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 20,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("Can you ride a bike?"), order("She can't play the piano."), order("I love taking photos.")] },
        {
          title: "-ing form", instructions: "Type the -ing form.",
          questions: [
            gap("dance → ___", ["dancing"], t("Drop the final -e: dance → dancing.", "Oxirgi -e tushadi: dance → dancing.", "Конечная -e выпадает: dance → dancing.")),
            gap("swim → ___", ["swimming"], t("Short verb, one vowel + one consonant: double it. swim → swimming.", "Qisqa fe’l, bitta unli + bitta undosh: undosh ikkilanadi. swim → swimming.", "Короткий глагол, одна гласная + одна согласная: согласная удваивается. swim → swimming.")),
            gap("read → ___", ["reading"]),
            gap("ride → ___", ["riding"]),
          ],
        },
      ],
    },
    {
      slug: "u5-test", title: "Unit 5 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 6.", minutes: 15, xp: 50,
      blocks: [{ type: "intro", text: t("10 questions on Unit 5. You need 70% to open the next unit. You can try again.", "Unit 5 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 5. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 5 test", instructions: "Choose the correct answer.",
          questions: [
            mc("My sister ___ speak English and French.", ["can", "cans", "can to", "is can"], 0, CAN),
            mc("I ___ swim. I'm afraid of water.", ["can", "can't", "don't can", "not can"], 1, CANT),
            mc("___ he play chess?", ["Does", "Is", "Can", "Do can"], 2, CAN_Q),
            mc("A: Can you cook? B: Yes, I ___.", ["can", "do", "am", "cook"], 0, CAN_Q),
            mc("We love ___ at weddings.", ["dance", "dancing", "dances", "to dancing"], 1, ING),
            mc("She doesn't like ___ TV.", ["watch", "watching", "watches", "to watching"], 1, ING),
            mc("I play ___ with my grandfather.", ["chess", "photos", "bike", "swim"], 0),
            mc("What do you do in your ___ time?", ["free", "favourite", "hobby", "play"], 0),
            mc("He can ___ a bike.", ["drive", "ride", "play", "go"], 1),
            mc("Choose the correct sentence.", ["She can sings.", "She cans sing.", "She can sing.", "She can to sing."], 2, CAN),
          ],
        },
      ],
    },
  ],
};

/* ================================ UNIT 6 ================================ */

export const unit6: SeedUnit = {
  number: 6,
  title: "Food and shopping",
  description: "Talk about food and go shopping. Grammar: countable and uncountable nouns, some / any, how much / how many.",
  lessons: [
    {
      slug: "u6-vocabulary", title: "Food and drink", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Name common food, drinks and containers.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Learn 10 words for food and shopping.", "Oziq-ovqat va xarid uchun 10 ta so‘z o‘rganing.", "Выучите 10 слов о еде и покупках.") },
        {
          type: "vocab",
          words: [
            { en: "bread", pos: "NOUN", ipa: "/bred/", uz: "non", ru: "хлеб", example: "We buy fresh bread every morning." },
            { en: "rice", pos: "NOUN", ipa: "/raɪs/", uz: "guruch", ru: "рис", example: "You need rice to make plov." },
            { en: "apple", pos: "NOUN", ipa: "/ˈæpl/", uz: "olma", ru: "яблоко", example: "I eat an apple every day." },
            { en: "egg", pos: "NOUN", ipa: "/eɡ/", uz: "tuxum", ru: "яйцо", example: "There are six eggs in the box." },
            { en: "milk", pos: "NOUN", ipa: "/mɪlk/", uz: "sut", ru: "молоко", example: "Do you want some milk in your tea?" },
            { en: "meat", pos: "NOUN", ipa: "/miːt/", uz: "go‘sht", ru: "мясо", example: "My grandmother buys meat at the market." },
            { en: "vegetables", pos: "NOUN", ipa: "/ˈvedʒtəblz/", uz: "sabzavotlar", ru: "овощи", example: "Carrots and onions are vegetables." },
            { en: "bottle", pos: "NOUN", ipa: "/ˈbɒtl/", uz: "shisha, butilka", ru: "бутылка", example: "Can I have a bottle of water, please?" },
            { en: "kilo", pos: "NOUN", ipa: "/ˈkiːləʊ/", uz: "kilogramm", ru: "килограмм", example: "A kilo of tomatoes, please." },
            { en: "price", pos: "NOUN", ipa: "/praɪs/", uz: "narx", ru: "цена", example: "The price of apples is good today." },
          ],
        },
        { type: "tip", text: t("Containers help us count uncountable food: a bottle of water, a kilo of rice, a loaf of bread, a cup of tea.", "Idishlar sanalmaydigan narsalarni sanashga yordam beradi: a bottle of water, a kilo of rice, a loaf of bread, a cup of tea.", "Ёмкости помогают считать неисчисляемое: a bottle of water, a kilo of rice, a loaf of bread, a cup of tea.") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("You need ___ , carrots and meat to cook plov.", ["milk", "rice", "apples", "eggs"], 1),
            mc("Cows give us ___.", ["meat", "milk", "bread", "rice"], 1),
            mc("A ___ of water costs 3,000 sum.", ["kilo", "bottle", "price", "piece"], 1),
            mc("Onions and potatoes are ___.", ["vegetables", "eggs", "bottles", "prices"], 0),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("Can I have a ___ of tomatoes, please?", ["kilo"]),
            gap("What's the ___ of this melon?", ["price"]),
            gap("I'd like two ___ for my omelette.", ["eggs"]),
          ],
        },
      ],
    },
    {
      slug: "u6-grammar", title: "some, any, much, many", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Use countable and uncountable nouns correctly.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "grammar",
          title: "Countable / uncountable; some / any; how much / how many",
          explanation: t(
            "Countable nouns can be counted: an apple, two apples. Uncountable nouns have no plural: rice, milk, water, bread, meat. Use some in positive sentences and any in negatives and questions. Ask How many with countable plurals and How much with uncountable nouns (and for prices).",
            "Sanaladigan otlarni sanash mumkin: an apple, two apples. Sanalmaydigan otlarning ko‘pligi yo‘q: rice, milk, water, bread, meat. Diqqat: o‘zbek tilida “nonlar” deyish mumkin, ingliz tilida esa “breads” deyilmaydi. Darak gapda some, inkor va so‘roqda any ishlatiladi. How many — sanaladiganlar uchun, How much — sanalmaydiganlar va narx uchun.",
            "Исчисляемые существительные можно посчитать: an apple, two apples. У неисчисляемых нет множественного числа: rice, milk, water, bread, meat. Внимание: по-английски не говорят «breads» в значении «хлеб». В утвердительных предложениях — some, в отрицаниях и вопросах — any. How many — для исчисляемых, How much — для неисчисляемых и цены.",
          ),
          rules: [
            { form: "a / an + singular countable", example: "an egg, a bottle" },
            { form: "some + plural or uncountable (positive)", example: "There are some apples and some milk." },
            { form: "any + plural or uncountable (negative / question)", example: "Is there any rice? There aren't any eggs." },
            { form: "How many + plural countable?", example: "How many apples do you want?" },
            { form: "How much + uncountable? / How much is it?", example: "How much water do you drink?" },
          ],
          mistakes: [
            { wrong: "I'd like two breads.", right: "I'd like two loaves of bread.", why: COUNT },
            { wrong: "How many milk do we need?", right: "How much milk do we need?", why: MUCH },
            { wrong: "There isn't some rice.", right: "There isn't any rice.", why: ANY_Q },
          ],
        },
      ],
      exercises: [
        {
          title: "some or any?", instructions: "Type some or any.",
          questions: [
            gap("There is ___ milk in the fridge.", ["some"], SOME),
            gap("Are there ___ eggs?", ["any"], ANY_Q),
            gap("We haven't got ___ bread.", ["any"], ANY_Q),
            gap("I'd like ___ apples, please.", ["some"], SOME),
          ],
        },
        {
          title: "Choose the correct answer", instructions: "Choose the correct answer.",
          questions: [
            mc("How ___ eggs do you need?", ["much", "many", "any", "some"], 1, MANY),
            mc("How ___ rice is there?", ["much", "many", "a", "an"], 0, MUCH),
            mc("How ___ is this bottle of water?", ["many", "much", "price", "cost"], 1, MUCH),
            mc("Which word is uncountable?", ["apple", "egg", "milk", "bottle"], 2, COUNT),
            mc("Choose the correct sentence.", ["I want a bread.", "I want some bread.", "I want breads.", "I want many bread."], 1, COUNT),
          ],
        },
      ],
    },
    {
      slug: "u6-reading", title: "Shopping at Chorsu", type: "READING", skill: "READING",
      objective: "Understand a text about shopping for food.", minutes: 12, xp: 20,
      blocks: [
        { type: "intro", text: t("Read about Laylo's trip to the market. Then answer the questions.", "Layloning bozorga borishi haqida o‘qing va savollarga javob bering.", "Прочитайте о том, как Лайло ходила на рынок, и ответьте на вопросы.") },
        {
          type: "reading", title: "Shopping at Chorsu",
          text: "On Saturday morning Laylo goes to Chorsu market with her grandmother. They want to cook plov for the family. First they buy two kilos of rice and some carrots. Then they go to the meat section. Grandmother always buys meat from the same man because his meat is very fresh. They don't need any onions — there are a lot at home. Laylo loves the bread section. The bread is hot and it smells wonderful, so they buy three loaves. At the end they buy some apples and a big melon. The prices are good, but the bags are heavy! They take a taxi home.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Laylo goes to the market on Sunday.", "False", t("She goes on Saturday morning.", "U shanba kuni ertalab boradi.", "Она идёт в субботу утром.")),
            tf("They buy two kilos of rice.", "True"),
            tf("They buy some onions.", "False", t("They don't need any onions.", "Ularga piyoz kerak emas.", "Лук им не нужен.")),
            tf("The melon is from Khorezm.", "Not given"),
            tf("They go home by taxi.", "True"),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("Why does grandmother buy meat from the same man?", ["It's cheap.", "It's very fresh.", "He's her cousin.", "It's near the exit."], 1),
            mc("How many loaves of bread do they buy?", ["one", "two", "three", "four"], 2),
          ],
        },
      ],
    },
    {
      slug: "u6-listening", title: "At the shop", type: "LISTENING", skill: "LISTENING",
      objective: "Understand quantities and prices.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Listen to a conversation in a small shop. Answer the questions.", "Kichik do‘kondagi suhbatni tinglang va savollarga javob bering.", "Послушайте разговор в небольшом магазине и ответьте на вопросы.") },
        {
          type: "listening", title: "At the shop",
          script: "Shop assistant: Good afternoon! Can I help you?\nMalika: Yes, please. Have you got any eggs?\nShop assistant: Yes. How many would you like?\nMalika: Ten, please. And a bottle of milk.\nShop assistant: Here you are. Anything else?\nMalika: Is there any cheese?\nShop assistant: Sorry, there isn't any cheese today. But there's some fresh yoghurt.\nMalika: OK, one yoghurt, please. How much is that?\nShop assistant: That's twenty-eight thousand sum.\nMalika: Here you are. Thank you!",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("How many eggs does Malika buy?", ["six", "eight", "ten", "twelve"], 2),
            mc("What else does she buy first?", ["a kilo of rice", "a bottle of milk", "some bread", "some apples"], 1),
            mc("Why doesn't she buy cheese?", ["It's expensive.", "There isn't any.", "She doesn't like it.", "It isn't fresh."], 1),
            mc("How much does she pay?", ["18,000 sum", "28,000 sum", "38,000 sum", "8,000 sum"], 1),
          ],
        },
      ],
    },
    {
      slug: "u6-speaking", title: "Food you like", type: "SPEAKING", skill: "SPEAKING",
      objective: "Talk about food and shopping.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Answer aloud. Use some / any and how much / how many.", "Ovoz chiqarib javob bering. some / any va how much / how many dan foydalaning.", "Ответьте вслух. Используйте some / any и how much / how many.") },
        {
          type: "speaking",
          prompts: ["What do you usually have for dinner?", "What is your favourite dish? What's in it?", "Who does the shopping in your family?", "Where do you buy fruit and vegetables?", "How much water do you drink every day?"],
          model: "I usually have soup and some bread for dinner. My favourite dish is plov — it has rice, meat, carrots and onions. My mother does the shopping, but I sometimes help her. We buy fruit and vegetables at the market near our house. I drink about two bottles of water a day.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Answer all five questions aloud, then compare with the model answer." }] }],
    },
    {
      slug: "u6-writing", title: "A recipe from my country", type: "WRITING", skill: "WRITING",
      objective: "Write a simple recipe.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "writing",
          task: "Write a simple recipe for a dish from your country. Write what you need (ingredients) and then 3–4 simple steps.",
          minWords: 40,
          model: "Shakarob salad\nYou need: four tomatoes, one onion, some salt and some green herbs.\n1. Wash the tomatoes and cut them into thin pieces.\n2. Cut the onion into very thin rings.\n3. Put everything in a bowl and add some salt.\n4. Add the herbs and serve it with hot plov.",
        },
        { type: "tip", text: t("In recipes we use the imperative: Wash…, Cut…, Add…, Serve…", "Retseptlarda buyruq mayli ishlatiladi: Wash…, Cut…, Add…, Serve…", "В рецептах используем повелительное наклонение: Wash…, Cut…, Add…, Serve…") },
      ],
      exercises: [{ title: "Your recipe", instructions: "Write at least 40 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your recipe here.", minWords: 40 }] }],
    },
    {
      slug: "u6-workbook", title: "Practice: food and quantities", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 20,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("How many apples do you want?"), order("Is there any milk?"), order("I'd like a bottle of water.")] },
        {
          title: "much or many?", instructions: "Type much or many.",
          questions: [
            gap("How ___ bread do we need?", ["much"], MUCH),
            gap("How ___ students are in your class?", ["many"], MANY),
            gap("How ___ is a kilo of grapes?", ["much"], MUCH),
            gap("How ___ eggs are in the box?", ["many"], MANY),
          ],
        },
      ],
    },
    {
      slug: "u6-test", title: "Unit 6 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to finish the unit.", minutes: 15, xp: 50,
      blocks: [{ type: "intro", text: t("10 questions on Unit 6. You need 70% to pass. You can try again.", "Unit 6 bo‘yicha 10 ta savol. O‘tish uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 6. Для сдачи нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 6 test", instructions: "Choose the correct answer.",
          questions: [
            mc("There is ___ milk in the fridge.", ["a", "some", "any", "many"], 1, SOME),
            mc("Are there ___ apples?", ["some", "a", "any", "much"], 2, ANY_Q),
            mc("How ___ eggs do you want?", ["much", "many", "any", "a"], 1, MANY),
            mc("How ___ water do you drink?", ["many", "much", "a", "some"], 1, MUCH),
            mc("Which noun is uncountable?", ["egg", "apple", "rice", "bottle"], 2, COUNT),
            mc("Can I have a ___ of water, please?", ["kilo", "bottle", "loaf", "price"], 1),
            mc("We need two ___ of rice for plov.", ["bottles", "kilos", "cups", "eggs"], 1),
            mc("There aren't ___ onions at home.", ["some", "any", "a", "much"], 1, ANY_Q),
            mc("A: How much is it? B: ___", ["It's 5,000 sum.", "There are five.", "Yes, it is.", "Five kilos."], 0, MUCH),
            mc("Choose the correct sentence.", ["I'd like some breads.", "I'd like a bread.", "I'd like some bread.", "I'd like many bread."], 2, COUNT),
          ],
        },
      ],
    },
  ],
};
