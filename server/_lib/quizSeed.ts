/**
 * Seed quiz content for QuizQuest Kids.
 *
 * Pure data — no imports, no logic. Consumed by the admin seed script to
 * populate the `themes` and `questions` tables on a fresh database.
 *
 * Content rules (keep in sync when editing):
 *  - 6 themes, keys fixed: maths, geography, aptitude, problemsolving, puzzles, sports.
 *  - 8 questions per theme, ordered easy → harder.
 *  - Single unambiguous correct answer per question (ages 7–12).
 *  - `choices`: 3 or 4 options, each ≤ 80 chars, no empty/whitespace-padded strings.
 *  - `answerIndex` is a 0-based index into `choices` and must point at the correct option.
 */

/** A quiz theme as stored in the seed data. */
export interface SeedTheme {
  key: string
  name: string
  tagline: string
  icon: string // single emoji
  tone: string // one of: 'brand' | 'sky' | 'gold' | 'mint' | 'rose' | 'green'
  sort: number // 1..6
}

/** A single quiz question as stored in the seed data. */
export interface SeedQuestion {
  themeKey: string // must match a SeedTheme key exactly
  question: string
  choices: string[] // exactly 3 or 4 options, each <= 80 chars, no empty strings
  answerIndex: number // 0-based index into choices — MUST be correct
  points: number // 10
}

export const SEED_THEMES: SeedTheme[] = [
  {
    key: 'maths',
    name: 'Maths',
    tagline: 'Numbers, times tables & logic',
    icon: '\u{1F9EE}',
    tone: 'brand',
    sort: 1,
  },
  {
    key: 'geography',
    name: 'Geography',
    tagline: 'Countries, continents & oceans',
    icon: '\u{1F30D}',
    tone: 'sky',
    sort: 2,
  },
  {
    key: 'aptitude',
    name: 'Aptitude',
    tagline: 'Words, meanings & quick thinking',
    icon: '\u{1F9E0}',
    tone: 'gold',
    sort: 3,
  },
  {
    key: 'problemsolving',
    name: 'Problem Solving',
    tagline: 'Real-life puzzles to figure out',
    icon: '\u{1F50D}',
    tone: 'mint',
    sort: 4,
  },
  {
    key: 'puzzles',
    name: 'Puzzles',
    tagline: 'Riddles that bend your brain',
    icon: '\u{1F9E9}',
    tone: 'rose',
    sort: 5,
  },
  {
    key: 'sports',
    name: 'Sports',
    tagline: 'Soccer, basketball, cricket & the Olympics',
    icon: '\u26BD',
    tone: 'green',
    sort: 6,
  },
]

