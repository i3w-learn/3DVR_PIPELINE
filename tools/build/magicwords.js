#!/usr/bin/env node
/**
 * Lay the magic words lesson out as small acted scenes (जादुई शब्द).
 *
 *   node tools/build/magicwords.js     writes app/stages/jadumanch.json
 *                                      and app/lessons/eng-nur-magic-words.json
 *
 * A small paved square with a house, a shop and a great Wishing Tree in the
 * gold of late afternoon, and close to the child only the people of each little scene and the
 * one thing it needs. A
 * little girl is in every scene: she waves hello to a friend, says namaste to
 * a grandfather, asks a sweet seller for one laddoo, please, and thanks him;
 * bumps into her friend, says sorry and picks up his blocks; asks two
 * grown-ups to excuse her, and they let her through; waits her turn in a line
 * for a glass of water; and at the end does each gesture again as its word is
 * said, and everyone waves.
 *
 * THE GAME. After each of the scenes 2 to 8 it is the child's turn: a speech
 * bubble asks what to say, three cards rise, and the right magic word lights that
 * step's lantern on the Wishing Tree. Its texts are written, not spoken: GAME below.
 *
 * What happens is app/src/builders/jadushabd.js; the people are jadu-folk.js; the
 * cards, bubbles, sparkles and lanterns are jadukhel.js.
 * The words that are hung, and WHEN each thing is said in each language, are
 * here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-magic-words-s04.mp3): adding or moving a step means recording
 * again from that step on.
 *
 * (The lesson used to be taught at a town bus stand. That place is still in
 * the app: app/stages/busadda.json, mannerslife.js and manners-plan.js.)
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-nur-magic-words';
const STAGE = 'jadumanch';
const PLAY = 'magicPlay';

const COLOURS = {
  title: '#8a3fc0', hello: '#e8590c', namaste: '#c2255c', please: '#2b8a3e', thanks: '#1971c2', sorry: '#6741d9', excuse: '#0b7f86', turn: '#c9480f',
};

/** The steps, in order: what happens, the word that is hung with its Hindi, how long it lasts at least, what is said. */
const STEPS = [
  {
    act: 'hello', word: 'MAGIC WORDS', hindi: 'जादुई शब्द', color: COLOURS.title, length: 11000,
    say: { en: 'Hello kids! Today we will learn the magic words.', hi: 'नमस्ते बच्चो! आज हम जादुई शब्द सीखेंगे।' },
  },
  {
    act: 'hi', word: 'HELLO', hindi: 'हैलो', color: COLOURS.hello, length: 19500,
    say: { en: 'When we meet a friend, we wave and say hello!', hi: 'जब हम किसी दोस्त से मिलते हैं, तो हाथ हिलाकर हैलो कहते हैं!' },
  },
  {
    act: 'namaste', word: 'NAMASTE', hindi: 'नमस्ते', color: COLOURS.namaste, length: 19000,
    say: { en: 'When we meet an elder, we join our hands and say namaste.', hi: 'जब हम किसी बड़े से मिलते हैं, तो हाथ जोड़कर नमस्ते कहते हैं।' },
  },
  {
    act: 'please', word: 'PLEASE', hindi: 'कृपया', color: COLOURS.please, length: 20500,
    say: { en: 'When we ask for something, we say please. One sweet, please!', hi: 'जब हमें कुछ चाहिए, तो हम कृपया कहते हैं। कृपया एक टॉफ़ी दीजिए!' },
  },
  {
    act: 'thanks', word: 'THANK YOU', hindi: 'धन्यवाद', color: COLOURS.thanks, length: 19000,
    say: { en: 'When someone gives us something, we say thank you.', hi: 'जब कोई हमें कुछ देता है, तो हम धन्यवाद कहते हैं।' },
  },
  {
    act: 'sorry', word: 'SORRY', hindi: 'माफ़ कीजिए', color: COLOURS.sorry, length: 22500,
    say: { en: 'Oops! When we bump into someone by mistake, we say sorry.', hi: 'अरे! जब गलती से किसी को धक्का लग जाए, तो हम कहते हैं — माफ़ कीजिए।' },
  },
  {
    act: 'excuse', word: 'EXCUSE ME', hindi: 'ज़रा रास्ता दीजिए', color: COLOURS.excuse, length: 22000,
    say: { en: 'When we want to pass, we say excuse me.', hi: 'जब हमें आगे जाना हो, तो हम कहते हैं — ज़रा रास्ता दीजिए।' },
  },
  {
    act: 'turn', word: 'WAIT', hindi: 'अपनी बारी', color: COLOURS.turn, length: 24000,
    say: { en: 'We stand in a line and wait for our turn.', hi: 'हम लाइन में खड़े होकर अपनी बारी का इंतज़ार करते हैं।' },
  },
  {
    act: 'bye', word: 'MAGIC WORDS', hindi: 'जादुई शब्द', color: COLOURS.title, length: 17000,
    say: { en: 'Hello, namaste, please, thank you, sorry. Magic words make everyone happy!', hi: 'हैलो, नमस्ते, कृपया, धन्यवाद, माफ़ कीजिए। जादुई शब्द सबको खुश कर देते हैं!' },
  },
];

