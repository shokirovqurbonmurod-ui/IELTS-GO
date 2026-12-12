/**
 * IELTS GO — A1 Beginner course. ORIGINAL content written for this platform:
 * no text, exercise or audio is copied from Solutions, Murphy or any other
 * publisher. Book-unit mapping (units.book_id / book_unit_ref) is added by the
 * content team once licences are confirmed.
 *
 * Lesson order per unit: vocabulary → grammar → reading → listening →
 * speaking → writing → workbook → unit test (pass mark 70%).
 */
import type { CefrLevel, I18nText, LessonBlock, LessonKind } from "@ea/shared";

export type SeedQuestion =
  | { type: "MULTIPLE_CHOICE"; prompt: string; options: string[]; answer: number; explain?: I18nText }
  | { type: "TRUE_FALSE_NOT_GIVEN"; prompt: string; answer: "True" | "False" | "Not given"; explain?: I18nText }
  | { type: "GAP_FILL"; prompt: string; answers: string[]; explain?: I18nText }
  | { type: "ORDERING"; prompt: string; answer: string; explain?: I18nText }
  | { type: "OPEN_WRITING"; prompt: string; minWords: number }
  | { type: "SPEAKING_RESPONSE"; prompt: string };

export interface SeedExercise {
  title: string;
  instructions: string;
  questions: SeedQuestion[];
}
export interface SeedLesson {
  slug: string;
  title: string;
  type: LessonKind;
  skill: "GRAMMAR" | "VOCABULARY" | "READING" | "LISTENING" | "SPEAKING" | "WRITING";
  objective: string;
  minutes: number;
  xp: number;
  blocks: LessonBlock[];
  exercises: SeedExercise[];
}
export interface SeedUnit {
  number: number;
  title: string;
  description: string;
  lessons: SeedLesson[];
}
export interface SeedCourse {
  slug: string;
  level: CefrLevel;
  title: string;
  description: string;
  units: SeedUnit[];
}

const t = (en: string, uz: string, ru: string): I18nText => ({ en, uz, ru });
const mc = (prompt: string, options: string[], answer: number, explain?: I18nText): SeedQuestion => ({ type: "MULTIPLE_CHOICE", prompt, options, answer, explain });
const gap = (prompt: string, answers: string[], explain?: I18nText): SeedQuestion => ({ type: "GAP_FILL", prompt, answers, explain });
const tf = (prompt: string, answer: "True" | "False" | "Not given", explain?: I18nText): SeedQuestion => ({ type: "TRUE_FALSE_NOT_GIVEN", prompt, answer, explain });
const order = (answer: string): SeedQuestion => ({ type: "ORDERING", prompt: "Put the words in the correct order.", answer });

const BE_I = t("We use am with I.", "I bilan am ishlatiladi.", "С I используется am.");
const BE_HE = t("We use is with he, she, it and singular nouns.", "he, she, it va birlikdagi otlar bilan is ishlatiladi.", "С he, she, it и существительными в единственном числе используется is.");
const BE_THEY = t("We use are with you, we, they and plural nouns.", "you, we, they va ko‘plikdagi otlar bilan are ishlatiladi.", "С you, we, they и существительными во множественном числе используется are.");
const HAS = t("he / she / it + has got.", "he / she / it bilan has got ishlatiladi.", "С he / she / it используется has got.");
const HAVE = t("I / you / we / they + have got.", "I / you / we / they bilan have got ishlatiladi.", "С I / you / we / they используется have got.");
const POSS = t("Add 's to a person to show that something belongs to them.", "Biror narsa kimgadir tegishli ekanini ko‘rsatish uchun shaxsga ’s qo‘shiladi.", "Чтобы показать принадлежность, к человеку добавляем ’s.");
const POSS_PL = t("Plural nouns ending in -s take only an apostrophe: parents'.", "-s bilan tugaydigan ko‘plikdagi otlarga faqat apostrof qo‘yiladi: parents’.", "К существительным во множественном числе на -s добавляем только апостроф: parents’.");

/* ================================ UNIT 1 ================================ */