export const SEED_QUESTIONS: SeedQuestion[] = [
  // ---------------------------------------------------------------- maths
  { themeKey: 'maths', question: 'What is 7 + 5?', choices: ['11', '12', '13', '14'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What is 10 × 6?', choices: ['60', '16', '600', '54'], answerIndex: 0, points: 10 },
  { themeKey: 'maths', question: 'What is half of 50?', choices: ['15', '20', '25', '30'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'How many minutes are there in 2 hours?', choices: ['60', '120', '200'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What number comes next: 2, 4, 6, 8, ...?', choices: ['9', '10', '11', '12'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'Which of these is the odd one out: 2, 4, 7, 6?', choices: ['2', '4', '7', '6'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'Sam has 24 sweets and shares them equally among 4 friends. How many sweets does each friend get?', choices: ['4', '6', '8', '12'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'A rectangle is 7 cm long and 3 cm wide. What is its perimeter in cm?', choices: ['14', '20', '21'], answerIndex: 1, points: 10 },

  // ----------------------------------------------------------- geography
  { themeKey: 'geography', question: 'What is the capital of France?', choices: ['London', 'Paris', 'Berlin', 'Madrid'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest ocean on Earth?', choices: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answerIndex: 3, points: 10 },
  { themeKey: 'geography', question: 'Which continent is Egypt in?', choices: ['Asia', 'Africa', 'Europe', 'South America'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'How many continents are there?', choices: ['5', '7', '8'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest country in the world by area?', choices: ['Canada', 'China', 'Russia', 'United States'], answerIndex: 2, points: 10 },
  { themeKey: 'geography', question: 'Which country is shaped like a boot?', choices: ['Spain', 'Italy', 'Greece', 'Portugal'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest hot desert in the world?', choices: ['Gobi', 'Sahara', 'Arabian', 'Kalahari'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which line of latitude divides Earth into a northern and a southern hemisphere?', choices: ['Equator', 'Prime Meridian', 'Tropic of Cancer', 'International Date Line'], answerIndex: 0, points: 10 },

  // ------------------------------------------------------------- aptitude
  { themeKey: 'aptitude', question: 'Which word means the same as rapid?', choices: ['Slow', 'Fast', 'Loud', 'Tiny'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'What is the opposite of brave?', choices: ['Shy', 'Cowardly', 'Kind', 'Tired'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which is the odd one out: apple, mango, potato, banana?', choices: ['Apple', 'Mango', 'Potato', 'Banana'], answerIndex: 2, points: 10 },
  { themeKey: 'aptitude', question: 'Which word rhymes with light?', choices: ['Kite', 'Late', 'Lot'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'All roses are flowers, and all flowers need water. Do roses need water?', choices: ['Yes', 'No', 'Cannot tell', 'Only in summer'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'Which word is spelled correctly?', choices: ['Becuase', 'Because', 'Becouse', 'Becaus'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Complete the word: EL_PH_NT', choices: ['ELEPHANT', 'ELEFANT', 'ELEPHENT', 'ELAPHENT'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'Doctor is to hospital as teacher is to ...?', choices: ['School', 'Kitchen', 'Factory', 'Park'], answerIndex: 0, points: 10 },

  // ------------------------------------------------------ problem solving
  { themeKey: 'problemsolving', question: 'You buy 6 eggs and 2 of them break. How many eggs are left whole?', choices: ['2', '4', '6', '8'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'Which weighs more: 1 kg of feathers or 1 kg of steel?', choices: ['The feathers', 'The steel', 'They weigh the same'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'A farmer has 15 chickens and 8 cows. How many legs are there altogether?', choices: ['46', '54', '62', '70'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'If today is Wednesday, what day will it be in 10 days?', choices: ['Thursday', 'Friday', 'Saturday', 'Sunday'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Mary is 4 years older than Tom. Tom is 9 years old. How old will Mary be in 2 years?', choices: ['13', '14', '15', '16'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'A bus has 24 seats. 9 are taken. At the next stop 4 people get on and 2 get off. How many seats are free?', choices: ['11', '13', '15', '16'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'A book has 60 pages. You read 15 pages on Monday and 20 pages on Tuesday. How many pages are left?', choices: ['15', '20', '25', '35'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Three identical toys cost 30 in total. How much do 5 of these toys cost?', choices: ['30', '40', '50', '60'], answerIndex: 2, points: 10 },

  // -------------------------------------------------------------- puzzles
  { themeKey: 'puzzles', question: 'What has to be broken before you can use it?', choices: ['A mirror', 'An egg', 'A clock', 'A key'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What goes up but never comes down?', choices: ['A ball', 'Your age', 'A bird', 'Water'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has hands but cannot clap?', choices: ['A clock', 'A monkey', 'A robot', 'A baby'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'The more you take, the more you leave behind. What are they?', choices: ['Money', 'Footsteps', 'Pictures', 'Leaves'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What word becomes shorter when you add two letters to it?', choices: ['Tall', 'Short', 'Little'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has many keys but cannot open a single lock?', choices: ['A piano', 'A map', 'A clock', 'A cage'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'I speak without a mouth and hear without ears, and I come alive with wind. What am I?', choices: ['A drum', 'An echo', 'A shadow', 'A cloud'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'I am not alive, but I grow; I need no lungs, but I need air; I have no mouth, but water kills me. What am I?', choices: ['Fire', 'Grass', 'A stone', 'Wind'], answerIndex: 0, points: 10 },

  // --------------------------------------------------------------- sports
  { themeKey: 'sports', question: 'How many players does one soccer team have on the field at kick-off?', choices: ['9', '10', '11', '12'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'How many points is a free throw worth in basketball?', choices: ['1', '2', '3', '4'], answerIndex: 0, points: 10 },
  { themeKey: 'sports', question: 'Which sport is played with a bat, a ball and wickets?', choices: ['Tennis', 'Cricket', 'Hockey', 'Golf'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'How many rings are on the Olympic flag?', choices: ['4', '5', '6'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'Which sport is played at Wimbledon?', choices: ['Cricket', 'Tennis', 'Hockey', 'Basketball'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'In basketball, how many points is a shot from behind the three-point line worth?', choices: ['1', '2', '3', '5'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'How many players does a cricket team have on the field at one time?', choices: ['12', '10', '9', '11'], answerIndex: 3, points: 10 },
  { themeKey: 'sports', question: 'How many minutes are in a standard soccer match, excluding stoppage time?', choices: ['60', '80', '90', '100'], answerIndex: 2, points: 10 },
]
