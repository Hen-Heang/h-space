# Foundations Curriculum Audit

Last reviewed: 2026-12-11

## Outcome

Hengo Foundations now has an active authored curriculum of 39 lessons:

- 3 Survival lessons
- 8 Alphabet lessons
- 28 Grammar lessons

The original 29-lesson seed remains unchanged so existing lesson IDs and saved learner progress stay stable. A six-lesson Core Korean extension and a four-lesson next-step grammar batch are composed additively by `lib/foundations-curriculum.ts`.

The earlier curriculum expansion completed the essential reading sequence before moving deeper into grammar. It added:

1. More vowels and y sounds
2. Aspirated and tense consonants
3. Compound vowels
4. Final consonants (받침) and the seven representative final sounds
5. Liaison and common connected-speech changes
6. Locations, existence, destinations, and the distinction between 에 and 에서

The 2026-09-03 Core Korean batch fills practical beginner gaps that matter for daily life and a Korean workplace:

1. Korean word classes and dictionary-form awareness
2. Question words and demonstratives
3. Native/Sino-Korean numbers and high-frequency counters
4. Dates, clock time, weekdays, ranges, and deadlines
5. Honorifics, humble verbs, and polite/formal speech levels
6. Reusable workplace politeness patterns for requests, updates, uncertainty, and follow-up

Existing lesson IDs are preserved. The new lessons continue the grammar sequence as `grammar-19` through `grammar-24`, so `kori_foundation_progress` remains backward-compatible without a schema migration.

The 2026-12-11 next-step grammar batch (`grammar-25` to `grammar-28`) adds common beginner patterns that no earlier lesson taught as a card. Each was checked against the existing lessons first; -게 되다 (`-게 됐어요`) and permission (`-아/어도 돼요`) already existed and were left out:

1. Before, after and while: -기 전에, -(으)ㄴ 후에, -(으)면서
2. Noun modifiers: -는, -(으)ㄴ, -(으)ㄹ, and adjective -(으)ㄴ
3. Trying, comparing and deciding: -아/어 보다, N보다 (더), 제일/가장, -기로 하다
4. Progressive -고 있어요, -(으)ㄹ래요? invitations, N에 대해, and writing noun + 하다 verbs

## Content Model

Foundations uses a hybrid authored-content model:

- `lib/foundations-data.ts` — original stable 29-lesson seed
- `lib/foundations-core-korean.ts` — additive Core Korean lessons
- `lib/foundations-grammar-next.ts` — additive next-step grammar lessons (25–28)
- `lib/foundations-curriculum.ts` — active combined curriculum used by the UI
- Supabase `kori_foundation_progress` — per-user completion/progress only

This keeps canonical teaching content versioned and reviewable in Git while learner progress stays server-backed and synchronized across devices.

## Practice Features (2026-12-11)

- **Mixed review** (`lib/learning/mixed-review.ts`): each lesson's practice ends with two questions from earlier lessons in the same track, picked per lesson and day. They are labelled "Mixed review · From Lesson N" and are not scored — `gradeLocally` grades only the lesson's own exercises by index.
- **Speech-level tags** (`lib/learning/speech-level.ts`): an example whose every sentence ends in 요 is tagged "Polite"; one ending in -ㅂ/습니다, -ㅂ/습니까 or -십시오 is tagged "Formal". Casual speech, fragments and mixed examples get no tag rather than a guess. No content field is needed; the tag is read from the example.
- **Forgiving streak** (`lib/learning/streak.ts`, used by `lib/api/progress.ts`): one missed day between two study days doesn't end the learning streak, at most once in any seven days. Rest days aren't counted as study days. The dashboard, the streak achievements and Today's streak line share this rule.

## Source Basis

The lesson text, examples, and exercises in this repository are original. These official resources were used to choose scope, sequence topics, and fact-check Korean forms:

- [King Sejong Institute online curriculum](https://www.iksi.or.kr/lms/main/curriculum.do) — beginner Levels 1–2 and practical communication goals.
- [King Sejong Institute Foundation learning materials](https://www.ksif.or.kr/com/cmm/EgovContentView.do?menuNo=20102200) — official introductory Hangul, pronunciation, beginner, practical, and business Korean materials.
- [Practical Korean 1](https://nuri.iksi.or.kr/front/cms/contents/layout2/learningsejong2022/detail.do?csCmsContentsType=CMS_CONTENTS_TYPE%3A%3ACMS_EBOOK&csCmsMastrSeq=15358&menuSn=664) — early beginner sequence for places, actions, numbers, existence, shopping, food, dates, time, experience, and daily situations.
- [Sejong Korean 1B](https://nuri.iksi.or.kr/front/cms/contents/layout2/learningsejong/detail.do?csCmsMastrSeq=15205&menuSn=649) — beginner progression into location, direction, travel, health, ability, and giving.
- [National Institute of Korean Language: Hangeul composition](https://www.korean.go.kr/eng_hangeul/principle/001.html) — 19 initial consonants, 21 medial vowels, and initial/medial/final syllable structure.
- [National Institute of Korean Language: consonant principles](https://www.korean.go.kr/eng_hangeul/principle/002.html) — plain, aspirated, and tense consonant groups.
- [Standard Korean pronunciation rules](https://korean.go.kr/kornorms/m/m_regltn.do?regltn_code=0002) — representative final sounds and sound-change rules.

## Next Content Priorities

The next content batch should prioritize practice depth rather than adding another large grammar catalog:

1. Short listening drills for the new numbers/time/honorific lessons
2. Directions and transportation situations
3. Weather, clothing, health, and pharmacy situations
4. Workplace listening/speaking tasks that reuse the new politeness patterns
5. Phrasebook expansion for developer communication and office small talk
6. A curated Core Korean vocabulary view that reuses existing vocabulary before inserting duplicates

Audio or recorded model pronunciation should be preferred for sound contrast and connected speech; text-only romanization is not sufficient for reliable pronunciation training.

## Validation

- `lib/foundations-data.test.ts` protects the original curriculum structure and Hangul coverage.
- `lib/foundations-core-korean.test.ts` protects the additive Core Korean sequence, unique IDs, practical topic coverage, and exercise validity.
- `lib/foundations-grammar-next.test.ts` protects the next-step batch: its place after grammar 24, no card that repeats an earlier lesson's pattern, and typed answers that exact-match grading can accept.
- The active curriculum version includes the base, Core Korean and next-step versions so React Query does not reuse stale lesson caches after a content update.
