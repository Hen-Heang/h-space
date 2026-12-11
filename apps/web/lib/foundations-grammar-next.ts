import type { LessonDetail } from "@/lib/types"

// Next-step grammar for Hengo Foundations (orders 25–28).
//
// Fills beginner patterns that the original seed and the Core Korean batch do
// not teach as lessons: before/after/while, noun modifiers, trying, comparing,
// deciding, the progressive -고 있어요, -(으)ㄹ래요? invitations, N에 대해, and
// writing noun + 하다 verbs. Added after the existing lessons so earlier IDs and
// learner progress (kori_foundation_progress) are untouched.
export const GRAMMAR_NEXT_FOUNDATIONS_VERSION = "2026-12-11.1"

export const GRAMMAR_NEXT_FOUNDATIONS: LessonDetail[] = [
  {
    id: "grammar-25",
    track: "grammar",
    order: 25,
    title: "Before, After & While",
    subtitle: "Put actions in order with -기 전에, -(으)ㄴ 후에 and -(으)면서",
    level: "Elementary",
    estimatedMinutes: 12,
    completed: false,
    progress: 0,
    intro:
      "Daily Korean constantly orders actions: what you do before work, after lunch, or while commuting. Three endings cover most of it. They all attach to a verb stem, and the main verb at the end of the sentence still carries the tense.",
    cards: [
      {
        hangul: "-기 전에",
        romanization: "-gi jeone",
        meaning: "Before doing ... Attach 기 전에 to any verb stem; there is no 받침 change.",
        example: "자기 전에 이를 닦아요.",
        exampleTranslation: "I brush my teeth before I go to sleep.",
        note: "With a noun, drop 기: 회의 전에 (before the meeting), 30분 전에 (30 minutes ago/before).",
      },
      {
        hangul: "-(으)ㄴ 후에",
        romanization: "-(eu)n hue",
        meaning:
          "After doing ... Stem with 받침 + 은 후에 (먹은 후에); without 받침 + ㄴ 후에 (본 후에).",
        example: "점심을 먹은 후에 회의가 있어요.",
        exampleTranslation: "I have a meeting after eating lunch.",
        note: "-(으)ㄴ 다음에 means the same. With a noun: 퇴근 후에 (after work).",
      },
      {
        hangul: "-(으)면서",
        romanization: "-(eu)myeonseo",
        meaning:
          "While doing ... The same person does two things at once. 받침 + 으면서, no 받침 + 면서.",
        example: "음악을 들으면서 공부해요.",
        exampleTranslation: "I study while listening to music.",
        note: "듣다 is ㄷ-irregular, so it becomes 들으면서.",
      },
      {
        hangul: "-기 전에는 ... 지금은 ...",
        romanization: "-gi jeoneun ... jigeumeun ...",
        meaning: "Before ..., (but) now ... A handy frame for talking about how your life changed.",
        example: "한국에 오기 전에는 지하철을 안 탔어요. 지금은 매일 타요.",
        exampleTranslation:
          "Before coming to Korea I didn't ride the subway. Now I ride it every day.",
      },
    ],
    exercises: [
      {
        id: "grammar-25-e1",
        type: "multiple-choice",
        prompt: "Which means 'after eating lunch'?",
        options: ["점심을 먹기 전에", "점심을 먹은 후에", "점심을 먹으면서", "점심을 먹어서"],
        answerIndex: 1,
        explanation: "먹다 has 받침, so it takes 은 후에: 먹은 후에.",
      },
      {
        id: "grammar-25-e2",
        type: "multiple-choice",
        prompt: "Which means 'I watch videos while eating'?",
        options: [
          "밥을 먹으면서 영상을 봐요.",
          "밥을 먹은 후에 영상을 봐요.",
          "밥을 먹기 전에 영상을 봐요.",
          "밥을 먹지만 영상을 봐요.",
        ],
        answerIndex: 0,
        explanation: "-(으)면서 joins two things the same person does at the same time.",
      },
      {
        id: "grammar-25-e3",
        type: "type-answer",
        prompt:
          "Complete: 회의가 끝나___ 전에 자료를 보내 주세요. (Please send the file before the meeting ends.)",
        answer: "기",
        explanation: "Verb stem + 기 전에: 끝나기 전에.",
      },
      {
        id: "grammar-25-e4",
        type: "type-answer",
        prompt:
          "Complete with one syllable: 영화를 ___ 후에 저녁을 먹었어요. (After watching the movie, I ate dinner.)",
        answer: "본",
        explanation: "보다 has no 받침, so it takes ㄴ 후에: 본 후에.",
      },
    ],
  },
  {
    id: "grammar-26",
    track: "grammar",
    order: 26,
    title: "Describing Nouns",
    subtitle: "Turn a verb into a describer with -는, -(으)ㄴ and -(으)ㄹ",
    level: "Elementary",
    estimatedMinutes: 15,
    completed: false,
    progress: 0,
    intro:
      "In Korean the description always comes before the noun. A verb stem plus a modifier ending turns a whole phrase into a describer: 'the movie (that) I watched', 'work (that) I will do'. The ending shows the time: -는 for now, -(으)ㄴ for the past, -(으)ㄹ for the future. Descriptive verbs (adjectives) use -(으)ㄴ for the present.",
    cards: [
      {
        hangul: "V-는 + N",
        romanization: "-neun",
        meaning: "Present: the noun that someone does/is doing. Add 는 to the verb stem.",
        example: "제가 자주 가는 카페예요.",
        exampleTranslation: "This is the cafe I often go to.",
        note: "있다/없다 words also take -는: 맛있는 음식, 재미없는 영화.",
      },
      {
        hangul: "V-(으)ㄴ + N",
        romanization: "-(eu)n",
        meaning: "Past: the noun that someone did. 받침 + 은 (먹은), no 받침 + ㄴ (본).",
        example: "어제 본 영화가 재미있었어요.",
        exampleTranslation: "The movie I watched yesterday was fun.",
      },
      {
        hangul: "V-(으)ㄹ + N",
        romanization: "-(eu)l",
        meaning:
          "Future or 'to do': the noun that someone will do. 받침 + 을 (먹을), no 받침 + ㄹ (할).",
        example: "오늘 할 일이 많아요.",
        exampleTranslation: "I have a lot of work to do today.",
        note: "Very common set phrases: 먹을 것 (something to eat), 할 말 (something to say).",
      },
      {
        hangul: "A-(으)ㄴ + N",
        romanization: "-(eu)n",
        meaning:
          "Descriptive verbs (adjectives) use -(으)ㄴ for the present: 크다 → 큰, 바쁘다 → 바쁜, 좋다 → 좋은.",
        example: "오늘은 바쁜 날이에요.",
        exampleTranslation: "Today is a busy day.",
      },
      {
        hangul: "Reading tip: find the noun first",
        meaning:
          "In a long phrase, the noun at the end is what it is about; everything before it describes that noun.",
        example: "회의에서 이야기한 내용을 정리했어요.",
        exampleTranslation:
          "I summarized what we talked about in the meeting (lit. the content talked about in the meeting).",
      },
    ],
    exercises: [
      {
        id: "grammar-26-e1",
        type: "multiple-choice",
        prompt: "Which means 'the movie I watched yesterday'?",
        options: ["어제 보는 영화", "어제 본 영화", "어제 볼 영화", "어제 보고 영화"],
        answerIndex: 1,
        explanation: "A finished action uses -(으)ㄴ: 보다 → 본.",
      },
      {
        id: "grammar-26-e2",
        type: "multiple-choice",
        prompt: "Which means 'things to do tomorrow'?",
        options: ["내일 할 일", "내일 한 일", "내일 하는 일", "내일 해서 일"],
        answerIndex: 0,
        explanation: "Something still to be done uses -(으)ㄹ: 하다 → 할.",
      },
      {
        id: "grammar-26-e3",
        type: "multiple-choice",
        prompt: "Which means 'a delicious restaurant'?",
        options: ["맛있은 식당", "맛있는 식당", "맛있을 식당", "맛있게 식당"],
        answerIndex: 1,
        explanation: "있다/없다 words take -는 even though they describe: 맛있는.",
      },
      {
        id: "grammar-26-e4",
        type: "type-answer",
        prompt: "Complete: 제가 자주 가___ 카페예요. (This is the cafe I often go to.)",
        answer: "는",
        explanation: "A habitual/present action uses -는: 가는 카페.",
      },
    ],
  },
  {
    id: "grammar-27",
    track: "grammar",
    order: 27,
    title: "Try, Compare & Decide",
    subtitle: "-아/어 보다, N보다 더, 제일, and -기로 하다",
    level: "Elementary",
    estimatedMinutes: 12,
    completed: false,
    progress: 0,
    intro:
      "These patterns make conversation feel natural: suggesting someone try something, comparing two things, saying what you like most, and reporting a plan you agreed on.",
    cards: [
      {
        hangul: "-아/어 보세요",
        romanization: "-a/eo boseyo",
        meaning: "Try doing ... (a friendly suggestion). Verb + 아/어 + 보다.",
        example: "이 김치 한번 먹어 보세요.",
        exampleTranslation: "Try this kimchi.",
        note: "The 'have you ever ...?' pattern -아/어 본 적이 있어요 is built on this same 보다.",
      },
      {
        hangul: "-아/어 볼게요 / -아/어 봤어요",
        romanization: "-a/eo bolgeyo / -a/eo bwasseoyo",
        meaning: "I'll try doing ... / I tried doing ...",
        example: "제가 다시 확인해 볼게요.",
        exampleTranslation: "I'll check it again.",
      },
      {
        hangul: "N보다 (더)",
        romanization: "boda (deo)",
        meaning:
          "More ... than N. 보다 attaches to the thing you compare against; 더 (more) is optional but common.",
        example: "오늘이 어제보다 더 추워요.",
        exampleTranslation: "Today is colder than yesterday.",
      },
      {
        hangul: "제일 / 가장",
        romanization: "jeil / gajang",
        meaning: "The most. 제일 is more conversational; 가장 is more formal or written.",
        example: "한국 음식 중에서 비빔밥을 제일 좋아해요.",
        exampleTranslation: "Of Korean foods, I like bibimbap the most.",
      },
      {
        hangul: "-기로 하다",
        romanization: "-giro hada",
        meaning: "Decide / agree to do ... Usually past (-기로 했어요) for a plan already made.",
        example: "다음 주에 같이 영화를 보기로 했어요.",
        exampleTranslation: "We decided to watch a movie together next week.",
      },
    ],
    exercises: [
      {
        id: "grammar-27-e1",
        type: "multiple-choice",
        prompt: "A friend offers you food. Which means 'Try it'?",
        options: ["먹어 보세요.", "먹어 봤어요.", "먹기로 했어요.", "먹은 후에요."],
        answerIndex: 0,
        explanation: "-아/어 보세요 suggests that someone try doing something.",
      },
      {
        id: "grammar-27-e2",
        type: "multiple-choice",
        prompt: "Which means 'Today is colder than yesterday'?",
        options: [
          "어제가 오늘보다 더 추워요.",
          "오늘이 어제보다 더 추워요.",
          "오늘보다 어제가 더 추워요.",
          "오늘이 어제 더 추워요.",
        ],
        answerIndex: 1,
        explanation: "보다 goes on the thing compared against (어제), and the subject is 오늘.",
      },
      {
        id: "grammar-27-e3",
        type: "type-answer",
        prompt:
          "Complete: 주말에 같이 운동하___ 했어요. (We decided to work out together this weekend.)",
        answer: "기로",
        explanation: "Verb stem + 기로 하다 = decide to.",
      },
      {
        id: "grammar-27-e4",
        type: "type-answer",
        prompt: "Complete with one syllable: 제가 다시 확인해 ___게요. (I'll try checking again.)",
        answer: "볼",
        explanation: "-아/어 볼게요 = I'll try doing.",
      },
    ],
  },
  {
    id: "grammar-28",
    track: "grammar",
    order: 28,
    title: "Now, Invitations & Topics",
    subtitle: "-고 있어요, -(으)ㄹ래요?, N에 대해, and noun + 하다",
    level: "Elementary",
    estimatedMinutes: 12,
    completed: false,
    progress: 0,
    intro:
      "Four small patterns that come up in almost every conversation: saying what you are doing right now, inviting someone, naming the topic you want to talk about, and writing noun + 하다 verbs correctly.",
    cards: [
      {
        hangul: "-고 있어요",
        romanization: "-go isseoyo",
        meaning: "Am/is/are doing ... right now (progressive). Verb stem + 고 있어요.",
        example: "지금 저녁을 요리하고 있어요.",
        exampleTranslation: "I'm cooking dinner right now.",
        note: "-고 on its own means 'and' (요리하고 ... = cook and ...), so it can't end a sentence.",
      },
      {
        hangul: "-(으)ㄹ래요?",
        romanization: "-(eu)llaeyo?",
        meaning:
          "Do you want to ...? A friendly invitation that asks what the other person wants. 받침 + 을래요 (먹을래요), no 받침 + ㄹ래요 (마실래요).",
        example: "같이 커피 마실래요?",
        exampleTranslation: "Do you want to get coffee together?",
        note: "-(으)ㄹ까요? means 'shall we?'. Both work as invitations; a plain 먹어요? only asks a question.",
      },
      {
        hangul: "N에 대해(서)",
        romanization: "e daehae(seo)",
        meaning: "About N. Use it with 이야기하다, 말하다, 알다, 생각하다, 질문하다.",
        example: "한국의 여름에 대해 이야기하고 싶어요.",
        exampleTranslation: "I want to talk about summer in Korea.",
        note: "Before a noun it becomes N에 대한 N: 한국 문화에 대한 책 (a book about Korean culture).",
      },
      {
        hangul: "N을/를 하다 = N하다",
        romanization: "eul/reul hada = hada",
        meaning:
          "Activity nouns work both ways: 산책을 했어요 = 산책했어요. Keep 을/를 when you separate them.",
        example: "어제 공원에서 산책을 했어요.",
        exampleTranslation: "I took a walk in the park yesterday.",
      },
      {
        hangul: "하다 verbs are one word",
        meaning:
          "Written without the particle, noun + 하다 is a single word, so there is no space: 이야기했어요, 계속하겠습니다, 공부해요.",
        example: "팀장님과 이야기했어요.",
        exampleTranslation: "I talked with the team lead.",
      },
    ],
    exercises: [
      {
        id: "grammar-28-e1",
        type: "multiple-choice",
        prompt: "Which means 'I'm cooking right now'?",
        options: [
          "지금 요리하고 있어요.",
          "지금 요리하고.",
          "지금 요리했어요.",
          "지금 요리할래요?",
        ],
        answerIndex: 0,
        explanation: "-고 있어요 is the progressive: doing it right now.",
      },
      {
        id: "grammar-28-e2",
        type: "multiple-choice",
        prompt: "You want to invite a coworker for coffee. Which is the most natural?",
        options: [
          "같이 커피 마셨어요?",
          "같이 커피 마실래요?",
          "같이 커피 마시고 있어요?",
          "같이 커피 마시기 전에?",
        ],
        answerIndex: 1,
        explanation: "-(으)ㄹ래요? asks whether the other person wants to do it.",
      },
      {
        id: "grammar-28-e3",
        type: "multiple-choice",
        prompt: "Which is spaced correctly?",
        options: ["이야기 했어요.", "이야기했어요.", "이야기를했어요.", "이야기 를 했어요."],
        answerIndex: 1,
        explanation: "이야기하다 is one word; with the particle it is 이야기를 했어요.",
      },
      {
        id: "grammar-28-e4",
        type: "type-answer",
        prompt:
          "Complete: 오늘은 제 취미___ 대해 말하겠습니다. (Today I will talk about my hobby.)",
        answer: "에",
        explanation: "N에 대해 = about N.",
      },
    ],
  },
]