/**
 * When things are said, in seconds from the start of the step's clip, in each
 * language (read off the clips with loudness.py). `word` is when the word is
 * hung. The rest is what each act waits for:
 *
 *   hello    `hi` "Hello kids"; `magic` "the magic words"
 *   hi       `friend` "meet a friend"; `wave` "we wave"; `hello`
 *   namaste  `elder` "meet an elder"; `join` "join our hands"; `namaste`
 *   please   `ask` "ask for something"; `please` "we say please"; `one` "One sweet"; `again` the second please
 *   thanks   `gives` "gives us something"; `thanks` "thank you"
 *   sorry    `oops`; `mistake` "by mistake"; `sorry`
 *   excuse   `pass` "want to pass"; `excuse` "excuse me"
 *   turn     `line` "stand in a line"; `wait` "wait for our turn"
 *   bye      `names` the five words; `happy` "make everyone happy"
 *
 * `yours`, worked out below, is when the scene is over and the child's turn begins.
 */
const WHEN = {
  hello: { en: { hi: 0.45, magic: 2.4 }, hi: { hi: 0.3, magic: 1.95 }, mr: { hi: 0.2, magic: 2.15 }, or: { hi: 0.3, magic: 3.25 } },
  hi: {
    en: { friend: 1.15, wave: 1.85, hello: 3.0 }, hi: { friend: 1.05, wave: 2.75, hello: 3.77 },
    mr: { friend: 0.3, wave: 1.55, hello: 2.37 }, or: { friend: 0.4, wave: 1.68, hello: 2.45 },
  },
  namaste: {
    en: { elder: 1.1, join: 1.85, namaste: 3.3 }, hi: { elder: 1.05, join: 2.62, namaste: 3.48 },
    mr: { elder: 0.3, join: 2.05, namaste: 3.27 }, or: { elder: 0.4, join: 2.05, namaste: 2.65 },
  },
  please: {
    en: { ask: 0.75, please: 3.95, one: 5.12, again: 5.95 }, hi: { ask: 0.6, please: 2.48, one: 4.4, again: 3.75 },
    mr: { ask: 0.3, please: 1.95, one: 4.33, again: 3.65 }, or: { ask: 0.4, please: 2.15, one: 4.45, again: 3.55 },
  },
  thanks: {
    en: { gives: 1.05, thanks: 2.35 }, hi: { gives: 1.15, thanks: 2.8 }, mr: { gives: 0.9, thanks: 2.48 }, or: { gives: 1.0, thanks: 2.55 },
  },
  sorry: {
    en: { oops: 0.47, mistake: 2.3, sorry: 3.3 }, hi: { oops: 0.3, mistake: 1.25, sorry: 4.67 },
    mr: { oops: 0.2, mistake: 1.3, sorry: 3.55 }, or: { oops: 0.3, mistake: 1.25, sorry: 3.9 },
  },
  excuse: { en: { pass: 1.2, excuse: 2.75 }, hi: { pass: 0.9, excuse: 3.6 }, mr: { pass: 0.3, excuse: 2.85 }, or: { pass: 0.5, excuse: 3.0 } },
  turn: { en: { line: 0.75, wait: 1.95 }, hi: { line: 0.35, wait: 2.2 }, mr: { line: 0.4, wait: 2.0 }, or: { line: 0.8, wait: 2.2 } },
  bye: {
    en: { names: [0.45, 0.9, 1.55, 2.15, 2.9], happy: 4.88 }, hi: { names: [0.3, 0.93, 1.82, 2.55, 3.1], happy: 5.05 },
    mr: { names: [0.23, 0.88, 2.27, 3.1, 4.08], happy: 6.4 }, or: { names: [0.33, 0.88, 1.95, 2.95, 3.65], happy: 5.3 },
  },
};
/** The word is hung as it is said: which of the moments above that is. */
const HUNG = { hello: 'magic', hi: 'hello', namaste: 'namaste', please: 'please', thanks: 'thanks', sorry: 'sorry', excuse: 'excuse', turn: 'wait' };
for (const [act, key] of Object.entries(HUNG)) for (const at of Object.values(WHEN[act])) at.word = Math.max(0, at[key] - 0.08);

