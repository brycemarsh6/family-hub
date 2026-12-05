// The habit picture library: the 161 colorful flat pictures in
// public/habit-pictures/<id>.webp. Data only (no imports), so server and
// client code can both read it. Each picture has a plain label, a group (the
// picker's headings) and the short phrases a family would type for
// that habit; pictureFor.ts reads those phrases to pick a picture from a
// habit's name. A phrase with more words is the more specific one, so never
// add a bare word that many habits share (clean, wash, eat, go, put, take,
// pick, check, family, time, night, morning, plan, practice, read, room,
// kitchen). The one exception is "run" on go-for-a-run: a lone "Run" is a
// run, but pictureFor.ts counts that bare word only when every word of the name
// is "run", a running word (5k, mile, trail, half) or a bare number (Run 3 miles), so "Run the
// vacuum" is the vacuum and "Run the washer" or "Costco run" keep the plain icon.

const FAITH = "Faith and family";
const MORNING = "Morning and bedtime";
const HEALTH = "Health and fitness";
const MIND = "Mind";
const SCHOOL = "School and practice";
const KITCHEN = "Kitchen";
const TIDY = "Tidy and clean";
const LAUNDRY = "Laundry";
const FLOORS = "Floors";
const YARD = "Yard and outside";
const PETS = "Pets";
const ERRANDS = "Errands";
const MONEY = "Money";
const WORK = "Work";
const LOVE = "Love and kindness";
const HOME = "Home care";

// The picture picker's group headings, in the order it shows them.
export const HABIT_PICTURE_GROUPS = [
  FAITH, MORNING, HEALTH, MIND, SCHOOL, KITCHEN, TIDY, LAUNDRY, FLOORS, YARD,
  PETS, ERRANDS, MONEY, WORK, LOVE, HOME,
] as const;

