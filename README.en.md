# Aizome Nikka · 蓝染日课

**A gamified Japanese review app for all 24 lessons of *Standard Japanese (Chūkyū / Shokyu), Vol. 1*. Pure static, zero dependencies, works offline, and keeps every byte of your data in your own browser.**

[简体中文](README.md) | [日本語](README.ja.md) | English

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000)
![Zero dependencies](https://img.shields.io/badge/dependencies-0-2f7d6d)
![Offline ready](https://img.shields.io/badge/offline-ready-3f5fa8)
![24 lessons](https://img.shields.io/badge/lessons-24-5a3f9e)
![240 words](https://img.shields.io/badge/words-240-5a3f9e)

![Aizome Nikka hero and overview](assets/demo/hero.gif)

## What is this?

Aizome Nikka turns reviewing *Standard Japanese, Vol. 1* into a game-like single-page experience. Finish a lesson, answer a question correctly, or remember a flashcard, and you get XP plus immediate feedback: a glowing sweep across the selected sidebar item, shockwaves and confetti when you answer, a full-screen stamp when you level up, and an unbroken streak record for your "dye vat".

It is **not** a digital copy of the textbook. It is an independently written study companion:

- **24 lessons** (Lessons 1–24, grouped into 6 units)
- **240 words** (10 per lesson, with kana, part of speech, and Chinese meaning)
- **72 grammar points** (3 per lesson, with connection rules, key notes, and examples)
- **145 example sentences** (Japanese + Chinese)
- **Kana charts**: seion / dakuon & handakuon / yōon — 28 rows in total
- **9 appendix quick-reference tables** (including an 18-row *Polite · Plain Comparison* table)
- **All progress lives in browser `localStorage` (key `jph_review_v1`) — no network calls, no uploads, no accounts, no tracking.**

> Content note: grammar explanations, example sentences, and word lists are original study materials written against an introductory Japanese syllabus and contain no textbook text. Textbook dialogues and official word lists are copyrighted; please use a licensed copy. If you want to compare with the original text, paste it into the lesson's "Original Text Notes" field — it stays in your browser only.

## Contents

- [Screenshots](#screenshots)
- [Animation demos](#animation-demos)
- [Complete feature list](#complete-feature-list)
- [Visual and motion system](#visual-and-motion-system)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Quick start](#quick-start)
- [Automated verification](#automated-verification)
- [Data and privacy](#data-and-privacy)
- [Changelog](#changelog)

## Screenshots

### Desktop (Luminous Indigo / Night Dye)

| Overview · Day | Overview · Night |
| --- | --- |
| ![Overview day](assets/screens/home-day.png) | ![Overview night](assets/screens/home-night.png) |
| **Kana chart** | **Lesson list** |
| ![Kana chart](assets/screens/kana.png) | ![Lesson list](assets/screens/lessons.png) |
| **Lesson detail (Lesson 7)** | **Word review** |
| ![Lesson detail](assets/screens/lesson7.png) | ![Word review](assets/screens/words.png) |
| **Grammar reference** | **Quiz hub** |
| ![Grammar reference](assets/screens/grammar.png) | ![Quiz hub](assets/screens/quiz.png) |
| **Answer feedback** | **Appendix · Polite–Plain table** |
| ![Answer feedback](assets/screens/quiz-answered.png) | ![Polite–Plain table](assets/screens/extras-polite.png) |
| **Import, export & preferences** | **Flashcard back** |
| ![Import and export](assets/screens/data.png) | ![Flashcard back](assets/screens/review.png) |

### Mobile

Below 768px the layout switches to a bottom tab bar plus a "More" drawer; below 1024px the sidebar collapses into an icon rail.

| Mobile overview | Mobile review | Mobile "More" drawer |
| --- | --- | --- |
| ![Mobile overview](assets/screens/mobile-home.png) | ![Mobile review](assets/screens/mobile-review.png) | ![Mobile more](assets/screens/mobile-more.png) |

## Animation demos

Every GIF is recorded from real browser interaction (Playwright driving Edge with real clicks and page transitions).

### 1. Entrance and overview (`hero.gif`)

See the [large image at the top](#what-is-this). It shows the full page-open sequence: elements enter in staggered layers, sidebar menu items slide in one by one, the active item gets a light sweep, then the "Continue learning" card, level card, and 24-lesson dye calendar appear.

### 2. Kana tap-to-read (`kana.gif`)

![Kana demo](assets/demo/kana.gif)

- Three tabs: seion, dakuon & handakuon, yōon
- Tap any kana to hear it, with a click ripple and highlight as feedback
- Mark kana as "dyed"; progress updates in real time

### 3. Quiz answer impact (`quiz.gif`)

![Quiz demo](assets/demo/quiz.gif)

- Answers are judged instantly; the correct option lights up, and wrong answers reveal the correct answer with context
- On a correct answer: **double shockwave + confetti particles + card bounce + floating "+10 XP 答对一题" at the top**
- Consecutive correct answers build a combo bonus, and your best combo is saved

### 4. Flashcard review and streaks (`review.gif`)

![Flashcard review demo](assets/demo/review.gif)

- 3D flip to reveal the meaning; `记住了` (remembered) / `还没记住` (not yet) drive SRS scheduling
- Choosing "remembered": **gold shockwave + bounce + XP float**, and at a 7-day streak a milestone toast appears ("连续 7 天，染缸稳了")
- The next card's Japanese is read aloud automatically (can be turned off in preferences)

### 5. Appendix and Polite · Plain comparison (`extras.gif`)

![Appendix demo](assets/demo/extras.gif)

- Switch between 9 reference tables with one click; the active chip glows
- The *Polite · Plain Comparison* table is grouped into verbs / i-adjectives / na-adjectives / nouns / extended uses
- Polite → plain pairs are shown side by side; when two plain forms exist, they are stacked with an "或" (or) badge, plus tense labels and key notes

### 6. Night Dye theme toggle (`theme.gif`)

![Theme demo](assets/demo/theme.gif)

- One-click toggle between "Luminous Indigo" and the "Night Dye" dark theme in the top bar
- The choice is stored in localStorage and applied before first paint, so there is no white flash
- Night Dye has dedicated palette values for cards, tables, shockwaves, and glows

### 7. Mobile experience (`mobile.gif`)

![Mobile demo](assets/demo/mobile.gif)

- Bottom tab bar (Overview / Lessons / Words / Quiz / More)
- The "More" drawer holds Kana, Grammar, Appendix, and Import/Export
- Flashcards, lesson list, and word lists are adapted for narrow screens with touch feedback

## Complete feature list

### 1. Overview (Home)

- **Time-aware greeting**: greeting such as "こんにちは" based on local time, plus a day-N study prompt
- **Today's tasks**: daily card and quiz goals; completing everything triggers "日课全清 +50 XP" and a dedicated toast
- **Continue learning**: automatically targets the next lesson and returns to your last position in one click
- **Dye calendar (24 lessons)**: a 6-unit × 4-lesson grid marking learned / next / not started at a glance; click any lesson to jump straight in
- **Level & XP card**: current level, dyer title (10 titles from 初识蓝染 to 蓝染传说, up to level 30), XP progress bar, current combo, and best combo
- **Study stats**: lessons dyed, words mastered, mistake count, and more
- **XP rules shown in-app**: +10 XP per remembered card, +40 XP per lesson read, +10 XP per correct answer (extra combo bonus), +50 XP for clearing all daily tasks

### 2. Kana

- **Three charts**: seion, dakuon & handakuon, and yōon — 28 complete rows
- **Tap-to-read**: click any kana to hear it via browser speech synthesis (requires a system Japanese voice)
- **Dyed marks**: mark kana as "dyed"; the header progress counts them in real time and saves to your profile
- Romaji reference, category tabs, and responsive tables that become card layouts on narrow screens

### 3. Lessons · 24

- **Unit-based lesson list**: 24 lessons in 6 units (1–4 / 5–8 / 9–12 / 13–16 / 17–20 / 21–24), each with a theme and progress
- **Lesson detail contains**:
  - Lesson theme and summary
  - **Grammar points** (3 per lesson): sentence pattern, connection notes, key points, and examples (Japanese + Chinese)
  - **Example playback**: click to hear each sentence for shadowing
  - **Word list** (10 words per lesson): Japanese, kana, part of speech, Chinese meaning
  - **Mark as learned**: dye the lesson and earn XP; the calendar and progress update together
  - **Original text notes**: paste textbook text or your own summary per lesson; stored locally only
  - **Lesson quiz**: questions drawn straight from that lesson's word list
  - **Read all lesson examples**: one click plays every example in order using your rate and repeat preferences
  - **Shadowing recorder**: pick an example or word → listen to the model → record → replay and compare; audio never leaves the page
- **Deep links**: jump to a lesson via URL hash (e.g. `#/lesson/7`)

### 4. Word review (SRS dyed-stage flashcards)

- **Spaced repetition**: review intervals of 0 / 1 / 2 / 4 / 7 / 15 / 30 / 60 days; remembered cards move up, forgotten cards move down
- **3D flip**: Japanese on the front, kana + Chinese meaning on the back; click to flip
- **Auto pronunciation**: the Japanese reads aloud when a new card appears (toggle in the card header or preferences)
- **Rating buttons**: `还没记住` / `记住了`, each firing its own visual, sound, and XP feedback
- **Filter views**: All / Due / New / Mastered to jump into the right queue quickly
- **Search**: find words by Japanese, kana, or Chinese meaning
- **Custom vocabulary**: bulk-add your own words in Import/Export; they join the review queue and search
- **Review summary screen**: counts of remembered / fuzzy / forgotten plus XP earned; continue to the next round
- **Progress visualization**: mastered, due, and reviewed-today counts

### 5. Grammar reference

- **Full-text search across 72 grammar points**: filter instantly by pattern, explanation, example, or lesson number
- **Filter by lesson**: view only the three grammar points of a given lesson
- **Accordion expand/collapse**: show connection rules, key notes, and all examples
- **Read / heard marks**: mark grammar points as "read" and examples as "heard", saved to your data
- **Playback**: click an example or pattern to hear it
- **Empty-state feedback**: clear message when search returns nothing

### 6. Quiz

- **7 question types + special modes**:
  1. **Kana recognition**: see a kana, choose its romaji
  2. **Sound → kana**: hear a sound, choose the right kana from four options
  3. **Word JP → ZH**: see a Japanese word, choose the Chinese meaning (easy / medium / hard tiers)
  4. **Word ZH → JP**: see Chinese, choose the Japanese word (easy / medium / hard tiers)
  5. **Sentence comprehension**: see a sentence, choose the correct Chinese translation
  6. **Dictation**: hear a word and type it in Japanese (kana or kanji accepted, Enter to submit; wrong answers go to the mistake notebook and weak-word pool)
  7. **Chinese → Japanese spelling**: see the Chinese meaning and type the Japanese word (kana or kanji accepted)
  - **Lesson word test**: drawn only from a specific lesson's word list; start from the Quiz page, the lesson page, or roadmap nodes
  - **Weak-point drill**: wrong/right counts per word and lesson are tracked; the highest-error words come first in a dedicated up-to-10-question set
  - **Mistake retry**: pull questions from the mistake notebook, including input questions
  - **N5 past-paper mock exam**: two complete papers — Dec 2021 real exam (43 questions / 60 minutes / current format) and the official *Official Practice Workbook 2018* N5 paper (67 questions / 75 minutes); real JLPT question types with reading passages, information-retrieval tables, sectioned answer sheet, submit confirmation, auto-submit, per-section scores, wrong-answer explanations, and per-paper / overall personal best
- **Three word difficulty tiers**: all 240 words are auto-classified into easy 80 / medium 83 / hard 77 by kana length, kanji presence and lesson progression; dictation, spelling, and weak-point drills also follow the selected tier
- **10 questions per set** (or fewer if the pool is smaller)
- **Instant grading and context**: correct/wrong state, the right answer, and the source lesson appear immediately
- **Combo system**: consecutive correct answers build a combo, trigger bonus feedback and sound, and update your best combo
- **Mistake notebook**: wrong answers are collected automatically (question, options/input mode, accepted answers, answer, type, lesson) and removed once answered correctly on retry; capped at 100 items
- **Results screen**: accuracy, XP earned, combo, mistakes; **a perfect score triggers full-screen confetti and a stamp**
- **Mistake management**: see the count and clear the notebook from Import/Export

### 7. Appendix tables (9 references)

- **Particles** (14 rows)
- **Verb conjugation rules** (9 rows)
- **Adjective conjugation** (7 rows)
- **Polite · Plain comparison** (18 rows, grouped cards):
  - Groups: verbs (4), i-adjectives (4), na-adjectives (4), nouns (4), extended uses (2)
  - Each row has a tense label on the left, polite → plain pair in the middle (two plain variants are stacked with an "或" badge), and key notes on the right
  - Responsive re-layout at 1180px and 767px breakpoints, with a dedicated Night Dye palette
- **Question words** (12 rows)
- **Common greetings** (16 rows)
- **Counters and quantity words** (12 rows)
- **Time expressions** (6 rows)
- **Demonstratives** (4 rows)
- **Category chips**: switch all 9 categories from the top, with a glow and slide feel on selection

### 8. Import · Export · Backup

- **Progress summary**: lessons dyed, words mastered, streak days, notes, generation date, total words (including custom), mistakes
- **One-click JSON export**: includes progress, SRS records, custom vocabulary, per-lesson notes, mistake notebook, and preferences; filename `jp-review-backup-YYYY-MM-DD.json`
- **Restore from backup**: choose a JSON file to restore and see the before/after diff for lessons dyed and words mastered; legacy v1 saves are normalized automatically without losing fields
- **Bulk vocabulary import**: one word per line, space- or tab-separated "Japanese kana Chinese"; two-field lines are auto-detected; new words enter review and search immediately
- **Preferences**:
  - **Night Dye theme**: dark and easy on the eyes; also toggled from the moon button in the top bar
  - **Flashcard auto pronunciation**: read new cards automatically
  - **Game sound effects**: synthesized cues for correct answers, level-ups, stamps, and more (generated live with WebAudio, no audio files)
  - **Reduce motion**: in-app switch, off by default to keep the full motion show
  - **Read-aloud speed**: 0.7× / 0.92× / 1.1× / 1.3×
  - **Read-aloud repeats**: 1 / 2 / 3 times per click
- **Install as desktop app (PWA)**: `manifest.webmanifest` + `sw.js` precache the app shell and all lesson data; opened through `start.bat` over HTTP it can be installed standalone and used offline, while file:// shows a hint to use `start.bat`
- **Danger zone**: clear mistakes / clear custom words / clear all study data (export a backup first; clearing custom words does not touch lesson progress)
- **Content source note**: the independent-authoring notice is shown in the page

### 9. Gamification

- **XP and levels**: earn XP to level up; requirement grows with level (`100 + (level - 1) × 50`), up to level 30
- **Title system**: 10 dyer titles unlock as you level up
- **Combo**: consecutive correct quiz answers build combo, add score bonuses, and record your all-time best
- **Study streak**: consecutive calendar days of study, with dedicated milestone messages at 3 / 7 / 14 / 30 / 60 / 100 days (e.g. "连续 7 天，染缸稳了")
- **Daily tasks**: hit today's card and quiz goals to claim a +50 XP "all daily tasks cleared" bonus (once per day)
- **Level-up show**: full-screen light beams, stamp, and title reveal
- **Perfect-score show**: full-screen confetti rain and stamp on a perfect quiz
- **Synthesized sound effects**: correct, wrong, level-up, stamp, click — all generated live via WebAudio and can be turned off in one click
- **14 achievement badges**: first lesson dyed, first unit fully dyed, all 24 lessons, 3-day and 7-day streaks, first quiz, perfect score, dictation 10 hits, 50 words mastered, all 72 grammar points read, mock exam pass/excellent, first recording, level 5 — auto-checked on answers, exam submission, recordings, and rewards page visits
- **5 theme skins**: Day and Night are available by default; Sakura (4 lessons), Washi (30 words mastered), and Night Sakura (12 lessons) unlock with progress and persist when selected

### 11. Learning roadmap

- **6 units × 4 lesson nodes**: total progress bar, lessons lit, words mastered, and level
- Each unit shows its progress bar and four lesson nodes: dyed nodes are checked, the recommended lesson pulses, and the next lesson is highlighted
- Every node links straight to the lesson or starts that lesson's word test

### 12. N5 past-paper mock exam

- **Two complete papers** (`data/n5_real.js`, both exclude listening):
  - **Dec 2021 real exam**: current format, 43 questions / 60 minutes — 文字・語彙 21 (readings 7 / orthography 5 / context 6 / paraphrases 3) + 文法・読解 22 (grammar forms 9 / star ordering 4 / passage grammar 4 / short reading 2 / medium reading 2 / information retrieval 1)
  - **Official Practice Workbook 2018 (Vol. 2)**: older format, 67 questions / 75 minutes — 文字・語彙 35 + 文法・読解 32 (grammar forms 16 / star ordering 5 / passage grammar 5 / short reading 3 / medium reading 2 / information retrieval 1)
- **Authentic paper layout**: underlined targets preserved, reading passages / emails / memos rendered in full, and shop price tables or transit route tables for information-retrieval tasks; grammar and reading items include Chinese explanations
- **Exam mode**: selections reveal no right/wrong feedback; the answer sheet is grouped by section (文字・語彙 / 文法・読解) and supports free jumping, previous/next, arrow keys, and 1–4 option hotkeys
- **Submission**: manual submission asks for confirmation with the unanswered count; the timer auto-submits at the paper's real duration (60 / 75 minutes)
- **Result page**: score ring, 60-point pass line, separate 文字・語彙 / 文法 / 読解 bars, full question overview (click a wrong number to jump to its explanation), wrong-answer explanations with collapsible source passage, personal best and last 10 records; each paper tracks its own attempts and best score

### 13. Enhanced read-aloud and shadowing recorder

- **Rate and repeats**: one setting controls examples, flashcards, and example playlists; `speakList` reads items in order with gaps
- **Read all lesson examples**: one click on the lesson page reads every example in order
- **Shadowing recorder**: choose a lesson example or word → listen to the model → record/stop (auto-stops at 30s) → replay your recording or use the inline player; recordings stay in page memory only and are cleaned up with the microphone stream when leaving or switching lessons; unsupported or file:// environments show a clear fallback message

### 14. Navigation, responsive design, accessibility

- **Desktop sidebar**: 10 main destinations (Overview / Kana / Lessons · 24 / Roadmap / Word review / Grammar / Quiz / Achievements / Appendix / Import & Export) with icons, selected state, and progress hints
- **Mobile**: 5-tab bottom bar (Overview / Lessons / Words / Quiz / More) plus a "More" drawer holding the remaining pages (including Roadmap and Achievements & Themes)
- **Responsive breakpoints**: below 1180px the sidebar becomes an icon rail; below 767px the layout switches to mobile and tables become cards; all new pages adapt to mobile
- **Hash routing and deep links**: `#/home`, `#/kana`, `#/lessons`, `#/lesson/7`, `#/roadmap`, `#/words`, `#/grammar`, `#/quiz`, `#/rewards`, `#/mock/session`, `#/mock/result`, `#/extras`, `#/data`, with back/forward support
- **PWA**: installable to desktop and usable offline; the Service Worker uses cache-first with background revalidation
- **Accessibility**: skip-to-main link, `aria-label`, `aria-current`, `role="switch"`, `aria-live` region, keyboard-operable buttons, and visible focus styles
- **Reduced motion**: an in-app switch on the Settings page (off by default to keep the full motion experience); when enabled it disables entrance animations, shockwaves, 3D tilt, and cursor glow. It is not auto-triggered by OS animation settings

## Visual and motion system

### v4.0 "Luminous Indigo"

- **Design language**: indigo dyeing as a metaphor — the more you learn, the deeper the color, the steadier the vat. The light theme pairs paper ivory with indigo gradients and soft light; the "Night Dye" dark theme uses deep indigo surfaces with luminous borders
- **Token system**: cards, overlays, glows, strokes, and shadows each have their own tokens; every page and component shares the same CSS variables
- **Typography**: optimized Chinese body text mixed with Japanese kana/kanji; monospace for numbers and code
- **Desktop details**: cards carry a cursor-following radial highlight (`--mx` / `--my`), key cards tilt in 3D (`.tilt`, only for fine pointers and non-reduced motion), and clicks emit a ripple
- **Night Dye theme**: reads localStorage and sets `data-theme="night"` before first paint to avoid a white flash; dialogs, shockwaves, and glows get dedicated night colors

### Motion inventory

| Moment | Motion |
| --- | --- |
| First page load | `boot-in` staggered site-wide entrance, sidebar items slide in sequence, overview cards rise one by one |
| Sidebar selection change | `.nv-trail` trailing highlight + `.nv.on` light sweep + icon bounce + sliding indicator bar; direction-aware `.nv-ind.moving` glow |
| Page transitions | View Transitions API regional transition; falls back to content slide-in (`.34s` / `22ms` stagger); same-page redraws use `.pg.same` and skip the blur entrance |
| Correct quiz answer / remembered card | `fxImpact` double shockwave + confetti particles + `punchEl` card bounce + full-screen flash + XP float |
| Wrong answer | Card shake + error-color flash + correct option highlight |
| Card flip | 3D `rotateY` flip |
| Level-up / perfect score | Full-screen beams, stamp, and `fxRain` confetti |
| Navigation and drawer | Mobile drawer slide-in, scrim fade-in, bottom tab indicator slide |
| Click feedback | Global click ripple `rip` and pressed button states |

Every animation has an in-app "Reduce motion" switch as its fallback (off by default, so turning off Windows system animations does not silently disable all site motion).

## Tech stack

- **Vanilla HTML5 + CSS3 + JavaScript (ES5 style, no framework, no build step, no dependencies)**
- **Speech synthesis**: Web Speech API (`speechSynthesis`) for kana, words, and example sentences
- **Sound effects**: Web Audio API real-time oscillator synthesis, no audio files
- **Motion**: CSS Animations / Transitions, Canvas particles (the `fx` overlay), View Transitions API with fallback
- **Persistence**: `localStorage` (key `jph_review_v1`) with JSON backup import/export
- **Testing**: `playwright-core` driving local Edge / Chromium (`tests/` directory)

## Project structure

```text
jp-review-v2/
├─ index.html              # SPA shell, theme preload, PWA manifest/icon links
├─ style.css               # Full stylesheet: 5 themes / responsive / motion
├─ app.js                  # Routing, rendering, SRS, quiz, mock exam, roadmap, achievements, recorder, motion
├─ manifest.webmanifest    # PWA app manifest
├─ sw.js                   # Service Worker offline cache
├─ data/
│  ├─ kana.js              # Kana: seion / dakuon & handakuon / yōon
│  ├─ extras.js            # 9 appendix tables (incl. grouped Polite–Plain data)
│  ├─ lessons1.js          # Lessons 1–6
│  ├─ lessons2.js          # Lessons 7–12
│  ├─ lessons3.js          # Lessons 13–18
│  ├─ lessons4.js          # Lessons 19–24
│  └─ n5_real.js           # N5 past-paper bank: Dec 2021 paper (43 Q) + official 2018 workbook N5 paper (67 Q)
├─ assets/
│  ├─ icon-192.png         # PWA icon
│  ├─ icon-512.png         # PWA icon (also maskable)
│  ├─ demo/                # 7 feature demo GIFs
│  └─ screens/             # 15 UI screenshots (desktop / mobile / night)
├─ docs/                   # Visual direction, UX spec, v2.1–v4.1 changelogs
├─ tests/                  # Playwright regression and recording scripts
├─ tests/                  # Playwright regression and recording scripts
├─ local-data/             # Local runtime data (created by start.bat, not committed)
│  └─ state.json           # All progress: level / XP / achievements / review / notes / prefs
├─ start.bat               # Windows one-click local static server (no Python needed)
├─ server.ps1              # Built-in PowerShell static server (loopback only, with a progress-file API)
├─ .gitignore
├─ README.md               # Simplified Chinese
├─ README.ja.md            # Japanese
└─ README.en.md            # English
```

## Quick start

**Option 1 (simplest)**: double-click `index.html` and open it in Chrome / Edge / Firefox / Safari. Learning, quizzes, import/export and more all work offline (due to browser limits, Service Worker offline install and microphone recording need Option 2).

**Option 2**: double-click `start.bat` (Windows). It launches a static server with the built-in Windows PowerShell (**no Python and no admin rights required**) at `http://localhost:8765/` and opens your browser:

```bat
@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8765
```

Keep that console window open while using the site; closing it stops the server. If port 8765 is already serving this site, double-clicking again just opens the page.

**Where local data lives**: when opened through `start.bat`, all progress (level, XP, achievements, review history, notes, preferences) is saved automatically to `local-data\state.json` inside the project folder after every change — you can open it in Notepad to inspect it. Existing browser progress is migrated into that file the first time. When opened by double-clicking `index.html` or hosted statically, data still lives in the browser `localStorage`.

**Option 3**: any static server, for example (with Python or Node.js installed):

```powershell
python -m http.server 8765
# or: npx serve -l 8765
# open http://localhost:8765/
```

> Read-aloud needs a Japanese voice installed in your OS; without one it is skipped silently and nothing else is affected. Browsers require a user gesture before audio can start, which the page already handles.

## Automated verification

`tests/` ships 7 Playwright regression scripts covering flows, navigation, motion, gamification, page structure, word difficulty / per-lesson tests, and dictation / weak-point / N5 past-paper mock / roadmap / achievements & themes / PWA offline / read-aloud / shadowing features — **255 assertions in total**, all currently passing:

| Script | Assertions | Coverage |
| --- | --- | --- |
| `tests/flow.js` | 48 | End-to-end flow: home / kana / lessons / word SRS / grammar / quiz / appendix / import & export |
| `tests/nav.js` | 19 | Sidebar / mobile tab bar / drawer / deep links / back-forward |
| `tests/motion.js` | 39 | Entrance, nav motion, shockwaves, bounce, reduced-motion switch and default motion unaffected by OS settings |
| `tests/game.js` | 46 | XP, levels, combo, milestones, sound effects and preferences |
| `tests/page.js` | 35 | Page structure, breakpoints, View Transition fallback path |
| `tests/quiz-levels.js` | 15 | Easy/medium/hard tier pools and question checks, all 24 lesson word tests and lesson-page entry |
| `tests/features.js` | 53 | Dictation/spelling input, weak-point drills, N5 past-paper mock exam (two papers, source passages, sectioned answer sheet, explanations), roadmap, achievements and 5 themes, read-aloud rate/repeats, shadowing recorder, PWA install and offline reload, mobile layout |

See [`tests/README.md`](tests/README.md) for setup and the demo recording script.

```powershell
$env:NODE_PATH = "$env:TEMP\jpqa\node_modules"
node tests\flow.js
node tests\nav.js
node tests\motion.js
node tests\game.js
node tests\page.js
node tests\quiz-levels.js
node tests\features.js
```

## Data and privacy

- When run locally through `start.bat`, all data is written automatically to `local-data\state.json` in the project folder (level, XP, achievements and every learning record). The server listens on loopback only, exposes nothing to the network and uploads nothing; the folder is listed in `.gitignore`
- When opened as `index.html` or hosted statically, data is written only to the current browser's `localStorage` (key `jph_review_v1`): **no network requests, no accounts**
- Export a JSON backup from Import & Export before changing devices or clearing browser data
- Older saves are normalized automatically; exported files can migrate your progress or share your notes
- The in-app content source note is shown on the page; lesson content is independently written and contains no textbook text

## Changelog

- [Visual direction](docs/01-visual-direction.md) · [UX spec](docs/02-ux-spec.md)
- v2.1–v2.5: [03](docs/03-changelog-v2.1.md) · [04](docs/04-changelog-v2.2.md) · [05](docs/05-changelog-v2.3.md) · [06](docs/06-changelog-v2.4.md) · [07](docs/07-changelog-v2.5.md)
- v3.0: [08](docs/08-changelog-v3.0.md)
- v4.0 "Luminous Indigo" full UI rewrite: [09](docs/09-changelog-v4.0.md)
- v4.1 motion enhancements: [10](docs/10-changelog-v4.1.md)
- v4.2 feature expansion: dictation / Chinese→Japanese spelling, weak-point drills, N5 mock exam, learning roadmap, 14 achievements and 5 theme skins, PWA offline install, read-aloud rate/repeats and playlists, shadowing recorder
- v4.3 N5 mock exam upgraded to past-paper simulation: two complete papers — Dec 2021 real exam (43 Q / 60 min) and official *Official Practice Workbook 2018* (67 Q / 75 min) with source passages, information-retrieval tables, three-section scores, and per-question explanations; local launcher switched to a zero-dependency PowerShell server (no Python required)
- v4.4 Local data on disk: while `start.bat` is running, progress is saved automatically to `local-data\state.json` (level / XP / achievements / review / notes / preferences); existing browser progress is migrated on first launch and the import/export page shows the storage location; static hosting still falls back to browser storage

---

If Aizome Nikka helps your Japanese review, consider giving it a Star or sharing it with a friend studying *Standard Japanese*.