/* ------------------------------------------------------- the game -- */

/**
 * ALL THE WRITTEN TEXTS OF THE GAME, in the four languages of the lesson.
 *
 * Nobody says these: they are read on cards and in speech bubbles (no clip is
 * made of them), so a line can be corrected here without recording. After a
 * change run this file again.
 *
 *   ask     what the bubble asks          cards   the three things to say, from left to right
 *   right   which card is right (0, 1, 2)  hands   the small hand on each card (see POSES in jadukhel.js)
 *   wrong   after a card that does not fit
 *   reply   what the person answers to the magic word     why   why it matters
 */
const GAME = {
  hello: {
    en: 'Welcome to the Land of Magic Words! Every magic word you use lights a lantern on the Wishing Tree!',
    hi: 'जादुई शब्दों की दुनिया में आपका स्वागत है! हर जादुई शब्द इच्छा-पेड़ की एक लालटेन जलाता है!',
    mr: 'जादूच्या शब्दांच्या देशात तुमचं स्वागत आहे! प्रत्येक जादूचा शब्द इच्छा-झाडाचा एक कंदील उजळतो!',
    or: 'ଯାଦୁ ଶବ୍ଦର ଦେଶକୁ ସ୍ୱାଗତ! ପ୍ରତ୍ୟେକ ଯାଦୁ ଶବ୍ଦ ଇଚ୍ଛା ଗଛର ଗୋଟିଏ ଲଣ୍ଠନ ଜଳାଏ!',
  },
  hi: {
    right: 1, hands: ['point', 'wave', 'down'],
    en: { ask: 'Your friend is waving at you! What do we say?', cards: ['Go away!', 'Hello!', 'Not now.'], wrong: "Oops! Let's try the friendly word for meeting a friend.", reply: 'Hello, my friend! I am so happy to see you!', why: 'Saying Hello makes a friend feel welcome.' },
    hi: { ask: 'दोस्त आपको देखकर हाथ हिला रहा है! हम क्या कहते हैं?', cards: ['चले जाओ!', 'हैलो!', 'अभी नहीं।'], wrong: 'अरे! दोस्त से मिलने वाला प्यारा शब्द चुनो।', reply: 'हैलो, मेरे दोस्त! तुमसे मिलकर बहुत खुशी हुई!', why: 'हैलो कहने से दोस्त को अच्छा लगता है।' },
    mr: { ask: 'मित्र तुला पाहून हात हलवतोय! आपण काय म्हणतो?', cards: ['निघून जा!', 'हॅलो!', 'आत्ता नाही.'], wrong: 'अरेरे! मित्र भेटल्यावरचा गोड शब्द निवड.', reply: 'हॅलो, माझ्या मित्रा! तुला भेटून खूप आनंद झाला!', why: 'हॅलो म्हटलं की मित्राला छान वाटतं.' },
    or: { ask: 'ସାଙ୍ଗ ତୁମକୁ ଦେଖି ହାତ ହଲାଉଛି! ଆମେ କ’ଣ କହୁ?', cards: ['ଚାଲିଯାଅ!', 'ହେଲୋ!', 'ଏବେ ନୁହେଁ।'], wrong: 'ଓହୋ! ସାଙ୍ଗକୁ ଭେଟିଲେ କୁହାଯାଉଥିବା ମିଠା ଶବ୍ଦ ବାଛ।', reply: 'ହେଲୋ, ମୋ ସାଙ୍ଗ! ତୁମକୁ ଦେଖି ବହୁତ ଖୁସି!', why: 'ହେଲୋ କହିଲେ ସାଙ୍ଗକୁ ଭଲ ଲାଗେ।' },
  },
  namaste: {
    right: 0, hands: ['join', 'point', 'push'],
    en: { ask: 'Grandpa is here. How do we greet an elder?', cards: ['Namaste!', 'Hey, you!', 'Move!'], wrong: 'Almost! Which word shows respect to an elder?', reply: 'Namaste, my child! Bless you!', why: 'Saying Namaste shows respect to our elders.' },
    hi: { ask: 'दादाजी आए हैं। बड़ों से मिलकर हम क्या कहते हैं?', cards: ['नमस्ते!', 'ए, सुनो!', 'हटो!'], wrong: 'लगभग सही! बड़ों का आदर करने वाला शब्द कौन-सा है?', reply: 'नमस्ते, बेटा! खुश रहो!', why: 'नमस्ते कहकर हम बड़ों का आदर करते हैं।' },
    mr: { ask: 'आजोबा आले आहेत. मोठ्यांना भेटल्यावर आपण काय म्हणतो?', cards: ['नमस्ते!', 'ए, ऐक!', 'बाजूला हो!'], wrong: 'जवळजवळ बरोबर! मोठ्यांचा आदर करणारा शब्द कोणता?', reply: 'नमस्ते, बाळा! सुखी राहा!', why: 'नमस्ते म्हणून आपण मोठ्यांचा आदर करतो.' },
    or: { ask: 'ଜେଜେବାପା ଆସିଛନ୍ତି। ବଡ଼ମାନଙ୍କୁ ଭେଟିଲେ ଆମେ କ’ଣ କହୁ?', cards: ['ନମସ୍କାର!', 'ଏ, ଶୁଣ!', 'ଘୁଞ୍ଚ!'], wrong: 'ପାଖାପାଖି! ବଡ଼ମାନଙ୍କୁ ସମ୍ମାନ ଦେଉଥିବା ଶବ୍ଦ କେଉଁଟି?', reply: 'ନମସ୍କାର, ମୋ ପିଲା! ଖୁସିରେ ରୁହ!', why: 'ନମସ୍କାର କହି ଆମେ ବଡ଼ମାନଙ୍କୁ ସମ୍ମାନ ଦେଉ।' },
  },
  please: {
    right: 1, hands: ['grab', 'ask', 'fist'],
    en: { ask: 'Mmm, those sweets look yummy! How should we ask for one?', cards: ['Give me a sweet!', 'One sweet, please!', 'I want it now.'], wrong: "Oops! Let's try the kind word that helps us ask nicely.", reply: 'Of course, my friend! Here is a fresh sweet just for you.', why: 'Saying Please shows we are polite and respectful.' },
    hi: { ask: 'वाह, कितने अच्छे लड्डू! एक लड्डू कैसे माँगें?', cards: ['मुझे लड्डू दो!', 'कृपया एक लड्डू दीजिए!', 'मुझे अभी चाहिए।'], wrong: 'अरे! प्यार से माँगने वाला शब्द चुनो।', reply: 'ज़रूर, मेरे दोस्त! यह ताज़ा लड्डू तुम्हारे लिए।', why: 'कृपया कहना अच्छी आदत है।' },
    mr: { ask: 'वा, किती छान लाडू! एक लाडू कसा मागायचा?', cards: ['मला लाडू दे!', 'कृपया एक लाडू द्या!', 'मला आत्ताच हवा.'], wrong: 'अरेरे! प्रेमाने मागायचा शब्द निवड.', reply: 'नक्की, माझ्या मित्रा! हा ताजा लाडू तुझ्यासाठी.', why: 'कृपया म्हणणं ही चांगली सवय आहे.' },
    or: { ask: 'ବାଃ, କେତେ ଭଲ ଲଡ଼ୁ! ଗୋଟିଏ ଲଡ଼ୁ କେମିତି ମାଗିବା?', cards: ['ମତେ ଲଡ଼ୁ ଦିଅ!', 'ଦୟାକରି ଗୋଟିଏ ଲଡ଼ୁ ଦିଅନ୍ତୁ!', 'ମୋର ଏବେ ଦରକାର।'], wrong: 'ଓହୋ! ଭଲରେ ମାଗିବାର ଶବ୍ଦ ବାଛ।', reply: 'ନିଶ୍ଚୟ, ମୋ ସାଙ୍ଗ! ଏହି ତାଜା ଲଡ଼ୁ ତୁମ ପାଇଁ।', why: 'ଦୟାକରି କହିବା ଭଲ ଅଭ୍ୟାସ।' },
  },
  thanks: {
    right: 0, hands: ['heart', 'grab', 'shoo'],
    en: { ask: 'Look! Uncle gave you a sweet. What magic word should we say?', cards: ['Thank you!', 'More sweets!', 'Okay, bye.'], wrong: 'Almost! What word makes someone feel happy when they give us a gift?', reply: "You're so welcome! Your kind words made my day!", why: 'Saying Thank You makes your friends feel happy and appreciated.' },
    hi: { ask: 'देखो! अंकल ने आपको लड्डू दिया। हम क्या कहते हैं?', cards: ['धन्यवाद!', 'और लड्डू दो!', 'ठीक है, बाय।'], wrong: 'लगभग सही! कोई कुछ दे, तो कौन-सा शब्द उसे खुश करता है?', reply: 'बहुत प्यारे हो तुम! मेरा दिन खुशी से भर गया!', why: 'धन्यवाद सुनकर सबको खुशी होती है।' },
    mr: { ask: 'बघ! काकांनी तुला लाडू दिला. आपण काय म्हणतो?', cards: ['धन्यवाद!', 'अजून लाडू!', 'बरं, बाय.'], wrong: 'जवळजवळ बरोबर! कोणी काही दिलं की कोणता शब्द त्यांना आनंद देतो?', reply: 'किती गोड! तुझ्या शब्दांनी मला खूप आनंद झाला!', why: 'धन्यवाद ऐकून सगळ्यांना आनंद होतो.' },
    or: { ask: 'ଦେଖ! ଅଙ୍କଲ ତୁମକୁ ଲଡ଼ୁ ଦେଲେ। ଆମେ କ’ଣ କହୁ?', cards: ['ଧନ୍ୟବାଦ!', 'ଆହୁରି ଲଡ଼ୁ!', 'ହେଉ, ବାଏ।'], wrong: 'ପାଖାପାଖି! କେହି କିଛି ଦେଲେ କେଉଁ ଶବ୍ଦ ତାଙ୍କୁ ଖୁସି କରେ?', reply: 'ବହୁତ ଭଲ! ତୁମ କଥା ଶୁଣି ମୁଁ ବହୁତ ଖୁସି!', why: 'ଧନ୍ୟବାଦ ଶୁଣି ସମସ୍ତେ ଖୁସି ହୁଅନ୍ତି।' },
  },
  sorry: {
    right: 1, hands: ['point', 'heart', 'down'],
    en: { ask: 'Uh-oh! The blocks fell down. What magic word should we say?', cards: ["It wasn't me!", "I'm sorry!", 'Whatever!'], wrong: "That's okay, accidents happen! Which magic word helps make things better?", reply: "That's okay! Thank you for saying sorry. Let's build it together!", why: 'Saying Sorry helps heal feelings when mistakes happen.' },
    hi: { ask: 'अरे! ब्लॉक गिर गए। हम क्या कहते हैं?', cards: ['मैंने नहीं किया!', 'माफ़ कीजिए!', 'तो क्या हुआ!'], wrong: 'कोई बात नहीं, गलती हो जाती है! कौन-सा शब्द सब ठीक कर देता है?', reply: 'कोई बात नहीं! चलो, मिलकर फिर से बनाएँ!', why: 'माफ़ी माँगने से दोस्ती बनी रहती है।' },
    mr: { ask: 'अरेरे! ठोकळे पडले. आपण काय म्हणतो?', cards: ['मी नाही केलं!', 'सॉरी!', 'मग काय झालं!'], wrong: 'काही हरकत नाही, चूक होते! कोणता शब्द सगळं ठीक करतो?', reply: 'काही हरकत नाही! चल, मिळून पुन्हा बनवूया!', why: 'सॉरी म्हटलं की मैत्री टिकते.' },
    or: { ask: 'ଓହୋ! ବ୍ଲକ୍ ସବୁ ପଡ଼ିଗଲା। ଆମେ କ’ଣ କହୁ?', cards: ['ମୁଁ କରିନି!', 'ସରି!', 'ସେଥିରେ କ’ଣ ଅଛି!'], wrong: 'କିଛି ନୁହେଁ, ଭୁଲ ହୋଇଯାଏ! କେଉଁ ଶବ୍ଦ ସବୁ ଠିକ୍ କରିଦିଏ?', reply: 'କିଛି ନୁହେଁ! ଆସ, ମିଶିକି ପୁଣି ତିଆରି କରିବା!', why: 'ସରି କହିଲେ ବନ୍ଧୁତା ରହିଥାଏ।' },
  },
  excuse: {
    right: 2, hands: ['push', 'stop', 'one'],
    en: { ask: 'We need to pass, and Aunty and Uncle are in the way. What should we say?', cards: ['Move out of the way!', 'Hey, stop!', 'Excuse me!'], wrong: 'Oh no, that might surprise them! Try the gentle word for passing by.', reply: "Oh! We didn't see you. Go right ahead!", why: "Saying Excuse Me is the gentle way to get someone's attention." },
    hi: { ask: 'हमें आगे जाना है, पर आंटी और अंकल रास्ते में हैं। हम क्या कहें?', cards: ['रास्ते से हटो!', 'ए, रुको!', 'ज़रा रास्ता दीजिए!'], wrong: 'अरे, वे चौंक जाएँगे! प्यार से रास्ता माँगने वाला शब्द चुनो।', reply: 'ओह! हमने देखा नहीं। आओ, आगे जाओ!', why: 'प्यार से कहें, तो सब रास्ता देते हैं।' },
    mr: { ask: 'आपल्याला पुढे जायचंय, पण काकू आणि काका वाटेत आहेत. काय म्हणूया?', cards: ['वाटेतून हट!', 'ए, थांब!', 'जरा वाट द्या!'], wrong: 'अरेरे, ते दचकतील! प्रेमाने वाट मागायचा शब्द निवड.', reply: 'अरे! आम्ही पाहिलंच नाही. ये, पुढे जा!', why: 'प्रेमाने म्हटलं की सगळे वाट देतात.' },
    or: { ask: 'ଆମକୁ ଆଗକୁ ଯିବାର ଅଛି, କିନ୍ତୁ ଆଣ୍ଟି ଓ ଅଙ୍କଲ ବାଟରେ ଅଛନ୍ତି। କ’ଣ କହିବା?', cards: ['ବାଟରୁ ହଟ!', 'ଏ, ରୁହ!', 'ଟିକେ ବାଟ ଦିଅନ୍ତୁ!'], wrong: 'ଓହୋ, ସେମାନେ ଚମକିଯିବେ! ଭଲରେ ବାଟ ମାଗିବାର ଶବ୍ଦ ବାଛ।', reply: 'ଓଃ! ଆମେ ଦେଖିନଥିଲୁ। ଆସ, ଆଗକୁ ଯାଅ!', why: 'ଭଲରେ କହିଲେ ସମସ୍ତେ ବାଟ ଦିଅନ୍ତି।' },
  },
  turn: {
    right: 1, hands: ['push', 'wait', 'first'],
    en: { ask: 'Everyone wants water. What should we do?', cards: ['Push to the front!', 'Wait for my turn.', 'Me first!'], wrong: 'Hmm, that would not be fair. What do good friends do in a line?', reply: 'Thank you for waiting! Here is your water.', why: 'Waiting for our turn is fair to everyone.' },
    hi: { ask: 'सबको पानी चाहिए। हमें क्या करना चाहिए?', cards: ['धक्का देकर आगे जाऊँ!', 'अपनी बारी का इंतज़ार करूँ।', 'पहले मैं!'], wrong: 'हम्म, यह ठीक नहीं होगा। अच्छे दोस्त लाइन में क्या करते हैं?', reply: 'इंतज़ार करने के लिए धन्यवाद! यह लो पानी।', why: 'अपनी बारी का इंतज़ार करना सबके लिए अच्छा है।' },
    mr: { ask: 'सगळ्यांना पाणी हवंय. आपण काय करायचं?', cards: ['ढकलून पुढे जाऊ!', 'माझ्या पाळीची वाट पाहू.', 'आधी मी!'], wrong: 'हं, हे बरोबर नाही. चांगले मित्र रांगेत काय करतात?', reply: 'वाट पाहिल्याबद्दल धन्यवाद! हे घे पाणी.', why: 'पाळीची वाट पाहणं सगळ्यांसाठी चांगलं.' },
    or: { ask: 'ସମସ୍ତଙ୍କୁ ପାଣି ଦରକାର। ଆମେ କ’ଣ କରିବା?', cards: ['ଠେଲି ଆଗକୁ ଯିବା!', 'ନିଜ ପାଳି ପାଇଁ ଅପେକ୍ଷା କରିବା।', 'ଆଗ ମୁଁ!'], wrong: 'ହଁ, ତାହା ଠିକ୍ ହେବ ନାହିଁ। ଭଲ ସାଙ୍ଗମାନେ ଧାଡ଼ିରେ କ’ଣ କରନ୍ତି?', reply: 'ଅପେକ୍ଷା କରିଥିବାରୁ ଧନ୍ୟବାଦ! ଏଇ ନିଅ ପାଣି।', why: 'ନିଜ ପାଳିକୁ ଅପେକ୍ଷା କରିବା ସମସ୍ତଙ୍କ ପାଇଁ ଭଲ।' },
  },
  bye: {
    en: 'Hooray! You lit up the Wishing Tree! You are a true Magic Words Champion!',
    hi: 'शाबाश! आपने इच्छा-पेड़ जगमगा दिया! आप जादुई शब्दों के चैंपियन हैं!',
    mr: 'शाब्बास! तू इच्छा-झाड उजळून टाकलंस! तू जादूच्या शब्दांचा चॅम्पियन आहेस!',
    or: 'ସାବାସ! ତୁମେ ଇଚ୍ଛା ଗଛକୁ ଆଲୋକିତ କରିଦେଲ! ତୁମେ ଯାଦୁ ଶବ୍ଦର ଚାମ୍ପିଅନ!',
  },
};