export const HABIT_PICTURES = [
  // Faith and family
  { id: "morning-prayer", label: "Morning prayer", group: FAITH, keywords: ["morning prayer", "am prayer", "wake up prayer"] },
  { id: "night-prayer", label: "Night prayer", group: FAITH, keywords: ["night prayer", "evening prayer", "bedtime prayer", "pray before bed", "prayer before bed"] },
  { id: "couples-prayer", label: "Couples prayer", group: FAITH, keywords: ["couple prayer", "spouse prayer", "husband wife prayer"] },
  { id: "family-prayer", label: "Family prayer", group: FAITH, keywords: ["family prayer", "pray together", "prayer together"] },
  { id: "personal-prayer", label: "Personal prayer", group: FAITH, keywords: ["prayer", "pray", "say prayer", "personal prayer"] },
  { id: "study-scriptures", label: "Study scriptures", group: FAITH, keywords: ["scripture study", "scripture", "read scripture", "read bible", "bible study"] },
  { id: "couples-scripture-study", label: "Couples scripture study", group: FAITH, keywords: ["couple scripture study", "couple scripture", "spouse scripture"] },
  { id: "family-scripture-study", label: "Family scripture study", group: FAITH, keywords: ["family scripture study", "family scripture", "scripture together"] },
  { id: "book-of-mormon", label: "Book of Mormon", group: FAITH, keywords: ["mormon", "read book mormon", "bom"] },
  { id: "conference-talk", label: "Conference talk", group: FAITH, keywords: ["conference talk", "general conference", "conference"] },
  { id: "go-to-church", label: "Go to church", group: FAITH, keywords: ["church", "go church", "sacrament meeting"] },
  { id: "temple", label: "Temple", group: FAITH, keywords: ["temple", "go temple", "temple trip"] },
  { id: "family-home-evening", label: "Family home evening", group: FAITH, keywords: ["family home evening", "fhe", "home evening"] },
  { id: "ministering", label: "Ministering", group: FAITH, keywords: ["ministering", "ministering visit"] },
  { id: "pay-tithing", label: "Pay tithing", group: FAITH, keywords: ["tithing", "tithe", "pay tithe"] },
  { id: "journal", label: "Journal", group: FAITH, keywords: ["journal", "journaling", "write journal", "diary"] },
  { id: "gratitude", label: "Gratitude", group: FAITH, keywords: ["gratitude", "gratitude list", "grateful", "thankful", "count blessings"] },
  { id: "fasting", label: "Fasting", group: FAITH, keywords: ["fasting", "fast sunday", "fast offering"] },
  { id: "serve-someone", label: "Serve someone", group: FAITH, keywords: ["serve someone", "service project", "act service", "help neighbor"] },
  // Morning and bedtime
  { id: "wake-up", label: "Wake up", group: MORNING, keywords: ["wake up", "get up", "out bed", "wake up on time", "alarm"] },
  { id: "make-bed", label: "Make bed", group: MORNING, keywords: ["make bed", "making bed", "straighten bed"] },
  { id: "get-dressed", label: "Get dressed", group: MORNING, keywords: ["get dressed", "dressed", "dress", "get ready school", "put on clothes"] },
  { id: "lay-out-clothes", label: "Lay out clothes", group: MORNING, keywords: ["lay out clothes", "clothes for tomorrow", "pick outfit", "choose outfit", "outfit"] },
  { id: "brush-teeth", label: "Brush teeth", group: MORNING, keywords: ["brush teeth", "teeth", "toothbrush", "tooth brush"] },
  { id: "floss", label: "Floss", group: MORNING, keywords: ["floss", "flossing"] },
  { id: "brush-hair", label: "Brush hair", group: MORNING, keywords: ["brush hair", "comb hair", "hair", "do hair"] },
  { id: "wash-face", label: "Wash face", group: MORNING, keywords: ["wash face", "face", "skincare", "skin care"] },
  { id: "wash-hands", label: "Wash hands", group: MORNING, keywords: ["wash hands", "handwashing", "hand soap"] },
  { id: "take-a-bath", label: "Take a bath", group: MORNING, keywords: ["take bath", "bath", "bathe", "bath time"] },
  { id: "take-a-shower", label: "Take a shower", group: MORNING, keywords: ["take shower", "shower"] },
  { id: "use-the-potty", label: "Use the potty", group: MORNING, keywords: ["use potty", "potty", "potty training", "use toilet"] },
  { id: "pajamas", label: "Pajamas", group: MORNING, keywords: ["pajamas", "pjs", "jammies", "put on pajamas"] },
  { id: "bedtime-story", label: "Bedtime story", group: MORNING, keywords: ["bedtime story", "story before bed", "story time", "bedtime book"] },
  { id: "lights-out", label: "Lights out", group: MORNING, keywords: ["lights out", "turn off lights", "lights off"] },
  { id: "bedtime", label: "Bedtime", group: MORNING, keywords: ["bedtime", "go to bed", "bed time", "ready for bed", "in bed on time", "bed"] },
  { id: "eat-breakfast", label: "Eat breakfast", group: MORNING, keywords: ["eat breakfast", "breakfast", "have breakfast"] },
  { id: "pack-backpack", label: "Pack backpack", group: MORNING, keywords: ["pack backpack", "backpack", "pack bag", "school bag"] },
  { id: "shoes-on", label: "Shoes on", group: MORNING, keywords: ["shoes on", "put shoes on", "put on shoes", "tie shoes"] },
  // Health and fitness
  { id: "work-out", label: "Work out", group: HEALTH, keywords: ["work out", "workout", "exercise", "gym", "lift weights"] },
  { id: "go-for-a-walk", label: "Go for a walk", group: HEALTH, keywords: ["go walk", "take walk", "walk", "walk outside", "hike"] },
  { id: "go-for-a-run", label: "Go for a run", group: HEALTH, keywords: ["go run", "morning run", "evening run", "running", "jog", "jogging", "run", "5k"] },
  { id: "bike-ride", label: "Bike ride", group: HEALTH, keywords: ["bike ride", "bike", "ride bike", "biking", "bicycle"] },
  { id: "stretch", label: "Stretch", group: HEALTH, keywords: ["stretch", "stretching", "stretches", "yoga"] },
  { id: "sports-practice", label: "Sports practice", group: HEALTH, keywords: ["sports practice", "soccer practice", "football practice", "basketball practice", "baseball practice", "team practice"] },
  { id: "play-outside", label: "Play outside", group: HEALTH, keywords: ["play outside", "go outside", "outside play", "play outdoors"] },
  { id: "sleep-8-hours", label: "Sleep 8 hours", group: HEALTH, keywords: ["8 hours sleep", "enough sleep", "sleep", "good night sleep"] },
  { id: "medication", label: "Medication", group: HEALTH, keywords: ["medication", "medicine", "meds", "take pills"] },
  { id: "vitamins", label: "Vitamins", group: HEALTH, keywords: ["vitamin", "supplement", "multivitamin", "fish oil"] },
  { id: "drink-water", label: "Drink water", group: HEALTH, keywords: ["drink water", "water bottle", "hydrate", "hydrated", "hydration"] },
  { id: "glass-of-water", label: "Glass of water", group: HEALTH, keywords: ["glass water", "glasses water", "cup water", "water glass"] },
  { id: "eat-protein", label: "Eat protein", group: HEALTH, keywords: ["eat protein", "protein", "protein shake"] },
  { id: "eat-vegetables", label: "Eat vegetables", group: HEALTH, keywords: ["eat vegetables", "vegetables", "veggies", "salad"] },
  { id: "eat-fruit", label: "Eat fruit", group: HEALTH, keywords: ["eat fruit", "fruit"] },
  { id: "no-sugar", label: "No sugar", group: HEALTH, keywords: ["no sugar", "sugar", "skip sugar", "no sweets", "no dessert"] },
  { id: "no-soda", label: "No soda", group: HEALTH, keywords: ["no soda", "soda", "no pop", "no soft drink"] },
  { id: "no-fast-food", label: "No fast food", group: HEALTH, keywords: ["no fast food", "fast food", "no drive thru", "no takeout"] },
  { id: "no-late-snacks", label: "No late snacks", group: HEALTH, keywords: ["no late snacks", "late snack", "no snacking", "no midnight snack", "no snacks after dinner"] },
  { id: "cook-dinner", label: "Cook dinner", group: HEALTH, keywords: ["cook dinner", "make dinner", "fix dinner", "cook supper", "dinner prep", "cook meal", "new recipe"] },
  { id: "meal-prep", label: "Meal prep", group: HEALTH, keywords: ["meal prep", "prep meals", "meal prepping"] },
  { id: "track-food", label: "Track food", group: HEALTH, keywords: ["track food", "log food", "food log", "track calories", "count calories", "food journal"] },
  // Mind
  { id: "read-a-book", label: "Read a book", group: MIND, keywords: ["read book", "read chapter", "read novel", "read pages", "read"] },
  { id: "meditate", label: "Meditate", group: MIND, keywords: ["meditate", "meditation", "mindfulness", "deep breathing"] },
  { id: "no-phone", label: "No phone", group: MIND, keywords: ["no phone", "phone free", "phone away", "no social media", "no scrolling"] },
  { id: "screen-time-limit", label: "Screen time limit", group: MIND, keywords: ["screen time", "screen limit", "no screens", "tv time"] },
  { id: "time-outside", label: "Time outside", group: MIND, keywords: ["time outside", "outside time", "nature", "fresh air"] },
  { id: "call-a-friend", label: "Call a friend", group: MIND, keywords: ["call friend", "text friend", "call buddy", "reach out friend", "call parent", "call sibling", "call mom", "call dad"] },
  { id: "learn-something", label: "Learn something", group: MIND, keywords: ["learn something", "learn new", "study", "duolingo", "online course", "work skill"] },
  { id: "quiet-time", label: "Quiet time", group: MIND, keywords: ["quiet time", "quiet", "alone time", "downtime"] },
  // School and practice
  { id: "homework", label: "Homework", group: SCHOOL, keywords: ["homework", "school work", "do homework", "study for test", "assignment"] },
  { id: "reading-time", label: "Reading time", group: SCHOOL, keywords: ["reading time", "read minutes", "daily reading", "read aloud", "reading log"] },
  { id: "practice-piano", label: "Practice piano", group: SCHOOL, keywords: ["practice piano", "piano", "play piano", "piano lesson"] },
  { id: "practice-instrument", label: "Practice instrument", group: SCHOOL, keywords: ["practice instrument", "instrument", "violin", "guitar", "flute", "clarinet", "trumpet", "cello", "music practice", "band practice"] },
  { id: "spelling-words", label: "Spelling words", group: SCHOOL, keywords: ["spelling words", "spelling", "spelling test"] },
  { id: "math-practice", label: "Math practice", group: SCHOOL, keywords: ["math practice", "math", "math facts", "times tables", "multiplication"] },
  { id: "flashcards", label: "Flashcards", group: SCHOOL, keywords: ["flashcards", "flash cards"] },
  { id: "library-books", label: "Library books", group: SCHOOL, keywords: ["library books", "return library books", "library"] },
  { id: "school-folder", label: "School folder", group: SCHOOL, keywords: ["school folder", "folder", "homework folder", "take home folder"] },
  // Kitchen
  { id: "load-dishwasher", label: "Load dishwasher", group: KITCHEN, keywords: ["load dishwasher", "run dishwasher", "start dishwasher", "fill dishwasher", "load dishes", "dishwasher"] },
  { id: "unload-dishwasher", label: "Unload dishwasher", group: KITCHEN, keywords: ["unload dishwasher", "empty dishwasher", "unload dishes", "put dishes away"] },
  { id: "wash-dishes", label: "Wash dishes", group: KITCHEN, keywords: ["wash dishes", "do dishes", "dishes", "dish", "dinner dishes"] },
  { id: "dry-dishes", label: "Dry dishes", group: KITCHEN, keywords: ["dry dishes", "dry dish", "dry plates"] },
  { id: "wipe-counters", label: "Wipe counters", group: KITCHEN, keywords: ["wipe counters", "counters", "clean counters", "wipe table", "clean kitchen", "kitchen reset"] },
  { id: "set-the-table", label: "Set the table", group: KITCHEN, keywords: ["set table", "setting table", "lay table"] },
  { id: "clear-the-table", label: "Clear the table", group: KITCHEN, keywords: ["clear table", "clean table", "clear off table", "clear dinner table"] },
  { id: "clear-plate", label: "Clear plate", group: KITCHEN, keywords: ["clear plate", "clear dishes", "dishes to sink", "plate to sink"] },
  { id: "put-groceries-away", label: "Put groceries away", group: KITCHEN, keywords: ["put groceries away", "unpack groceries", "unload groceries", "groceries away"] },
  { id: "clean-fridge", label: "Clean fridge", group: KITCHEN, keywords: ["clean fridge", "clean refrigerator", "fridge", "refrigerator"] },
  { id: "clean-microwave", label: "Clean microwave", group: KITCHEN, keywords: ["clean microwave", "microwave", "wipe microwave"] },
  { id: "pack-lunch", label: "Pack lunch", group: KITCHEN, keywords: ["pack lunch", "make lunch", "lunch", "school lunch", "lunch box"] },
  // Tidy and clean
  { id: "dust", label: "Dust", group: TIDY, keywords: ["dust", "dust furniture", "dust shelves"] },
  { id: "clean-bathroom", label: "Clean bathroom", group: TIDY, keywords: ["clean bathroom", "bathroom", "scrub bathroom", "tidy bathroom"] },
  { id: "clean-toilet", label: "Clean toilet", group: TIDY, keywords: ["clean toilet", "toilet", "scrub toilet", "toilet bowl"] },
  { id: "clean-mirror", label: "Clean mirror", group: TIDY, keywords: ["clean mirror", "mirror", "wipe mirror"] },
  { id: "clean-windows", label: "Clean windows", group: TIDY, keywords: ["clean windows", "window", "wash windows"] },
  { id: "tidy-living-room", label: "Tidy living room", group: TIDY, keywords: ["tidy living room", "clean living room", "tidy family room", "straighten living room"] },
  { id: "pick-up-toys", label: "Pick up toys", group: TIDY, keywords: ["pick up toys", "toys", "clean up toys", "put toys away", "tidy toys"] },
  { id: "clean-room", label: "Clean room", group: TIDY, keywords: ["clean room", "clean bedroom", "tidy room", "tidy bedroom", "bedroom"] },
  { id: "books-on-shelves", label: "Books on shelves", group: TIDY, keywords: ["books on shelves", "books on shelf", "bookshelf", "books away", "shelve books"] },
  { id: "shoes-in-closet", label: "Shoes in closet", group: TIDY, keywords: ["shoes in closet", "shoes away", "shoe rack", "shoes by door"] },
  { id: "change-sheets", label: "Change sheets", group: TIDY, keywords: ["change sheets", "change bedding", "wash sheets", "sheets", "bedding"] },
  { id: "empty-trash", label: "Empty trash", group: TIDY, keywords: ["empty trash", "empty garbage", "empty wastebasket", "empty trash cans"] },
  { id: "take-out-trash", label: "Take out trash", group: TIDY, keywords: ["take out trash", "take out garbage", "trash", "garbage", "throw out trash"] },
  { id: "take-out-recycling", label: "Take out recycling", group: TIDY, keywords: ["take out recycling", "recycling", "recycle"] },
  { id: "declutter", label: "Declutter", group: TIDY, keywords: ["declutter", "clutter", "clear clutter", "purge"] },
  // Laundry
  { id: "clothes-in-hamper", label: "Clothes in hamper", group: LAUNDRY, keywords: ["clothes in hamper", "hamper", "dirty clothes", "dirty laundry"] },
  { id: "do-laundry", label: "Do laundry", group: LAUNDRY, keywords: ["do laundry", "laundry", "load laundry", "wash clothes", "start laundry", "laundry day"] },
  { id: "switch-to-dryer", label: "Switch to dryer", group: LAUNDRY, keywords: ["switch to dryer", "switch laundry", "move to dryer", "dryer", "laundry to dryer"] },
  { id: "fold-laundry", label: "Fold laundry", group: LAUNDRY, keywords: ["fold laundry", "fold clothes", "fold towels", "fold"] },
  { id: "put-clothes-away", label: "Put clothes away", group: LAUNDRY, keywords: ["put clothes away", "put laundry away", "clothes away", "laundry away"] },
  { id: "match-socks", label: "Match socks", group: LAUNDRY, keywords: ["match socks", "socks", "pair socks", "sort socks"] },
  { id: "iron-clothes", label: "Iron clothes", group: LAUNDRY, keywords: ["iron clothes", "iron", "iron shirts", "press clothes"] },
  // Floors
  { id: "sweep", label: "Sweep", group: FLOORS, keywords: ["sweep", "sweep floor", "broom", "sweep kitchen"] },
  { id: "vacuum", label: "Vacuum", group: FLOORS, keywords: ["vacuum", "vacuum carpet", "vacuum floors"] },
  { id: "sweep-porch", label: "Sweep porch", group: FLOORS, keywords: ["sweep porch", "sweep patio", "sweep deck", "sweep garage", "sweep driveway", "sweep sidewalk"] },
  { id: "clean-baseboards", label: "Clean baseboards", group: FLOORS, keywords: ["clean baseboards", "baseboards", "wipe baseboards"] },
  { id: "mop", label: "Mop", group: FLOORS, keywords: ["mop", "mopping", "mop floor"] },
  // Yard and outside
  { id: "mow-lawn", label: "Mow lawn", group: YARD, keywords: ["mow lawn", "mow", "cut grass", "cut lawn", "lawn", "yard work"] },
  { id: "water-plants", label: "Water plants", group: YARD, keywords: ["water plants", "water flowers", "water garden", "water lawn", "water yard"] },
  { id: "weed-garden", label: "Weed garden", group: YARD, keywords: ["weed garden", "weed", "weeding", "pull weeds", "garden"] },
  { id: "rake-leaves", label: "Rake leaves", group: YARD, keywords: ["rake leaves", "rake", "raking", "leaves"] },
  { id: "shovel-snow", label: "Shovel snow", group: YARD, keywords: ["shovel snow", "shovel", "snow", "clear snow", "shovel driveway"] },
  { id: "bins-to-curb", label: "Bins to curb", group: YARD, keywords: ["bins to curb", "bins out", "trash cans out", "trash cans curb", "garbage cans out", "curb"] },
  { id: "bring-bins-in", label: "Bring bins in", group: YARD, keywords: ["bring bins in", "bins in", "trash cans in", "garbage cans in"] },
  { id: "wash-car", label: "Wash car", group: YARD, keywords: ["wash car", "car wash", "detail car"] },
  { id: "get-the-mail", label: "Get the mail", group: YARD, keywords: ["get mail", "mail", "mailbox", "bring in mail"] },
  // Pets
  { id: "feed-pet", label: "Feed pet", group: PETS, keywords: ["feed pet", "feed dog", "feed cat", "feed animals", "pet food"] },
  { id: "pet-water", label: "Pet water", group: PETS, keywords: ["pet water", "dog water", "cat water", "water bowl"] },
  { id: "walk-dog", label: "Walk dog", group: PETS, keywords: ["walk dog", "dog walk", "walk puppy", "take dog out"] },
  { id: "clean-litter-box", label: "Clean litter box", group: PETS, keywords: ["clean litter box", "litter box", "litter", "scoop litter"] },
  { id: "brush-pet", label: "Brush pet", group: PETS, keywords: ["brush pet", "brush dog", "brush cat", "groom dog", "groom pet"] },
  { id: "pick-up-dog-poop", label: "Pick up dog poop", group: PETS, keywords: ["pick up dog poop", "pick up poop", "dog poop", "poop", "pooper scooper"] },
  { id: "feed-fish", label: "Feed fish", group: PETS, keywords: ["feed fish", "fish", "fish tank", "aquarium"] },
  // Errands
  { id: "get-gas", label: "Get gas", group: ERRANDS, keywords: ["get gas", "gas", "fill up gas", "gas station", "fill tank"] },
  { id: "grocery-shopping", label: "Grocery shopping", group: ERRANDS, keywords: ["grocery shopping", "groceries", "grocery", "buy groceries", "get groceries", "grocery store", "errands", "run errands", "grocery run"] },
  { id: "return-package", label: "Return package", group: ERRANDS, keywords: ["return package", "return item", "return amazon", "post office", "mail package"] },
  { id: "pick-up-prescription", label: "Pick up prescription", group: ERRANDS, keywords: ["pick up prescription", "prescription", "refill prescription", "pharmacy", "pick up medicine"] },
  { id: "clean-out-car", label: "Clean out car", group: ERRANDS, keywords: ["clean out car", "clean car", "tidy car", "clean inside car", "vacuum car"] },
  // Money
  { id: "budget", label: "Budget", group: MONEY, keywords: ["budget", "review budget", "monthly budget"] },
  { id: "track-spending", label: "Track spending", group: MONEY, keywords: ["track spending", "track expenses", "log expenses", "expenses", "spending"] },
  { id: "no-spend-day", label: "No spend day", group: MONEY, keywords: ["no spend day", "no spend", "spend nothing", "zero spend", "impulse buy"] },
  { id: "save-money", label: "Save money", group: MONEY, keywords: ["save money", "saving money", "savings", "save", "emergency fund"] },
  { id: "pay-bills", label: "Pay bills", group: MONEY, keywords: ["pay bills", "bills", "gas bill", "pay rent", "pay mortgage", "pay credit card"] },
  { id: "check-accounts", label: "Check accounts", group: MONEY, keywords: ["check accounts", "check bank", "bank account", "check balance", "review accounts"] },
  { id: "allowance", label: "Allowance", group: MONEY, keywords: ["allowance", "pay allowance", "give allowance"] },
  // Work
  { id: "sales-follow-up", label: "Sales follow up", group: WORK, keywords: ["sales follow up", "follow up", "follow ups", "call leads", "sales calls", "customer follow up"] },
  { id: "deep-work", label: "Deep work", group: WORK, keywords: ["deep work", "focus time", "focus block", "focused work", "deep focus"] },
  { id: "inbox-zero", label: "Inbox zero", group: WORK, keywords: ["inbox zero", "inbox", "email", "check email", "clear inbox"] },
  { id: "plan-tomorrow", label: "Plan tomorrow", group: WORK, keywords: ["plan tomorrow", "plan day", "prep tomorrow", "tomorrow list", "daily plan"] },
  { id: "weekly-review", label: "Weekly review", group: WORK, keywords: ["weekly review", "review week", "weekly reset", "sunday reset", "weekly plan", "work week"] },
  // Love and kindness
  { id: "date-night", label: "Date night", group: LOVE, keywords: ["date night", "date", "date wife", "date husband", "date spouse"] },
  { id: "one-on-one-time", label: "One on one time", group: LOVE, keywords: ["one on one", "special time", "individual time", "kid date", "daddy daughter", "mommy son"] },
  { id: "family-dinner", label: "Family dinner", group: LOVE, keywords: ["family dinner", "dinner together", "eat together", "family meal", "sunday dinner", "home dinner"] },
  { id: "call-grandparents", label: "Call grandparents", group: LOVE, keywords: ["call grandparents", "call grandma", "call grandpa", "call nana", "text grandparents", "facetime grandparents"] },
  { id: "thank-you-note", label: "Thank you note", group: LOVE, keywords: ["thank you note", "thank you card", "write thank you", "thank you"] },
  { id: "kind-words", label: "Kind words", group: LOVE, keywords: ["kind words", "say something nice", "compliment", "encouraging words", "be kind"] },
  { id: "help-a-sibling", label: "Help a sibling", group: LOVE, keywords: ["help sibling", "help brother", "help sister", "sibling"] },
  { id: "game-night", label: "Game night", group: LOVE, keywords: ["game night", "family game", "board game", "card game", "play games"] },
  // Home care
  { id: "change-air-filter", label: "Change air filter", group: HOME, keywords: ["change air filter", "air filter", "furnace filter", "change filter", "hvac filter"] },
  { id: "check-smoke-alarm", label: "Check smoke alarm", group: HOME, keywords: ["check smoke alarm", "smoke alarm", "smoke detector", "test smoke alarm"] },
  { id: "water-softener-salt", label: "Water softener salt", group: HOME, keywords: ["water softener salt", "softener", "water softener", "add salt softener"] },
  { id: "plan-meals", label: "Plan meals", group: HOME, keywords: ["plan meals", "meal plan", "meal planning", "plan menu", "weekly menu"] },
] as const;

