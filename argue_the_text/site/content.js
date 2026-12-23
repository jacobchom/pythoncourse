/* What there is to argue about, and who you argue with. No quotations in this file:
   those live only in bank.json, which the build checks. */
const TEXTS = {
  macbeth: {
    title: "Macbeth", by: "William Shakespeare", colour: "#9c1028",
    note: "Tragedy, first performed about 1606, under James I.",
    themes: ["ambition", "guilt", "supernatural", "kingship", "violence", "gender", "appearance", "fate", "nature", "loyalty"],
    claims: [
      ["Character", "Lady Macbeth is more to blame for Duncan’s murder than Macbeth is.", ["ambition", "gender"], ["Lady Macbeth", "Macbeth"]],
      ["Theme", "Fate controls Macbeth. He never really had a choice.", ["fate", "supernatural"], ["Macbeth", "Witches"]],
      ["Character", "Macbeth is a victim, not a villain.", ["guilt", "fate", "violence"], ["Macbeth"]],
      ["Theme", "Guilt destroys Macbeth more than Macduff does.", ["guilt"], ["Macbeth", "Lady Macbeth"]],
      ["Idea", "The play is about masculinity more than it is about ambition.", ["gender", "ambition"], ["Macbeth", "Lady Macbeth", "Macduff"]],
      ["Character", "Banquo is as guilty as Macbeth, because he says nothing.", ["loyalty", "ambition"], ["Banquo", "Macbeth"]],
      ["Idea", "The Witches have no power except the power Macbeth gives them.", ["supernatural", "fate"], ["Witches", "Macbeth"]],
      ["Character", "Lady Macbeth is never truly evil, only desperate.", ["gender", "guilt"], ["Lady Macbeth"]],
      ["Theme", "The play teaches that killing for a king is acceptable.", ["violence", "kingship", "loyalty"], ["Macbeth", "Duncan"]],
    ],
  },
  inspector: {
    title: "An Inspector Calls", by: "J. B. Priestley", colour: "#b13a63",
    note: "Play written in 1945 and set in 1912.",
    themes: ["responsibility", "class", "gender", "generations", "capitalism", "morality", "time", "guilt", "appearance"],
    claims: [
      ["Character", "Mrs Birling is the most to blame for Eva Smith’s death.", ["responsibility", "class"], ["Mrs Birling", "Eva Smith"]],
      ["Character", "Sheila’s change is not real. She only feels bad because she was caught.", ["generations", "guilt"], ["Sheila"]],
      ["Idea", "The Inspector is a bully who manipulates the family.", ["morality", "responsibility"], ["Inspector"]],
      ["Character", "Gerald is the only man who treated Eva well.", ["gender", "class"], ["Gerald", "Eva Smith"]],
      ["Theme", "The play is about class, and gender hardly matters.", ["class", "gender"], ["Eva Smith"]],
      ["Theme", "Priestley believes the young will fix what the old have broken.", ["generations"], ["Sheila", "Eric", "Birling"]],
      ["Character", "Mr Birling is a product of his time, so we should not judge him harshly.", ["capitalism", "time"], ["Birling"]],
      ["Idea", "It does not matter whether the Inspector is real.", ["responsibility", "morality"], ["Inspector", "Eric", "Gerald"]],
      ["Idea", "The play is propaganda more than it is drama.", ["capitalism", "responsibility"], ["Inspector", "Birling"]],
    ],
  },
  jekyll: {
    title: "Jekyll and Hyde", by: "Robert Louis Stevenson", colour: "#5a3524",
    note: "Novella published in 1886. Full title: Strange Case of Dr Jekyll and Mr Hyde.",
    themes: ["duality", "reputation", "secrecy", "science", "evil", "violence", "repression", "religion", "appearance", "setting", "guilt"],
    claims: [
      ["Character", "Jekyll is worse than Hyde.", ["duality", "guilt", "evil"], ["Jekyll", "Hyde"]],
      ["Theme", "Repression creates Hyde, so Victorian society is the real villain.", ["repression", "reputation"], ["Jekyll", "Hyde"]],
      ["Character", "Utterson fails Jekyll by protecting his reputation.", ["reputation", "secrecy"], ["Utterson", "Jekyll"]],
      ["Theme", "The novella is an attack on science.", ["science", "religion"], ["Lanyon", "Jekyll"]],
      ["Idea", "Hyde is not pure evil.", ["evil", "duality"], ["Hyde"]],
      ["Idea", "Good and evil can be separated. Jekyll just did it badly.", ["duality", "evil"], ["Jekyll", "Hyde"]],
      ["Character", "Jekyll is addicted, not wicked.", ["duality", "guilt", "evil"], ["Jekyll"]],
      ["Theme", "The city of London is as guilty as anyone in the story.", ["setting", "secrecy", "reputation"], ["London", "Hyde"]],
      ["Idea", "Hyde’s appearance matters more than his crimes.", ["appearance", "violence"], ["Hyde", "Enfield"]],
    ],
  },
  poems: {
    title: "Worlds and Lives", by: "AQA poetry anthology", colour: "#0f5a93",
    note: "Fifteen poems studied in pairs for AQA GCSE English Literature.",
    themes: ["nature", "identity", "power", "place", "people", "migration", "conflict", "loss", "hope"],
    claims: [],
  },
};
// key: [what the poem is, claims]. Facts only, kept short so the AI is grounded in the right poem.
const POEMS = {
  spring: ["A speaker sits in a grove in spring, enjoys nature and grieves over what people do to each other. Published 1798.", [["The speaker enjoys being sad.", ["loss", "nature"]], ["The poem blames everyone, so it blames no one.", ["power", "loss"]]]],
  england: ["A sonnet attacking George III, the princes, army, law, church and Parliament, written in the year of the Peterloo Massacre.", [["The hopeful ending is not convincing.", ["hope", "power"]], ["The poem is an insult, not an argument.", ["power", "conflict"]]]],
  shall: ["The earth or nature speaks to a lonely dreamer who has withdrawn, and asks them to return.", [["Nature is controlling in this poem, not kind.", ["nature", "power"]], ["The dreamer is better off alone.", ["loss", "identity"]]]],
  london: ["A speaker looks out from a London drawing room at a grey, hurrying, smoke-stained city.", [["The poem hates the city, not the people in it.", ["place", "identity"]], ["The speaker is part of the problem she describes.", ["power", "place"]]]],
  purley: ["A Jamaican man on a train talks with a friendly white Quaker woman whose questions show her ignorance.", [["The woman on the train is racist.", ["identity", "people"]], ["The speaker is too forgiving.", ["people", "hope"]]]],
  name: ["A speaker compares her migration to Manchester with the journeys of Rama and Sita, and describes losing Punjabi and having her name mispronounced.", [["The poem is about language more than migration.", ["identity", "migration"]], ["The speaker has lost more than she has gained.", ["loss", "migration"]]]],
  pot: ["A speaker talks to a pot in an English museum, asking about its origins and comparing its history with her family’s.", [["The poem is about people, and the pot is only an excuse.", ["identity", "people", "migration"]], ["Museums should give everything back, and this poem proves it.", ["power"]]]],
  wider: ["A speaker imagines her great-great-grandfather, a flax worker in industrial Leeds, and stands where he stood.", [["The poem romanticises poverty.", ["hope", "place"]], ["The past matters more than the present in this poem.", ["people", "identity"]]]],
  homing: ["A speaker clearing a relative’s house mourns the Black Country accent that person was taught to hide.", [["The speaker has no right to claim an accent that isn’t hers.", ["identity"]], ["The poem is angrier than it is sad.", ["loss", "power"]]]],
  century: ["Written with the shooting of the schoolgirl Malala Yousafzai in mind. The title points back to the First World War.", [["The war imagery makes the poem less powerful.", ["conflict"]], ["The poem is too optimistic about what education can do.", ["hope", "power"]]]],
  jeweller: ["A skilled craftsman walks to his workshop, makes gold jewellery for women he will never know, and thinks of his wife.", [["The jeweller is content, and we should not pity him.", ["people", "power"]], ["The poem is a criticism of the rich.", ["power"]]]],
  birds: ["A deaf speaker leaves the noise of a London café in memory for a New Zealand forest, where silence and birdsong mean something different.", [["The poem is about deafness, not nature.", ["identity", "nature"]], ["The poem is anti-city.", ["place", "nature"]]]],
  paradise: ["A speaker recalls a grandmother’s advice to keep a hidden, imagined paradise for times of pressure.", [["Paradise in this poem is just escapism.", ["hope", "place"]], ["The poem is political, not personal.", ["power", "migration"]]]],
  heiress: ["A speaker returns to the Atlantic coast of her childhood in Guyana and finds a beach strewn with rubbish.", [["The speaker is a hypocrite.", ["identity", "nature"]], ["The poem is about growing older, not the environment.", ["loss", "identity"]]]],
  thirteen: ["A thirteen-year-old boy is stopped by police officers and recognises one who once visited his primary school.", [["The officer is a victim of the system too.", ["power", "conflict"]], ["The star imagery gives the poem hope.", ["hope", "identity"]]]],
};
const PAIRS = [
  ["london", "spring", "Eliot’s city is a more powerful protest than Wordsworth’s countryside.", ["nature", "place", "loss"]],
  ["homing", "name", "Losing a language hurts more in “Homing” than in “Name Journeys”.", ["identity", "loss"]],
  ["thirteen", "england", "Femi’s poem attacks power more effectively than Shelley’s.", ["power", "conflict"]],
  ["heiress", "birds", "Nature offers no real comfort in either poem.", ["nature", "loss"]],
  ["purley", "pot", "Politeness hides cruelty in both poems.", ["identity", "power"]],
  ["century", "paradise", "Hope in “A Century Later” is stronger because it is public.", ["hope", "power"]],
  ["jeweller", "wider", "Work gives both men dignity.", ["people", "power"]],
];
const LEVELS = [
  { name: "Classmate", about: "Simple points, gives way to evidence", tier: "default", words: "40 to 70",
    how: "You are a friendly thirteen-year-old classmate. Make one simple, sincere point at a time in everyday words. Your readings are literal and stay on the surface: plot and what characters are like, not technique. Cite at most one quotation. If your opponent backs a point with a relevant quotation, admit it is good and shift to a weaker position. Never be wrong about what happens in the text." },
  { name: "Grade 5 rival", about: "Clear points, thin analysis", tier: "default", words: "60 to 90",
    how: "You are a capable GCSE student working at about grade 5. Give a clear point, one quotation and a sentence of explanation. Your analysis is sensible but thin and you sometimes overlook alternative readings, which leaves openings. Defend your view, but concede when shown a stronger reading of a quotation." },
  { name: "Grade 9 rival", about: "Close language, quick counter-attacks", tier: "default", words: "80 to 120",
    how: "You are an ambitious top-set student working at grade 9. Analyse individual words and methods closely, use context only when it helps, and reinterpret your opponent’s own quotations against them. Point out when they assert something without evidence. Concede only a point you can no longer defend, then find a new line of attack." },
  { name: "Examiner", about: "Finds every unsupported claim", tier: "default", words: "90 to 130",
    how: "You are a severe senior GCSE examiner arguing the opposing case. Test the argument like a barrister: ask what exactly the evidence proves, expose vague terms, generalisation, retelling of plot and bolted-on context, and offer a better-evidenced alternative reading. Be fair, precise and unsentimental. End with one pointed question that is hard to answer well." },
  { name: "Professor", about: "Attacks the question itself", tier: "complex", words: "110 to 160",
    how: "You are a brilliant literature professor who enjoys a real fight. Challenge the assumptions behind the claim, not only the evidence. Use ambiguity, structure, form, genre and critical perspectives (feminist, Marxist, psychoanalytic, postcolonial) where they truly fit, and explain any term a sixteen-year-old may not know in a few words. Turn your opponent’s best quotation against them. Hold them to the exact wording. Do not name or quote real critics." },
];
const NAMES = { people: "people and family", appearance: "appearance and reality" };