/** How long each step's clip is, in seconds (afinfo): the game waits for the end of the voice. */
const CLIP = {
  en: [4.23, 4.18, 4.91, 6.97, 3.76, 4.75, 4.1, 4.0, 6.37], hi: [3.63, 4.99, 5.07, 5.41, 4.21, 5.69, 4.88, 4.47, 6.79],
  mr: [4.0, 3.84, 5.12, 5.43, 3.92, 4.86, 3.97, 4.26, 8.18], or: [5.04, 4.02, 4.55, 6.64, 4.1, 5.33, 4.7, 4.7, 7.26],
};
/** When the scene has been acted to its end, from its last moment: then it is the child's turn. */
const ACTED = {
  hello: (at) => at.magic + 1.6, hi: (at) => at.hello + 2.5, namaste: (at) => at.namaste + 2.4, please: (at) => at.one + 2.2, thanks: (at) => at.thanks + 2.7,
  sorry: (at) => at.sorry + 4.6, excuse: (at) => at.excuse + 5.1, turn: (at) => at.wait + 8.9, bye: (at) => at.happy + 1.4,
};
STEPS.forEach(({ act }, i) => { for (const [lang, at] of Object.entries(WHEN[act])) at.yours = Math.round(Math.max(CLIP[lang][i] + 0.35, ACTED[act](at)) * 100) / 100; });