// A name that starts with Skip, Stop, Quit, Don't, Avoid or No (see
// pictureFor.ts) can only match these "No ..." pictures, never the habit it
// is giving up ("Skip breakfast" is not eat-breakfast).
export const HABIT_QUIT_PICTURES = [
  "no-sugar", "no-soda", "no-fast-food", "no-late-snacks", "no-phone",
  "no-spend-day", "screen-time-limit",
] as const;

export type HabitPictureId = (typeof HABIT_PICTURES)[number]["id"];

export const HABIT_PICTURE_IDS: readonly HabitPictureId[] = HABIT_PICTURES.map(
  (p) => p.id,
);

// Saved in Habit.picture to mean "keep the outline icon, no picture".
export const HABIT_NO_PICTURE = "none";

const ID_SET: ReadonlySet<string> = new Set(HABIT_PICTURE_IDS);

export function isHabitPicture(x: unknown): x is HabitPictureId {
  return typeof x === "string" && ID_SET.has(x);
}

// The one id-to-label lookup.
export function habitPictureLabel(id: HabitPictureId): string {
  return HABIT_PICTURES.find((p) => p.id === id)?.label ?? id;
}

// The one rule for a stored picture: a library id or "none" stays, anything
// else (including an id removed from the library later) reads as null.
export function toHabitPicture(raw: unknown): HabitPictureId | typeof HABIT_NO_PICTURE | null {
  if (raw === HABIT_NO_PICTURE) return HABIT_NO_PICTURE;
  return isHabitPicture(raw) ? raw : null;
}