const unit1: SeedUnit = {
  number: 1,
  title: "Hello! People and places",
  description: "Say who you are and where you are from. Grammar: the verb be (am, is, are).",
  lessons: [
    {
      slug: "u1-vocabulary", title: "Countries and nationalities", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Name countries and nationalities.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Learn 10 words to say where people are from.", "Odamlar qayerdan ekanini aytish uchun 10 ta so‘z o‘rganing.", "Выучите 10 слов, чтобы говорить, откуда люди.") },
        {
          type: "vocab",
          words: [
            { en: "Uzbekistan", pos: "NOUN", ipa: "/ˌʊzbekɪˈstɑːn/", uz: "O‘zbekiston", ru: "Узбекистан", example: "I'm from Uzbekistan." },
            { en: "Uzbek", pos: "ADJECTIVE", ipa: "/ˈʊzbek/", uz: "o‘zbek", ru: "узбек, узбекский", example: "She is Uzbek." },
            { en: "Russia", pos: "NOUN", ipa: "/ˈrʌʃə/", uz: "Rossiya", ru: "Россия", example: "Moscow is in Russia." },
            { en: "Russian", pos: "ADJECTIVE", ipa: "/ˈrʌʃn/", uz: "rus", ru: "русский", example: "Ivan is Russian." },
            { en: "Kazakhstan", pos: "NOUN", ipa: "/ˌkæzəkˈstɑːn/", uz: "Qozog‘iston", ru: "Казахстан", example: "Almaty is in Kazakhstan." },
            { en: "Turkey", pos: "NOUN", ipa: "/ˈtɜːki/", uz: "Turkiya", ru: "Турция", example: "Istanbul is in Turkey." },
            { en: "Turkish", pos: "ADJECTIVE", ipa: "/ˈtɜːkɪʃ/", uz: "turk", ru: "турецкий", example: "Elif is Turkish." },
            { en: "the UK", pos: "NOUN", ipa: "/ðə ˌjuː ˈkeɪ/", uz: "Buyuk Britaniya", ru: "Великобритания", example: "London is in the UK." },
            { en: "British", pos: "ADJECTIVE", ipa: "/ˈbrɪtɪʃ/", uz: "britaniyalik", ru: "британский", example: "Emma is British." },
            { en: "country", pos: "NOUN", ipa: "/ˈkʌntri/", uz: "mamlakat", ru: "страна", example: "What country are you from?" },
          ],
        },
        { type: "tip", text: t("Countries and nationalities always start with a capital letter: Uzbek, British.", "Mamlakat va millat nomlari doim bosh harf bilan yoziladi: Uzbek, British.", "Названия стран и национальностей всегда пишутся с заглавной буквы: Uzbek, British.") },
      ],
      exercises: [
        {
          title: "Choose the right word", instructions: "Choose the correct answer.",
          questions: [
            mc("Tashkent is in ___.", ["Uzbekistan", "Uzbek", "Russian", "British"], 0),
            mc("Emma is from London. She is ___.", ["British", "the UK", "Turkey", "Russia"], 0, t("After 'She is' we use the nationality (British). The UK is the country.", "‘She is’dan keyin millat ishlatiladi (British). The UK — mamlakat nomi.", "После ‘She is’ нужна национальность (British). The UK — название страны.")),
            mc("Ivan is from Moscow. He is ___.", ["Turkish", "Russian", "Russia", "Uzbek"], 1),
            mc("Istanbul is in ___.", ["Turkish", "Kazakhstan", "Turkey", "British"], 2),
          ],
        },
        {
          title: "Write the missing word", instructions: "Type one word.",
          questions: [
            gap("Almaty is in ___.", ["Kazakhstan"]),
            gap("Aziz is from Samarkand. He is ___.", ["Uzbek"]),
            gap("What ___ are you from?", ["country"]),
          ],
        },
      ],
    },
    {
      slug: "u1-grammar", title: "The verb be: am, is, are", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Use am, is and are in positive, negative and question forms.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "grammar",
          title: "be — am / is / are",
          explanation: t(
            "Use am with I, is with he / she / it, and are with you / we / they. In speaking we usually use short forms: I'm, he's, they're. Negative: add not (I'm not, she isn't, we aren't). Questions: put the verb first (Are you…? Is he…?).",
            "am — I bilan, is — he / she / it bilan, are — you / we / they bilan ishlatiladi. O‘zbek tilida “Men talabaman” deganda alohida fe’l kerak emas, ingliz tilida esa be albatta bo‘ladi: I am a student. Og‘zaki nutqda qisqa shakllar ishlatiladi: I’m, he’s, they’re. Inkor: not qo‘shiladi (I’m not, she isn’t, we aren’t). So‘roq: fe’l gap boshiga chiqadi (Are you…? Is he…?).",
            "am — с I, is — с he / she / it, are — с you / we / they. В русском «Я студент» глагол не нужен, а в английском be обязателен: I am a student. В устной речи используются краткие формы: I’m, he’s, they’re. Отрицание: добавляем not (I’m not, she isn’t, we aren’t). Вопрос: глагол ставим в начало (Are you…? Is he…?).",
          ),
          rules: [
            { form: "I + am ('m)", example: "I'm Aziz." },
            { form: "he / she / it + is ('s)", example: "She's from Bukhara." },
            { form: "you / we / they + are ('re)", example: "We're students." },
            { form: "negative: am not / isn't / aren't", example: "He isn't British." },
            { form: "question: Am I…? / Is he…? / Are you…?", example: "Are you from Tashkent?" },
          ],
          mistakes: [
            { wrong: "I student.", right: "I am a student.", why: t("English always needs the verb be.", "Ingliz tilida be fe’li tushib qolmaydi.", "В английском глагол be нельзя пропускать.") },
            { wrong: "She are my friend.", right: "She is my friend.", why: t("she → is", "she bilan is ishlatiladi.", "С she используется is.") },
          ],
        },
      ],
      exercises: [
        {
          title: "am, is or are?", instructions: "Type am, is or are.",
          questions: [
            gap("I ___ from Namangan.", ["am", "'m"], BE_I),
            gap("My brother ___ a doctor.", ["is"], BE_HE),
            gap("We ___ in the same class.", ["are"], BE_THEY),
            gap("___ you sixteen?", ["Are"], t("Questions start with the verb: Are you…?", "So‘roq gap fe’l bilan boshlanadi: Are you…?", "Вопрос начинается с глагола: Are you…?")),
            gap("It ___ a nice city.", ["is"], BE_HE),
          ],
        },
        {
          title: "Choose the correct sentence", instructions: "Only one sentence is correct.",
          questions: [
            mc("Choose the correct sentence.", ["She aren't at home.", "She isn't at home.", "She not at home.", "She don't at home."], 1, t("Negative of is: isn't (is not).", "is inkori: isn’t (is not).", "Отрицание is: isn’t (is not).")),
            mc("Choose the correct question.", ["Is they students?", "Are they students?", "Are students they?", "Do they students?"], 1, t("they → are; the verb comes first in a question.", "they bilan are; so‘roqda fe’l oldinga chiqadi.", "С they — are; в вопросе глагол стоит первым.")),
            mc("Choose the correct sentence.", ["I'm not hungry.", "I amn't hungry.", "I not hungry.", "I isn't hungry."], 0, t("The negative of I am is I'm not (never 'amn't').", "I am inkori — I’m not (“amn’t” shakli yo‘q).", "Отрицание I am — I’m not (формы «amn’t» нет).")),
          ],
        },
      ],
    },
    {
      slug: "u1-reading", title: "Meet my classmates", type: "READING", skill: "READING",
      objective: "Understand a short personal text.", minutes: 12, xp: 20,
      blocks: [
        { type: "intro", text: t("Read Madina's text about her class. Then answer the questions.", "Madinaning sinfi haqidagi matnni o‘qing va savollarga javob bering.", "Прочитайте текст Мадины о её классе и ответьте на вопросы.") },
        {
          type: "reading", title: "Meet my classmates",
          text: "Hi! My name is Madina. I'm fifteen and I'm from Fergana, in Uzbekistan. I'm a student at an English language school in Tashkent. My classmates are from different places. Timur is from Almaty. He's Kazakh and he's very funny. Elif is from Istanbul. She's Turkish and she's good at maths. Our teacher is Mr Brown. He's British, from Manchester. Our class is small, but it's very friendly.",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Madina is from Tashkent.", "False", t("She is from Fergana; her school is in Tashkent.", "U Farg‘onadan; maktabi Toshkentda.", "Она из Ферганы, а школа в Ташкенте.")),
            tf("Timur is Kazakh.", "True"),
            tf("Elif is good at maths.", "True"),
            tf("Mr Brown is from London.", "False", t("He is from Manchester.", "U Manchesterdan.", "Он из Манчестера.")),
            tf("Madina likes her teacher very much.", "Not given", t("The text says the class is friendly, but nothing about her feelings for the teacher.", "Matnda sinf do‘stona deyilgan, lekin o‘qituvchi haqida fikri aytilmagan.", "В тексте сказано, что класс дружный, но об отношении к учителю ничего нет.")),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [
            mc("How old is Madina?", ["14", "15", "16", "17"], 1),
            mc("Where is the language school?", ["Fergana", "Tashkent", "Almaty", "Manchester"], 1),
          ],
        },
      ],
    },
    {
      slug: "u1-listening", title: "At the language school", type: "LISTENING", skill: "LISTENING",
      objective: "Understand names, ages, numbers and places in a conversation.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Listen to Sardor at a language school. You can listen as many times as you like. Try to answer before you read the transcript.", "Sardorning til maktabidagi suhbatini tinglang. Xohlagancha qayta tinglashingiz mumkin. Matnni o‘qishdan oldin javob berishga harakat qiling.", "Послушайте разговор Сардора в языковой школе. Можно слушать сколько угодно раз. Постарайтесь ответить до того, как прочитаете текст.") },
        {
          type: "listening", title: "At the language school",
          script: "Receptionist: Good morning! Welcome to Bright English School. What's your name?\nSardor: Hello. My name's Sardor.\nReceptionist: Thank you, Sardor. Where are you from?\nSardor: I'm from Samarkand, but I live in Tashkent now.\nReceptionist: How old are you?\nSardor: I'm seventeen.\nReceptionist: Great. Your class is in room twelve. Your teacher is Ms Green.\nSardor: Is she American?\nReceptionist: No, she isn't. She's from Canada.",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("Where is Sardor from?", ["Tashkent", "Samarkand", "Bukhara", "Canada"], 1),
            mc("How old is he?", ["16", "17", "18", "7"], 1),
            mc("Which room is his class in?", ["2", "12", "20", "22"], 1),
            mc("Where is Ms Green from?", ["the USA", "the UK", "Canada", "Australia"], 2),
          ],
        },
      ],
    },
    {
      slug: "u1-speaking", title: "Introduce yourself", type: "SPEAKING", skill: "SPEAKING",
      objective: "Say your name, age and where you are from.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Answer the questions aloud in full sentences. Record yourself on your phone and listen: did you use am / is / are in every sentence?", "Savollarga ovoz chiqarib, to‘liq gaplar bilan javob bering. Telefoningizga yozib oling va tinglang: har bir gapda am / is / are bormi?", "Ответьте на вопросы вслух полными предложениями. Запишите себя на телефон и послушайте: есть ли am / is / are в каждом предложении?") },
        {
          type: "speaking",
          prompts: ["What's your name?", "How old are you?", "Where are you from?", "Where do you live now?", "What's your favourite subject?"],
          model: "Hi! My name's Jasur. I'm sixteen. I'm from Andijan, but I live in Tashkent now. I'm a student. My favourite subject is English.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Answer all five questions aloud, then compare with the model answer." }] }],
    },
    {
      slug: "u1-writing", title: "A profile about you", type: "WRITING", skill: "WRITING",
      objective: "Write a short personal profile.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "writing",
          task: "Write a short profile about yourself for the class website. Write your name, age, city, country and one interesting fact.",
          minWords: 30,
          model: "My name is Nilufar. I'm fourteen years old. I'm from Khiva, a beautiful old city in Uzbekistan. I'm a student at School 5. My best friend is Kamola. She's very kind. My favourite colour is green.",
        },
        { type: "tip", text: t("Check every sentence: a capital letter at the start, a full stop at the end, and a verb (am / is / are).", "Har bir gapni tekshiring: boshida bosh harf, oxirida nuqta va fe’l (am / is / are) bo‘lsin.", "Проверьте каждое предложение: заглавная буква в начале, точка в конце и глагол (am / is / are).") },
      ],
      exercises: [{ title: "Your profile", instructions: "Write at least 30 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your profile here.", minWords: 30 }] }],
    },
    {
      slug: "u1-workbook", title: "Practice: be and countries", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 20,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("Where are you from?"), order("My sister is a teacher."), order("They aren't from Russia.")] },
        {
          title: "Short answers", instructions: "Type one word.",
          questions: [
            gap("A: Is Emma British? B: Yes, she ___.", ["is"], t("Short answer: Yes, she is.", "Qisqa javob: Yes, she is.", "Краткий ответ: Yes, she is.")),
            gap("A: Are you Turkish? B: No, I'm ___. I'm Uzbek.", ["not"], t("Short answer: No, I'm not.", "Qisqa javob: No, I’m not.", "Краткий ответ: No, I’m not.")),
            gap("Tom and I ___ friends.", ["are"], t("Tom and I = we → are.", "Tom and I = we → are.", "Tom and I = we → are.")),
          ],
        },
      ],
    },
    {
      slug: "u1-test", title: "Unit 1 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to open Unit 2.", minutes: 15, xp: 50,
      blocks: [{ type: "intro", text: t("10 questions on Unit 1. You need 70% to open the next unit. You can try again.", "Unit 1 bo‘yicha 10 ta savol. Keyingi unit ochilishi uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 1. Чтобы открыть следующий юнит, нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 1 test", instructions: "Choose the correct answer.",
          questions: [
            mc("I ___ from Bukhara.", ["is", "am", "are", "be"], 1, BE_I),
            mc("They ___ my classmates.", ["is", "am", "are", "be"], 2, BE_THEY),
            mc("Ali is from Istanbul. He's ___.", ["Turkey", "Turkish", "Turks", "Turkeyish"], 1, t("Nationality: Turkish. Country: Turkey.", "Millat: Turkish. Mamlakat: Turkey.", "Национальность: Turkish. Страна: Turkey.")),
            mc("___ she your teacher?", ["Are", "Am", "Is", "Do"], 2, BE_HE),
            mc("We ___ late. We're on time!", ["isn't", "aren't", "amn't", "not"], 1, t("we → aren't.", "we bilan aren’t.", "С we — aren’t.")),
            mc("London is in ___.", ["the UK", "British", "English", "Britishland"], 0),
            mc("A: Are you Russian? B: No, ___.", ["I'm not", "I not", "I isn't", "I amn't"], 0, t("Short answer: No, I'm not.", "Qisqa javob: No, I’m not.", "Краткий ответ: No, I’m not.")),
            mc("What country ___ you from?", ["is", "are", "am", "do"], 1, BE_THEY),
            mc("My parents ___ doctors.", ["is", "are", "am", "be"], 1, BE_THEY),
            mc("Choose the correct sentence.", ["It are a big city.", "It's a big city.", "It a big city.", "Its a big city."], 1, t("It's = it is. 'Its' without an apostrophe means 'belonging to it'.", "It’s = it is. Apostrofsiz “its” — “uning” degani.", "It’s = it is. «Its» без апострофа значит «его/её».")),
          ],
        },
      ],
    },
  ],
};