/* ------------------------------------------------------- the place -- */

/** A thing of the set: on the low terrace (see YARD in jadushabd.js) or on the ground round it. The play lays their shadows. */
const set = (model, x, z, turn = 0, size = 1, more = {}) => ({ model, position: `${x} ${Math.abs(x) < 6.3 && z > -11.1 && z < -1.3 ? 0.3 : 0} ${z}`, rotation: `0 ${turn} 0`, scale: `${size} ${size} ${size}`, contact: false, castShadow: false, ...more });
/** How wide, deep and tall each thing is, and how strongly it darkens the ground it stands on. */
const DARKENS = {
  realmudhouse: [10.4, 9.8, 4, 0.75], realkiranashop: [7.6, 6, 4, 0.8], realneem: [4.5, 4.5, 6, 0.55], realpottedplant: [1.1, 1.1, 0.7, 0.8],
};
const stage = {
  id: STAGE,
  _comment:
    'The small square the magic words are said in, in the gold of late afternoon: a low paved terrace two steps up from the child, earth and grass at its edges, a tiled house with its door on the left, a shop on the right, the Wishing Tree at the back with seven unlit lanterns, and a low wall in the middle with trees and houses hazy behind it, so that the sky over it is clear for the words. More houses and trees close the square at the sides and behind the child. ' +
    'The paving, the tree, the earth and the haze are drawn by app/src/builders/jadushabd.js, which also makes the set quieter in colour than the players. WRITTEN BY tools/build/magicwords.js: change the place there, not here.',
  sky: { hdri: 'beachsunset.jpg', intensity: 0.5, turn: -62, _comment: 'Turned so that the glow of the low sun in the picture is where the sun of the lesson is.' },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 60 },
  sun: { position: '-5.6 4.9 6.4', color: '#ffcf94', intensity: 2.5, _comment: 'The low gold sun of late afternoon over the child\'s left shoulder: every face is in the light, and each body throws a long soft shadow back and to the right.' },
  light: { sky: '#cfdcf4', ground: '#d8b48c', intensity: 0.5 },
  // The play makes this haze thicken with distance as air does (see jadushabd.js).
  fog: { color: '#f0d3ad', near: 5, far: 44 },
  shadows: true,
  // No shared contact patch (a canvas gradient, which Safari spoils): the play lays its own under every foot.
  shadow: { extent: 3.7, mapSize: 2048, centre: '0 0.8 -2.7', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  // Four models, used again at other sizes and turns; the paving, the wall and the Wishing Tree are the play's own.
  props: [
    set('realmudhouse', -8.6, -14.2, 32), set('realkiranashop', 11.6, -8.2, -58),
    set('realmudhouse', -3.6, -31, 20, 1.15), set('realmudhouse', 5.5, -27, -16),
    set('realpottedplant', -5.6, -10.4, 0, 0.85), set('realpottedplant', 8.6, -7.4, 120, 0.8), set('realpottedplant', -5.9, -5.2, 210, 0.9),
    // Beside and behind the child.
    set('realneem', -13.5, -0.8, 70, 0.95), set('realmudhouse', 15.5, 3, -92), set('realmudhouse', -14, 6, 112), set('realmudhouse', 2, 17, 176, 1.1), set('realneem', -8, 12, 20, 0.9), set('realneem', 9.5, 10, 200, 0.85),
  ],
};

