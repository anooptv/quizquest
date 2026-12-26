/**
 * Seed quiz content for QuizQuest Kids.
 *
 * Pure data — no imports, no logic. Consumed by the admin seed script to
 * populate the `themes` and `questions` tables on a fresh database.
 *
 * Content rules (keep in sync when editing):
 *  - 8 themes: maths, geography, aptitude, problemsolving, puzzles, sports,
 *    basketball (multiple choice) + story (free-writing prompts, no choices).
 *  - 25 questions per theme, ordered easy → harder.
 *  - Single unambiguous correct answer per question (ages 7–12).
 *  - `choices`: 3 or 4 options, each ≤ 80 chars, no empty/whitespace-padded strings.
 *  - `answerIndex` is a 0-based index into `choices` and must point at the correct option.
 *  - story prompts have `choices: []` and `answerIndex: -1` — they power the
 *    kid-side Story Studio (free writing), never the multiple-choice engine.
 *
 * Backfill contract: `seedQuizContent()` in db.ts inserts every row with
 * INSERT OR IGNORE keyed on (theme key) / (theme_id, position), so databases
 * seeded before a content addition simply gain the new positions on boot.
 * NEVER reorder or reword existing questions — positions 1..8 are live in
 * dev and prod databases.
 */

/** A quiz theme as stored in the seed data. */
export interface SeedTheme {
  key: string
  name: string
  tagline: string
  icon: string // single emoji
  tone: string // one of: 'brand' | 'sky' | 'gold' | 'mint' | 'rose' | 'green'
  sort: number // 1..8
}

/** A single quiz question as stored in the seed data. */
export interface SeedQuestion {
  themeKey: string // must match a SeedTheme key exactly
  question: string
  choices: string[] // exactly 3 or 4 options, each <= 80 chars, no empty strings
  answerIndex: number // 0-based index into choices — MUST be correct
  points: number // 10 (story prompts use 50 — they're scored by the parent, not auto-marked)
}

/**
 * Theme keys that are free-writing activities rather than multiple-choice
 * games. Used to (a) hide them from the parent's template picker, (b) keep
 * the `theme_master` badge counting only playable themes.
 */