/* ================================ UNIT 2 ================================ */

const unit2: SeedUnit = {
  number: 2,
  title: "Family and friends",
  description: "Talk about your family. Grammar: have got / has got and possessive 's.",
  lessons: [
    {
      slug: "u2-vocabulary", title: "Family words", type: "VOCABULARY", skill: "VOCABULARY",
      objective: "Name members of your family.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Learn 10 family words.", "Oilaga oid 10 ta so‘zni o‘rganing.", "Выучите 10 слов о семье.") },
        {
          type: "vocab",
          words: [
            { en: "mother", pos: "NOUN", ipa: "/ˈmʌðə/", uz: "ona", ru: "мать", example: "My mother is a nurse." },
            { en: "father", pos: "NOUN", ipa: "/ˈfɑːðə/", uz: "ota", ru: "отец", example: "My father is tall." },
            { en: "parents", pos: "NOUN", ipa: "/ˈpeərənts/", uz: "ota-ona", ru: "родители", example: "My parents are from Samarkand." },
            { en: "brother", pos: "NOUN", ipa: "/ˈbrʌðə/", uz: "aka, uka", ru: "брат", example: "I've got one brother." },
            { en: "sister", pos: "NOUN", ipa: "/ˈsɪstə/", uz: "opa, singil", ru: "сестра", example: "My sister is ten." },
            { en: "grandmother", pos: "NOUN", ipa: "/ˈɡrænmʌðə/", uz: "buvi", ru: "бабушка", example: "My grandmother makes great plov." },
            { en: "grandfather", pos: "NOUN", ipa: "/ˈɡrænfɑːðə/", uz: "bobo", ru: "дедушка", example: "My grandfather is seventy." },
            { en: "aunt", pos: "NOUN", ipa: "/ɑːnt/", uz: "xola, amma", ru: "тётя", example: "My aunt lives in Bukhara." },
            { en: "uncle", pos: "NOUN", ipa: "/ˈʌŋkl/", uz: "tog‘a, amaki", ru: "дядя", example: "My uncle is a driver." },
            { en: "cousin", pos: "NOUN", ipa: "/ˈkʌzn/", uz: "amakivachcha, xolavachcha", ru: "двоюродный брат / сестра", example: "My cousin is my best friend." },
          ],
        },
        { type: "tip", text: t("English has one word for older and younger siblings: brother (aka / uka), sister (opa / singil).", "Ingliz tilida aka va uka uchun bitta so‘z bor — brother, opa va singil uchun — sister.", "В английском одно слово для старшего и младшего: brother (брат), sister (сестра).") },
      ],
      exercises: [
        {
          title: "Who is it?", instructions: "Choose the correct answer.",
          questions: [
            mc("My mother's mother is my ___.", ["aunt", "grandmother", "sister", "cousin"], 1),
            mc("My father's brother is my ___.", ["uncle", "cousin", "grandfather", "aunt"], 0),
            mc("My aunt's son is my ___.", ["brother", "uncle", "cousin", "father"], 2),
            mc("My mother and father are my ___.", ["parents", "cousins", "grandparents", "uncles"], 0),
          ],
        },
        {
          title: "Write the word", instructions: "Type one word.",
          questions: [
            gap("My father's father is my ___.", ["grandfather", "grandpa"]),
            gap("My mother's sister is my ___.", ["aunt"]),
            gap("I'm a boy. My parents' daughter is my ___.", ["sister"]),
          ],
        },
      ],
    },
    {
      slug: "u2-grammar", title: "have got and possessive 's", type: "GRAMMAR", skill: "GRAMMAR",
      objective: "Talk about family and things with have got and 's.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "grammar",
          title: "have got / has got · possessive 's",
          explanation: t(
            "Use have got / has got to talk about family and things you own: I've got a brother. She's got a cat. Negative: haven't got / hasn't got. Question: Have you got…? Has he got…? To show who something belongs to, add 's to the person: Aziz's phone, my sister's room. Plural nouns ending in -s take only an apostrophe: my parents' car.",
            "Oila a’zolari va narsalar haqida gapirganda have got / has got ishlatiladi: I’ve got a brother — Mening akam (ukam) bor. he / she / it bilan has got: She’s got a cat. Inkor: haven’t got / hasn’t got. So‘roq: Have you got…? Has he got…? Biror narsa kimga tegishli ekanini ko‘rsatish uchun shaxsga ’s qo‘shiladi: Aziz’s phone — Azizning telefoni. -s bilan tugaydigan ko‘plikdagi otlarga faqat apostrof qo‘yiladi: my parents’ car — ota-onamning mashinasi.",
            "have got / has got используется, когда говорим о семье и вещах: I’ve got a brother — У меня есть брат. С he / she / it — has got: She’s got a cat. Отрицание: haven’t got / hasn’t got. Вопрос: Have you got…? Has he got…? Чтобы показать, кому что принадлежит, к человеку добавляем ’s: Aziz’s phone — телефон Азиза. К существительным во множественном числе на -s добавляем только апостроф: my parents’ car — машина моих родителей.",
          ),
          rules: [
            { form: "I / you / we / they + have got ('ve got)", example: "We've got a big family." },
            { form: "he / she / it + has got ('s got)", example: "He's got two sisters." },
            { form: "negative: haven't got / hasn't got", example: "I haven't got a cousin." },
            { form: "question: Have … got? / Has … got?", example: "Has she got a phone?" },
            { form: "person + 's", example: "This is Laylo's bag." },
          ],
          mistakes: [
            { wrong: "She have got a dog.", right: "She has got a dog.", why: HAS },
            { wrong: "the book of Aziz", right: "Aziz's book", why: POSS },
          ],
        },
        { type: "tip", text: t("'s can mean is (he's tall), has (he's got) or belongs to (Ali's car). Look at the words around it.", "’s uch xil ma’noda keladi: is (he’s tall), has (he’s got) yoki egalik (Ali’s car). Atrofidagi so‘zlarga qarang.", "’s может значить is (he’s tall), has (he’s got) или принадлежность (Ali’s car). Смотрите на соседние слова.") },
      ],
      exercises: [
        {
          title: "have or has?", instructions: "Type one word.",
          questions: [
            gap("My brother ___ got a new bike.", ["has", "'s"], HAS),
            gap("We ___ got a dog.", ["have", "'ve"], HAVE),
            gap("___ you got any cousins?", ["Have"], HAVE),
            gap("She ___ got a sister. She's got two brothers.", ["hasn't", "has not"], t("Negative: hasn't got.", "Inkor: hasn’t got.", "Отрицание: hasn’t got.")),
          ],
        },
        {
          title: "Possessive 's", instructions: "Choose the correct answer.",
          questions: [
            mc("This is ___ bag.", ["Laylo", "Laylo's", "Laylos", "Laylo is"], 1, POSS),
            mc("I've got two parents. My ___ house is big.", ["parent's", "parents'", "parents", "parent"], 1, POSS_PL),
            mc("In 'He's got a car', 's means…", ["is", "has", "belongs to", "was"], 1, t("He's got = he has got.", "He’s got = he has got.", "He’s got = he has got.")),
          ],
        },
      ],
    },
    {
      slug: "u2-reading", title: "My family", type: "READING", skill: "READING",
      objective: "Understand a text about a family.", minutes: 12, xp: 20,
      blocks: [
        { type: "intro", text: t("Read Bekzod's text about his family.", "Bekzodning oilasi haqidagi matnini o‘qing.", "Прочитайте текст Бекзода о его семье.") },
        {
          type: "reading", title: "My family",
          text: "My name is Bekzod and I'm twelve. I've got a big family. My father is an engineer and my mother is a teacher. I've got one sister and two brothers. My sister's name is Zarina. She's eighteen and she's a student at university. My brothers, Doniyor and Sanjar, are twins. They're eight. We live with my grandparents in a house in Andijan. My grandmother has got a beautiful garden. My grandfather hasn't got a car, but he's got an old bicycle!",
        },
      ],
      exercises: [
        {
          title: "True, False or Not given", instructions: "True = the text says this. False = the text says the opposite. Not given = the text doesn't say.",
          questions: [
            tf("Bekzod has got three brothers.", "False", t("He has got two brothers and one sister.", "Uning ikki ukasi va bitta opasi bor.", "У него два брата и одна сестра.")),
            tf("Zarina is a university student.", "True"),
            tf("Doniyor and Sanjar are the same age.", "True", t("They are twins, so they are the same age.", "Ular egizak, demak tengdosh.", "Они близнецы, значит ровесники.")),
            tf("Bekzod's grandfather has got a car.", "False"),
            tf("Bekzod's mother teaches English.", "Not given", t("She is a teacher, but the text doesn't say which subject.", "U o‘qituvchi, lekin qaysi fandan ekani aytilmagan.", "Она учитель, но предмет не указан.")),
          ],
        },
        {
          title: "Details", instructions: "Choose the correct answer.",
          questions: [mc("Where does Bekzod's family live?", ["in a flat in Tashkent", "in a house in Andijan", "in a house in Fergana", "with his aunt"], 1)],
        },
      ],
    },
    {
      slug: "u2-listening", title: "Family photos", type: "LISTENING", skill: "LISTENING",
      objective: "Understand people talking about family photos.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Aziza shows Kamol her family photos. Listen and answer.", "Aziza Kamolga oilaviy suratlarini ko‘rsatyapti. Tinglang va javob bering.", "Азиза показывает Камолу семейные фото. Послушайте и ответьте.") },
        {
          type: "listening", title: "Family photos",
          script: "Aziza: Look, Kamol. These are my family photos.\nKamol: Oh, nice! Who's this?\nAziza: That's my mum. She's a doctor.\nKamol: And who's the man with the glasses?\nAziza: That's my uncle Rustam, my mum's brother. He's a pilot.\nKamol: Wow! Has he got any children?\nAziza: Yes, he has. He's got a son, Akmal. Akmal is my favourite cousin.\nKamol: How old is he?\nAziza: He's nine. And this is our cat, Momo!",
        },
      ],
      exercises: [
        {
          title: "Listen and choose", instructions: "Choose the correct answer.",
          questions: [
            mc("What's Aziza's mum's job?", ["teacher", "doctor", "pilot", "nurse"], 1),
            mc("Who is Rustam?", ["Aziza's father", "Aziza's brother", "Aziza's uncle", "Aziza's cousin"], 2),
            mc("How old is Akmal?", ["5", "9", "19", "12"], 1),
            mc("What's the cat's name?", ["Mimi", "Momo", "Akmal", "Kamol"], 1),
          ],
        },
      ],
    },
    {
      slug: "u2-speaking", title: "Talk about your family", type: "SPEAKING", skill: "SPEAKING",
      objective: "Describe your family in a few sentences.", minutes: 10, xp: 20,
      blocks: [
        { type: "intro", text: t("Answer aloud. Use have got / has got and 's in your answers.", "Ovoz chiqarib javob bering. Javoblaringizda have got / has got va ’s ishlating.", "Отвечайте вслух. Используйте have got / has got и ’s.") },
        {
          type: "speaking",
          prompts: ["How many people are there in your family?", "Have you got any brothers or sisters?", "What are their names?", "What are your parents' jobs?", "Who is your favourite relative? Why?"],
          model: "There are five people in my family. I've got one brother and one sister. My brother's name is Otabek and my sister's name is Malika. My father is a driver and my mother is a nurse. My favourite relative is my grandmother, because she's very kind.",
        },
      ],
      exercises: [{ title: "Your turn", instructions: "Practise aloud, then mark the task as done.", questions: [{ type: "SPEAKING_RESPONSE", prompt: "Answer all five questions aloud, then compare with the model answer." }] }],
    },
    {
      slug: "u2-writing", title: "An email about your family", type: "WRITING", skill: "WRITING",
      objective: "Write a short informal email.", minutes: 15, xp: 20,
      blocks: [
        {
          type: "writing",
          task: "Write an email to a new pen friend about your family. Use have got / has got and 's.",
          minWords: 35,
          model: "Hi Sam,\nI'm Diyora. I've got a small family: my mum, my dad and my little brother. My dad's name is Farrukh. He's a chef and he's got a restaurant in Tashkent. My brother is six and he's got a lot of toys!\nWrite soon,\nDiyora",
        },
        { type: "tip", text: t("An informal email starts with Hi + name and ends with Write soon / Best wishes + your name.", "Norasmiy xat Hi + ism bilan boshlanadi va Write soon / Best wishes + ismingiz bilan tugaydi.", "Неформальное письмо начинается с Hi + имя и заканчивается Write soon / Best wishes + ваше имя.") },
      ],
      exercises: [{ title: "Your email", instructions: "Write at least 35 words.", questions: [{ type: "OPEN_WRITING", prompt: "Write your email here.", minWords: 35 }] }],
    },
    {
      slug: "u2-workbook", title: "Practice: family and have got", type: "WORKBOOK", skill: "GRAMMAR",
      objective: "Revise the unit before the test.", minutes: 10, xp: 20,
      blocks: [{ type: "intro", text: t("Extra practice before the unit test.", "Unit testdan oldin qo‘shimcha mashq.", "Дополнительная практика перед тестом по юниту.") }],
      exercises: [
        { title: "Word order", instructions: "Tap the words in the correct order.", questions: [order("Have you got a big family?"), order("My cousin hasn't got a phone."), order("This is my sister's room.")] },
        {
          title: "Short answers", instructions: "Type one word.",
          questions: [
            gap("A: Has your father got a car? B: Yes, he ___.", ["has"], t("Short answer: Yes, he has.", "Qisqa javob: Yes, he has.", "Краткий ответ: Yes, he has.")),
            gap("A: Have they got a garden? B: No, they ___.", ["haven't", "have not"], t("Short answer: No, they haven't.", "Qisqa javob: No, they haven’t.", "Краткий ответ: No, they haven’t.")),
            gap("My mother's sister is my ___.", ["aunt"]),
          ],
        },
      ],
    },
    {
      slug: "u2-test", title: "Unit 2 test", type: "REVIEW", skill: "GRAMMAR",
      objective: "Score at least 70% to finish the unit.", minutes: 15, xp: 50,
      blocks: [{ type: "intro", text: t("10 questions on Unit 2. You need 70% to pass. You can try again.", "Unit 2 bo‘yicha 10 ta savol. O‘tish uchun 70% kerak. Qayta topshirish mumkin.", "10 вопросов по юниту 2. Для сдачи нужно 70%. Можно пересдать.") }],
      exercises: [
        {
          title: "Unit 2 test", instructions: "Choose the correct answer.",
          questions: [
            mc("My father's sister is my ___.", ["cousin", "aunt", "uncle", "grandmother"], 1),
            mc("She ___ got two cousins.", ["have", "has", "is", "are"], 1, HAS),
            mc("___ you got a pet?", ["Has", "Have", "Are", "Do"], 1, HAVE),
            mc("They ___ got a car. They go by bus.", ["haven't", "hasn't", "aren't", "don't"], 0, HAVE),
            mc("This is ___ phone.", ["Bobur", "Bobur's", "Boburs'", "Bobur is"], 1, POSS),
            mc("I've got two brothers. My ___ names are Ali and Vali.", ["brother's", "brothers'", "brothers", "brother"], 1, POSS_PL),
            mc("My mother's mother is my ___.", ["grandmother", "aunt", "sister", "cousin"], 0),
            mc("A: Has he got a sister? B: No, he ___.", ["hasn't", "haven't", "isn't", "doesn't"], 0, HAS),
            mc("I ___ got a brother, but I've got two sisters.", ["haven't", "hasn't", "am not", "have"], 0, HAVE),
            mc("Choose the correct sentence.", ["She have got a cat.", "She's got a cat.", "She got has a cat.", "She has a got cat."], 1, HAS),
          ],
        },
      ],
    },
  ],
};

export const A1_COURSE: SeedCourse = {
  slug: "a1-beginner",
  level: "A1",
  title: "A1 Beginner",
  description: "Original IELTS GO course for your first steps in English. Every unit: words, grammar, reading, listening, speaking, writing, practice and a unit test.",
  units: [unit1, unit2],
};