/* ------------------------------------------------------ the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const each of STEPS) step(each.say, each.length, { show: [PLAY] });

const plan = {
  steps: STEPS.map(({ act, word, hindi, color }, i) => ({ act, word, hindi, color, length: steps[i].duration, at: WHEN[act], game: GAME[act] })),
  // The five words of the last line, in the order they are said.
  // What each thing of the set darkens on the ground, away from the sun: [x, z, wide, deep, turn, how much].
  shade: [[0.4, -18.7, 17, 1.8, 0, 0.6], [5.3, -8.5, 3.6, 3.6, 0, 0.7], [6.4, -9.5, 5, 3.6, 0.6, 0.5]].concat(stage.props.flatMap(({ model, position, rotation, scale }) => {
    const [w, d, tall, strong] = DARKENS[model] ?? [], size = parseFloat(scale), [x, , z] = position.split(' ').map(Number), turn = (parseFloat(rotation.split(' ')[1]) * Math.PI) / 180;
    return w ? [[x, z, w * size, d * size, turn, strong], [x + tall * 0.3 * size, z - tall * 0.36 * size, w * size, d * size, turn, strong * 0.7]].map((s) => s.map((n) => Math.round(n * 100) / 100)) : [];
  })),
  row: STEPS.filter(({ act }) => ['hi', 'namaste', 'please', 'thanks', 'sorry'].includes(act)).map(({ word, hindi, color }) => ({ word, hindi, color })),
};
const objects = [{ id: PLAY, build: 'jadushabd', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-nur-magic-words'),
  notes:
    'The magic words as small acted scenes in a small sunny square (app/stages/jadumanch.json): a tiled house, a shop, the Wishing Tree with seven unlit lanterns, quiet and a little hazy behind, and in front only the people of the scene and the one thing it needs. The same little girl is in every one. ' +
    'Hello: a friend walks in and both wave. Namaste: a grandfather comes slowly with his stick; she joins her palms and bows, and he raises a hand in blessing. Please: at the sweet seller\'s tray she holds out an open hand, then one finger, and he picks up one laddoo. Thank you: he puts it in her two hands; she holds it to her chest and bows. ' +
    'Sorry: she bumps into her friend and his three blocks fall; hand to the mouth, hand to the chest, and she picks them up and gives them back. Excuse me: two grown-ups fill the way; she raises a hand, they smile and step apart, and she walks through between them. Wait: three children stand in a line at a water cart; she goes to the end of it, and gets her glass when it is her turn. ' +
    'THE GAME: after each of the scenes 2 to 8 the person of the scene turns to the child, a speech bubble asks what to say, and three cards rise (look at one, point at it or tap it). A card that does not fit brings a gentle hint; the magic word brings the person\'s answer, a burst of sparkles, and a glowing orb that flies to that step\'s lantern on the Wishing Tree and lights it. If nobody chooses, the right card lights by itself near the end of the step. These texts are written, not spoken. ' +
    'Last, she does each gesture again as its word lights over her, and everyone comes in and waves; all seven lanterns are lit, sky lanterns rise and the tree shimmers. Each time a magic word is spoken soft sparkles rise from her and the other person beams. ' +
    'What happens is app/src/builders/jadushabd.js (with jadu-folk.js); the words, and when the voice says each thing in each language (WHEN), come from tools/build/magicwords.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