export const WRITING_THEME_KEYS: string[] = ['story']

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
  {
    key: 'basketball',
    name: 'Basketball',
    tagline: 'Hoops, slam dunks & court rules',
    icon: '\u{1F3C0}',
    tone: 'gold',
    sort: 7,
  },
  {
    key: 'story',
    name: 'Story Studio',
    tagline: 'Creative writing prompts for young authors',
    icon: '\u{1F4DD}',
    tone: 'rose',
    sort: 8,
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
  { themeKey: 'maths', question: 'What is 15 + 27?', choices: ['32', '42', '44', '52'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What is 9 × 7?', choices: ['54', '63', '72', '81'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What is 100 − 46?', choices: ['44', '54', '56', '64'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'Which of these is a multiple of 3?', choices: ['10', '14', '18', '20'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'What is half of 84?', choices: ['24', '32', '42', '48'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'How many sides does a hexagon have?', choices: ['5', '6', '7', '8'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What is 6 × 8 ÷ 2?', choices: ['12', '18', '24', '48'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'Round 47 to the nearest ten.', choices: ['40', '45', '50', '55'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'What is 25% of 80?', choices: ['15', '20', '25', '40'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'A book costs 35p and you pay with 50p. How much change do you get?', choices: ['10p', '12p', '15p', '20p'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'What is the next prime number after 7?', choices: ['8', '9', '11', '12'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'Which fraction is bigger: 1/2 or 1/3?', choices: ['1/3', '1/2', 'They are the same', 'Cannot tell'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What is 12 × 12?', choices: ['124', '144', '142', '164'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'If 12 × 4 = 48, then what is 12 × 40?', choices: ['48', '480', '4800', '408'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'How many minutes are there in a quarter of an hour?', choices: ['10', '15', '20', '25'], answerIndex: 1, points: 10 },
  { themeKey: 'maths', question: 'What is 3 squared (3²)?', choices: ['3', '6', '9', '12'], answerIndex: 2, points: 10 },
  { themeKey: 'maths', question: 'Sam reads 6 pages every day for 5 days. How many pages does he read?', choices: ['25', '30', '35', '36'], answerIndex: 1, points: 10 },

  // ----------------------------------------------------------- geography
  { themeKey: 'geography', question: 'What is the capital of France?', choices: ['London', 'Paris', 'Berlin', 'Madrid'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest ocean on Earth?', choices: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answerIndex: 3, points: 10 },
  { themeKey: 'geography', question: 'Which continent is Egypt in?', choices: ['Asia', 'Africa', 'Europe', 'South America'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'How many continents are there?', choices: ['5', '7', '8'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest country in the world by area?', choices: ['Canada', 'China', 'Russia', 'United States'], answerIndex: 2, points: 10 },
  { themeKey: 'geography', question: 'Which country is shaped like a boot?', choices: ['Spain', 'Italy', 'Greece', 'Portugal'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest hot desert in the world?', choices: ['Gobi', 'Sahara', 'Arabian', 'Kalahari'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which line of latitude divides Earth into a northern and a southern hemisphere?', choices: ['Equator', 'Prime Meridian', 'Tropic of Cancer', 'International Date Line'], answerIndex: 0, points: 10 },
  { themeKey: 'geography', question: 'Which is the longest river in the world?', choices: ['Amazon', 'Nile', 'Danube', 'Ganges'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'The pyramids of Giza are in which country?', choices: ['India', 'Egypt', 'Mexico', 'Sudan'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'What is the capital of India?', choices: ['Mumbai', 'New Delhi', 'Kolkata', 'Chennai'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the smallest continent?', choices: ['Europe', 'Australia', 'Antarctica', 'South America'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which continent is Brazil in?', choices: ['Africa', 'South America', 'Asia', 'North America'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which ocean lies between Africa and Australia?', choices: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'What is the capital of Japan?', choices: ['Kyoto', 'Tokyo', 'Osaka', 'Seoul'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which desert covers much of northern Africa?', choices: ['Gobi', 'Sahara', 'Kalahari', 'Atacama'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Mount Everest is part of which mountain range?', choices: ['Andes', 'Rockies', 'Himalayas', 'Alps'], answerIndex: 2, points: 10 },
  { themeKey: 'geography', question: 'Which two continents does the Suez Canal link?', choices: ['Asia and Africa', 'Europe and Africa', 'Asia and Europe', 'Africa and South America'], answerIndex: 0, points: 10 },
  { themeKey: 'geography', question: 'What is the capital of Australia?', choices: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answerIndex: 2, points: 10 },
  { themeKey: 'geography', question: 'Which line of longitude runs through 0°?', choices: ['Equator', 'Prime Meridian', 'Tropic of Cancer', 'International Date Line'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which country is famous for tulips and windmills?', choices: ['France', 'Netherlands', 'Denmark', 'Belgium'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'Which is the largest island in the world?', choices: ['Madagascar', 'Borneo', 'Greenland', 'New Guinea'], answerIndex: 2, points: 10 },
  { themeKey: 'geography', question: 'Which sea separates the United Kingdom from France?', choices: ['Mediterranean Sea', 'Black Sea', 'North Sea', 'English Channel'], answerIndex: 3, points: 10 },
  { themeKey: 'geography', question: 'Which continent is Canada in?', choices: ['Europe', 'North America', 'Asia', 'South America'], answerIndex: 1, points: 10 },
  { themeKey: 'geography', question: 'What is the capital of China?', choices: ['Shanghai', 'Beijing', 'Guangzhou', 'Hong Kong'], answerIndex: 1, points: 10 },

  // ------------------------------------------------------------- aptitude
  { themeKey: 'aptitude', question: 'Which word means the same as rapid?', choices: ['Slow', 'Fast', 'Loud', 'Tiny'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'What is the opposite of brave?', choices: ['Shy', 'Cowardly', 'Kind', 'Tired'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which is the odd one out: apple, mango, potato, banana?', choices: ['Apple', 'Mango', 'Potato', 'Banana'], answerIndex: 2, points: 10 },
  { themeKey: 'aptitude', question: 'Which word rhymes with light?', choices: ['Kite', 'Late', 'Lot'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'All roses are flowers, and all flowers need water. Do roses need water?', choices: ['Yes', 'No', 'Cannot tell', 'Only in summer'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'Which word is spelled correctly?', choices: ['Becuase', 'Because', 'Becouse', 'Becaus'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Complete the word: EL_PH_NT', choices: ['ELEPHANT', 'ELEFANT', 'ELEPHENT', 'ELAPHENT'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'Doctor is to hospital as teacher is to ...?', choices: ['School', 'Kitchen', 'Factory', 'Park'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'Which word means the same as tiny?', choices: ['Huge', 'Small', 'Loud', 'Bright'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'What is the opposite of ancient?', choices: ['Old', 'Modern', 'Broken', 'Slow'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which is the odd one out: sparrow, eagle, robin, shark?', choices: ['Sparrow', 'Eagle', 'Robin', 'Shark'], answerIndex: 3, points: 10 },
  { themeKey: 'aptitude', question: 'Which word rhymes with cat?', choices: ['Cap', 'Dog', 'Hat', 'Cup'], answerIndex: 2, points: 10 },
  { themeKey: 'aptitude', question: 'Pick the correctly spelled word.', choices: ['Recieve', 'Receive', 'Receve', 'Recive'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Dogs, cats and horses are all...?', choices: ['Fruits', 'Animals', 'Colours', 'Vehicles'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Book is to reading as fork is to ...?', choices: ['Writing', 'Eating', 'Sleeping', 'Walking'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which word does not belong: red, blue, green, carrot?', choices: ['Red', 'Blue', 'Green', 'Carrot'], answerIndex: 3, points: 10 },
  { themeKey: 'aptitude', question: 'What is the plural of child?', choices: ['Childs', 'Children', 'Childes', 'Childrens'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which word is a synonym for happy?', choices: ['Angry', 'Glad', 'Sad', 'Tired'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Choose the correct word: She ___ to school every day.', choices: ['go', 'goes', 'going', 'gone'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which punctuation mark ends a question?', choices: ['Full stop', 'Comma', 'Question mark', 'Colon'], answerIndex: 2, points: 10 },
  { themeKey: 'aptitude', question: 'Which word rhymes with moon?', choices: ['Mouse', 'Balloon', 'Rain', 'Star'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'Which of these words is a verb?', choices: ['Table', 'Run', 'Quickly', 'Yellow'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'What is the opposite of loud?', choices: ['Quiet', 'Bright', 'Fast', 'Big'], answerIndex: 0, points: 10 },
  { themeKey: 'aptitude', question: 'Which word means the same as brave?', choices: ['Timid', 'Fearless', 'Quiet', 'Shy'], answerIndex: 1, points: 10 },
  { themeKey: 'aptitude', question: 'What is the opposite of increase?', choices: ['Add', 'Rise', 'Decrease', 'Double'], answerIndex: 2, points: 10 },

  // ------------------------------------------------------ problem solving
  { themeKey: 'problemsolving', question: 'You buy 6 eggs and 2 of them break. How many eggs are left whole?', choices: ['2', '4', '6', '8'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'Which weighs more: 1 kg of feathers or 1 kg of steel?', choices: ['The feathers', 'The steel', 'They weigh the same'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'A farmer has 15 chickens and 8 cows. How many legs are there altogether?', choices: ['46', '54', '62', '70'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'If today is Wednesday, what day will it be in 10 days?', choices: ['Thursday', 'Friday', 'Saturday', 'Sunday'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Mary is 4 years older than Tom. Tom is 9 years old. How old will Mary be in 2 years?', choices: ['13', '14', '15', '16'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'A bus has 24 seats. 9 are taken. At the next stop 4 people get on and 2 get off. How many seats are free?', choices: ['11', '13', '15', '16'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'A book has 60 pages. You read 15 pages on Monday and 20 pages on Tuesday. How many pages are left?', choices: ['15', '20', '25', '35'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Three identical toys cost 30 in total. How much do 5 of these toys cost?', choices: ['30', '40', '50', '60'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Each box needs 2 apples. How many apples are needed for 3 boxes?', choices: ['3', '5', '6', '9'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'A train leaves at 2:15 and arrives at 3:00. How long was the trip?', choices: ['35 minutes', '45 minutes', '50 minutes', '60 minutes'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'Lina has 12 stickers and gives away 5. How many stickers are left?', choices: ['5', '6', '7', '8'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'What is the smallest two-digit number?', choices: ['10', '11', '12', '20'], answerIndex: 0, points: 10 },
  { themeKey: 'problemsolving', question: 'How many days are there in 2 weeks?', choices: ['10', '12', '14', '16'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'You buy 3 pencils at 4 each and pay with 20. How much change do you get?', choices: ['6', '7', '8', '9'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'If yesterday was Sunday, what day is tomorrow?', choices: ['Saturday', 'Monday', 'Tuesday', 'Wednesday'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'There are 4 red balloons and 6 blue balloons. How many balloons altogether?', choices: ['10', '12', '14', '16'], answerIndex: 0, points: 10 },
  { themeKey: 'problemsolving', question: 'A pizza is cut into 8 slices and you eat 3. How many slices are left?', choices: ['3', '4', '5', '6'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Which weighs more: a ton of bricks or a ton of cotton?', choices: ['The bricks', 'The cotton', 'They weigh the same', 'It depends'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Sia saves 5 each week for 4 weeks. How much has she saved?', choices: ['15', '20', '25', '30'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'A bus holds 40 people and 25 are already on. How many seats are free?', choices: ['10', '12', '15', '20'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'If one apple costs 3, how many apples can you buy for 12?', choices: ['3', '4', '5', '6'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'What is the next number: 5, 10, 15, 20, ...?', choices: ['21', '25', '30', '35'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'You need 8 tiles for a row and already have 5. How many more do you need?', choices: ['2', '3', '4', '5'], answerIndex: 1, points: 10 },
  { themeKey: 'problemsolving', question: 'Tom is taller than Ana, and Ana is taller than Ben. Who is the shortest?', choices: ['Tom', 'Ana', 'Ben', 'Cannot tell'], answerIndex: 2, points: 10 },
  { themeKey: 'problemsolving', question: 'Half of a number is 9. What is the number?', choices: ['9', '13', '18', '27'], answerIndex: 2, points: 10 },

  // -------------------------------------------------------------- puzzles
  { themeKey: 'puzzles', question: 'What has to be broken before you can use it?', choices: ['A mirror', 'An egg', 'A clock', 'A key'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What goes up but never comes down?', choices: ['A ball', 'Your age', 'A bird', 'Water'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has hands but cannot clap?', choices: ['A clock', 'A monkey', 'A robot', 'A baby'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'The more you take, the more you leave behind. What are they?', choices: ['Money', 'Footsteps', 'Pictures', 'Leaves'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What word becomes shorter when you add two letters to it?', choices: ['Tall', 'Short', 'Little'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has many keys but cannot open a single lock?', choices: ['A piano', 'A map', 'A clock', 'A cage'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'I speak without a mouth and hear without ears, and I come alive with wind. What am I?', choices: ['A drum', 'An echo', 'A shadow', 'A cloud'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'I am not alive, but I grow; I need no lungs, but I need air; I have no mouth, but water kills me. What am I?', choices: ['Fire', 'Grass', 'A stone', 'Wind'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'What can travel around the world while staying in one corner?', choices: ['A coin', 'A bird', 'A kite', 'A cloud'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'I have keys but no locks, space but no room, and you can enter but cannot go inside. What am I?', choices: ['A house', 'A keyboard', 'A car', 'A book'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What gets wetter the more it dries?', choices: ['A sponge', 'A towel', 'The sea', 'Rain'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has a face and two hands but no arms or legs?', choices: ['A doll', 'A clock', 'A tree', 'A mountain'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What belongs to you but other people use it more than you do?', choices: ['Your name', 'Your toy', 'Your bed', 'Your shoes'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'What can fill a room but takes up no space?', choices: ['Water', 'Air', 'Light', 'Sound'], answerIndex: 2, points: 10 },
  { themeKey: 'puzzles', question: 'What begins with T, ends with T and has T inside it?', choices: ['Table', 'Teapot', 'Kite', 'Tin'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has a head and a tail but no body?', choices: ['A coin', 'A dog', 'A snake', 'A bird'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'Which letter sits in the middle of both March and April?', choices: ['The letter A', 'The letter R', 'The letter M', 'The letter P'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What can you catch but never throw?', choices: ['A ball', 'A cold', 'A rope', 'A fish'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What runs but never walks, has a bed but never sleeps?', choices: ['A river', 'A dog', 'A car', 'A child'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'What has one eye but cannot see?', choices: ['A needle', 'A potato', 'A doll', 'A storm'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'What goes up and down but never moves?', choices: ['A train', 'A bird', 'Stairs', 'A kite'], answerIndex: 2, points: 10 },
  { themeKey: 'puzzles', question: 'What is so fragile that saying its name breaks it?', choices: ['Glass', 'Silence', 'A promise', 'Wind'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has cities but no houses, forests but no trees, and water but no fish?', choices: ['A map', 'A dream', 'A book', 'A mirror'], answerIndex: 0, points: 10 },
  { themeKey: 'puzzles', question: 'I am always hungry, I must always be fed. The finger I touch will soon turn red. What am I?', choices: ['A dog', 'Fire', 'The sun', 'A lion'], answerIndex: 1, points: 10 },
  { themeKey: 'puzzles', question: 'What has a thumb and four fingers but is not alive?', choices: ['A glove', 'A hand', 'A toy', 'A monkey'], answerIndex: 0, points: 10 },

  // --------------------------------------------------------------- sports
  { themeKey: 'sports', question: 'How many players does one soccer team have on the field at kick-off?', choices: ['9', '10', '11', '12'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'How many points is a free throw worth in basketball?', choices: ['1', '2', '3', '4'], answerIndex: 0, points: 10 },
  { themeKey: 'sports', question: 'Which sport is played with a bat, a ball and wickets?', choices: ['Tennis', 'Cricket', 'Hockey', 'Golf'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'How many rings are on the Olympic flag?', choices: ['4', '5', '6'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'Which sport is played at Wimbledon?', choices: ['Cricket', 'Tennis', 'Hockey', 'Basketball'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'In basketball, how many points is a shot from behind the three-point line worth?', choices: ['1', '2', '3', '5'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'How many players does a cricket team have on the field at one time?', choices: ['12', '10', '9', '11'], answerIndex: 3, points: 10 },
  { themeKey: 'sports', question: 'How many minutes are in a standard soccer match, excluding stoppage time?', choices: ['60', '80', '90', '100'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'In tennis, what is a score of zero called?', choices: ['Nothing', 'Love', 'Nil', 'Duck'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'Which sport is played with a shuttlecock?', choices: ['Tennis', 'Badminton', 'Squash', 'Volleyball'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'How many players are on the court for one volleyball team?', choices: ['5', '6', '7', '8'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'Which sport is played with a puck?', choices: ['Hockey', 'Baseball', 'Rugby', 'Cricket'], answerIndex: 0, points: 10 },
  { themeKey: 'sports', question: 'How many bases are there in baseball?', choices: ['3', '4', '5', '6'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'In soccer, which colour card means a player is sent off?', choices: ['Yellow', 'Red', 'Blue', 'Green'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'How many holes are in a standard round of golf?', choices: ['9', '18', '36', '72'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'In cricket, how many runs do you get for clearing the boundary without bouncing?', choices: ['1', '2', '4', '6'], answerIndex: 3, points: 10 },
  { themeKey: 'sports', question: 'Which sprinter is known as the fastest man in the world?', choices: ['Michael Phelps', 'Usain Bolt', 'Lionel Messi', 'Tiger Woods'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'Which of these is NOT an Olympic swimming stroke?', choices: ['Backstroke', 'Breaststroke', 'Side stroke', 'Butterfly'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'How many players does one field hockey team have on the pitch?', choices: ['9', '10', '11', '12'], answerIndex: 2, points: 10 },
  { themeKey: 'sports', question: 'In which sport would you score a touchdown?', choices: ['Soccer', 'American football', 'Rugby', 'Hockey'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'Which sport uses the terms serve, smash and net?', choices: ['Chess', 'Tennis', 'Archery', 'Rowing'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'How long is an Olympic swimming pool?', choices: ['25 metres', '50 metres', '100 metres', '200 metres'], answerIndex: 1, points: 10 },
  { themeKey: 'sports', question: 'In which sport would you score a hole-in-one?', choices: ['Golf', 'Tennis', 'Cricket', 'Basketball'], answerIndex: 0, points: 10 },
  { themeKey: 'sports', question: 'How many players does a rugby union team have?', choices: ['11', '12', '13', '15'], answerIndex: 3, points: 10 },
  { themeKey: 'sports', question: 'How many points is a try worth in rugby?', choices: ['3', '4', '5', '7'], answerIndex: 2, points: 10 },

  // ------------------------------------------------------------ basketball
  { themeKey: 'basketball', question: 'How many players does one basketball team have on the court?', choices: ['4', '5', '6', '7'], answerIndex: 1, points: 10 },
  { themeKey: 'basketball', question: 'How tall is a basketball hoop, in feet?', choices: ['8', '9', '10', '12'], answerIndex: 2, points: 10 },
  { themeKey: 'basketball', question: 'How many quarters are there in an NBA game?', choices: ['2', '3', '4', '6'], answerIndex: 2, points: 10 },
  { themeKey: 'basketball', question: 'How many points is a normal shot from inside the three-point line worth?', choices: ['1', '2', '3', '4'], answerIndex: 1, points: 10 },
  { themeKey: 'basketball', question: 'What is a one-handed shot above the rim called?', choices: ['A layup', 'A slam dunk', 'A free throw', 'A rebound'], answerIndex: 1, points: 10 },
  { themeKey: 'basketball', question: 'How many seconds does a team get to shoot in the NBA?', choices: ['18', '24', '30', '35'], answerIndex: 1, points: 10 },
  { themeKey: 'basketball', question: 'Which player is nicknamed "His Airness"?', choices: ['Kobe Bryant', 'Michael Jordan', 'LeBron James', 'Stephen Curry'], answerIndex: 1, points: 10 },
  { themeKey: 'basketball', question: 'How many personal fouls does an NBA player get before fouling out?', choices: ['4', '5', '6', '7'], answerIndex: 2, points: 10 },
  { themeKey: 'basketball', question: 'Which country was basketball invented in?', choices: ['Canada', 'USA', 'England', 'Australia'], answerIndex: 1, points: 10 },
  { themeKey: 'basketball', question: 'What is a rebound?', choices: ['Catching a missed shot again', 'A type of pass', 'A foul', 'A substitution'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'After being fouled while scoring, how many points is the bonus free throw worth?', choices: ['1', '2', '3', '4'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What is it called when a player runs with the ball instead of dribbling?', choices: ['Traveling', 'Dribbling', 'Blocking', 'Screening'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What is a screen in basketball?', choices: ['Blocking a defender for a teammate', 'A type of shot', 'A timeout', 'A foul'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What is it called when a team has the ball?', choices: ['Possession', 'Offside', 'Penalty', 'Serve'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What does dribbling mean?', choices: ['Bouncing the ball while moving', 'Passing to a teammate', 'Shooting the ball', 'Blocking a shot'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What happens when the shot clock expires before a team shoots?', choices: ['The other team gets the ball', 'The clock resets', 'Free throws', 'Half time'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'How many minutes is each quarter in the NBA?', choices: ['10', '11', '12', '15'], answerIndex: 2, points: 10 },
  { themeKey: 'basketball', question: 'What is a block?', choices: ['Stopping a shot with your hand', 'A type of dribble', 'A screen', 'A substitution'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What is an assist?', choices: ['A pass that leads directly to a basket', 'A steal', 'A rebound', 'A timeout'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What is a steal?', choices: ['Taking the ball from an opponent', 'A type of shot', 'A foul', 'A rebound'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What does a full court press mean?', choices: ['Defending the whole court aggressively', 'A type of shot', 'Calling a timeout', 'Substituting players'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'Who invented basketball?', choices: ['James Naismith', 'Michael Jordan', 'Wilt Chamberlain', 'Bill Russell'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'Which part of the court is called the paint?', choices: ['The shaded area near the basket', 'The sideline', 'The three-point arc', 'The bench'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'What happens when the score is tied at the end of the game?', choices: ['Overtime', 'A rematch', 'A penalty shootout', 'The game is a draw'], answerIndex: 0, points: 10 },
  { themeKey: 'basketball', question: 'How many officials typically referee an NBA game?', choices: ['1', '2', '3', '4'], answerIndex: 2, points: 10 },

  // ----------------------------------------------------------------- story
  // Free-writing prompts (Story Studio) — choices/answerIndex are placeholders;
  // the kid writes prose instead of picking an option.
  { themeKey: 'story', question: 'Write about a day you met a friendly dragon.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'You wake up and discover you can fly. What do you do first?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Tell the story of a lost sock that goes on an adventure.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Imagine your school turns into a boat. What happens next?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write about a robot who wants to learn how to laugh.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'A magic door appears in your bedroom. Where does it lead?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Tell a story about an animal that can talk — but only to you.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'You find a map buried in your garden. Describe the journey.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write about the day the sun refused to rise.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'A puppy follows you home from the park. What do you name it and why?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'You are the captain of a spaceship for one week. Where do you go?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write a story where the villain becomes a friend.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Your lunchbox starts to sing. What song does it sing?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Describe a world where everything is made of candy.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write about a rainy day that turned out to be the best day ever.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'A fox knocks on your door asking for help. What does it need?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'You discover a new planet. What would you call it and who lives there?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Tell a story from the point of view of a goldfish.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write about a secret passage in your local library.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'The first snow of the year brings a surprise. What is it?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'You can understand birds for one day. What do they say?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write about a superhero whose power is being very kind.', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'A giant wakes up one morning very tiny. How does he cope?', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Write a story that starts with: "Nobody believed me when I said..."', choices: [], answerIndex: -1, points: 50 },
  { themeKey: 'story', question: 'Your shadow runs away one afternoon. How do you get it back?', choices: [], answerIndex: -1, points: 50 },
]
