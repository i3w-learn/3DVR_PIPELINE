/**
 * The tables behind `spoken.js`: numbers, letters and borrowed words, as each
 * language says them.
 *
 * A voice model knows its own script and nothing else. Hand it "2 + 3" and it
 * says nothing; hand the Hindi voice "A for Apple" and it skips two words out
 * of three. So before a line is spoken, everything outside the language's own
 * script is replaced with how a teacher would say it aloud.
 *
 * Odia and Marathi here were written without a native speaker in the room.
 * They are the first thing a reviewer should read — see docs on narration.
 */

export const NUMBERS = {
  hi: 'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पंचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ'.split(' '),
  mr: 'शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस एक्केचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एक्कावन्न बावन्न त्रेपन्न चोपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एक्काहत्तर बाहत्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी एक्क्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्क्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्व्याण्णव शंभर'.split(' '),
  or: 'ଶୂନ ଏକ ଦୁଇ ତିନି ଚାରି ପାଞ୍ଚ ଛଅ ସାତ ଆଠ ନଅ ଦଶ ଏଗାର ବାର ତେର ଚଉଦ ପନ୍ଦର ଷୋହଳ ସତର ଅଠର ଉଣେଇଶ କୋଡ଼ିଏ ଏକୋଇଶ ବାଇଶ ତେଇଶ ଚବିଶ ପଚିଶ ଛବିଶ ସତେଇଶ ଅଠେଇଶ ଅଣତିରିଶ ତିରିଶ ଏକତିରିଶ ବତିଶ ତେତିଶ ଚଉତିରିଶ ପଇଁତିରିଶ ଛତିଶ ସଇଁତିରିଶ ଅଠତିରିଶ ଅଣଚାଳିଶ ଚାଳିଶ ଏକଚାଳିଶ ବୟାଳିଶ ତେୟାଳିଶ ଚଉରାଳିଶ ପଇଁଚାଳିଶ ଛୟାଳିଶ ସତଚାଳିଶ ଅଠଚାଳିଶ ଅଣଚାଶ ପଚାଶ ଏକାବନ ବାଉନ ତେପନ ଚଉବନ ପଞ୍ଚାବନ ଛପନ ସତାବନ ଅଠାବନ ଅଣଷଠି ଷାଠିଏ ଏକଷଠି ବାଷଠି ତେଷଠି ଚଉଷଠି ପଞ୍ଚଷଠି ଛଅଷଠି ସତଷଠି ଅଠଷଠି ଅଣସ୍ତରି ସତୁରି ଏକସ୍ତରି ବାସ୍ତରି ତେସ୍ତରି ଚଉସ୍ତରି ପଞ୍ଚସ୍ତରି ଛଅସ୍ତରି ସତସ୍ତରି ଅଠସ୍ତରି ଅଣାଅଶୀ ଅଶୀ ଏକାଅଶୀ ବୟାଅଶୀ ତେୟାଅଶୀ ଚଉରାଅଶୀ ପଞ୍ଚାଅଶୀ ଛୟାଅଶୀ ସତାଅଶୀ ଅଠାଅଶୀ ଅଣାନବେ ନବେ ଏକାନବେ ବୟାନବେ ତେୟାନବେ ଚଉରାନବେ ପଞ୍ଚାନବେ ଛୟାନବେ ସତାନବେ ଅଠାନବେ ଅନେଶ୍ୱତ ଶହେ'.split(' '),
};

/** How a sum is read aloud. */
export const SIGNS = {
  en: { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by', '=': 'equals', '<': 'is less than', '>': 'is greater than' },
  hi: { '+': 'जमा', '−': 'घटा', '×': 'गुणा', '÷': 'भाग', '=': 'बराबर', '<': 'से छोटा', '>': 'से बड़ा' },
  mr: { '+': 'अधिक', '−': 'वजा', '×': 'गुणिले', '÷': 'भागिले', '=': 'बरोबर', '<': 'पेक्षा लहान', '>': 'पेक्षा मोठा' },
  or: { '+': 'ଯୁକ୍ତ', '−': 'ବିଯୁକ୍ତ', '×': 'ଗୁଣନ', '÷': 'ଭାଗ', '=': 'ସମାନ', '<': 'ଠାରୁ ଛୋଟ', '>': 'ଠାରୁ ବଡ଼' },
};

/** The names of the English letters, as each script writes them. */
const DEVANAGARI_LETTERS = 'ए बी सी डी ई एफ़ जी एच आई जे के एल एम एन ओ पी क्यू आर एस टी यू वी डब्ल्यू एक्स वाई ज़ेड'.split(' ');
export const LETTERS = {
  // Spelt for THIS voice, by ear: each was spoken and played to a recogniser.
  // "ay" came back as "I" and "zed" as a hiss; "ayy" and "zedd" came back right.
  // Single letters are still the weakest thing this voice does — the alphabet
  // and phonics lessons are the first ones a reviewer should listen to.
  en: 'ayy bee see dee ee eff jee aitch eye jay kay ell em en oh pee cue ar ess tee you vee double-you ex why zedd'.split(' '),
  hi: DEVANAGARI_LETTERS,
  mr: DEVANAGARI_LETTERS,
  or: 'ଏ ବି ସି ଡି ଇ ଏଫ ଜି ଏଚ ଆଇ ଜେ କେ ଏଲ ଏମ ଏନ ଓ ପି କ୍ୟୁ ଆର ଏସ ଟି ୟୁ ଭି ଡବ୍ଲ୍ୟୁ ଏକ୍ସ ୱାଇ ଜେଡ'.split(' '),
};

/**
 * English words that turn up inside a Hindi, Marathi or Odia line — "A से
 * Apple", "गाय की आवाज़ — moo" — spelt the way they sound. Lower-case keys.
 */
const DEVANAGARI_WORDS = {
  apple: 'ऐपल', banana: 'बनाना', cat: 'कैट', dog: 'डॉग', elephant: 'एलिफ़ेंट', fish: 'फ़िश', goat: 'गोट', hen: 'हेन',
  ice: 'आइस', cream: 'क्रीम', jeep: 'जीप', kite: 'काइट', lion: 'लायन', monkey: 'मंकी', nest: 'नेस्ट', orange: 'ऑरेंज',
  parrot: 'पैरट', queen: 'क्वीन', rocket: 'रॉकेट', sun: 'सन', tiger: 'टाइगर', umbrella: 'अम्ब्रेला', violin: 'वायलिन',
  watermelon: 'वॉटरमेलन', xylophone: 'ज़ाइलोफ़ोन', yarn: 'यार्न', zebra: 'ज़ेबरा', bus: 'बस', cup: 'कप', go: 'गो',
  in: 'इन', no: 'नो', on: 'ऑन', up: 'अप', we: 'वी', the: 'द', banyan: 'बैनियन', building: 'बिल्डिंग',
  crocodile: 'क्रोकोडाइल', easy: 'ईज़ी', house: 'हाउस', lotus: 'लोटस', mind: 'माइंड', playful: 'प्लेफ़ुल',
  purpose: 'पर्पस', python: 'पाइथन', salt: 'सॉल्ट', shine: 'शाइन', tap: 'टैप', tree: 'ट्री', water: 'वॉटर',
  yesterday: 'येस्टरडे', moo: 'मूँ', bleat: 'में में', neigh: 'हिन हिन', cluck: 'कुड़ कुड़',
  // The letter beach: "A से Ant — चींटी". Without these the voice said "A से — चींटी".
  ambulance: 'एम्बुलेंस', ant: 'ऐंट', bear: 'बेयर', butterfly: 'बटरफ़्लाई', car: 'कार', crab: 'क्रैब', crow: 'क्रो',
  dolphin: 'डॉल्फ़िन', duck: 'डक', eagle: 'ईगल', egg: 'एग', engine: 'इंजन', fire: 'फ़ायर', fox: 'फ़ॉक्स',
  giraffe: 'जिराफ़', grasshopper: 'ग्रासहॉपर', helicopter: 'हेलिकॉप्टर', horse: 'हॉर्स', igloo: 'इग्लू',
  insect: 'इन्सेक्ट', kangaroo: 'कंगारू', lemon: 'लेमन', mango: 'मैंगो', nurse: 'नर्स', onion: 'अनियन', owl: 'आउल',
  police: 'पुलिस', pumpkin: 'पम्पकिन', rabbit: 'रैबिट', rhino: 'राइनो', sheep: 'शीप', ship: 'शिप',
  starfish: 'स्टारफ़िश', tomato: 'टमैटो', turtle: 'टर्टल', van: 'वैन', whale: 'व्हेल', yak: 'याक', zebu: 'ज़ेबू',
  zero: 'ज़ीरो',
  // Rhymes, said in English inside a Hindi or Marathi line ("Twinkle, twinkle, little star — चमको चमको…").
  twinkle: 'ट्विंकल', little: 'लिटिल', star: 'स्टार', how: 'हाउ', wonder: 'वंडर', what: 'व्हॉट', you: 'यू', are: 'आर',
  above: 'अबव', world: 'वर्ल्ड', so: 'सो', high: 'हाई', like: 'लाइक', diamond: 'डायमंड', sky: 'स्काई',
  baa: 'बा', black: 'ब्लैक', have: 'हैव', any: 'एनी', wool: 'वूल', yes: 'यस', sir: 'सर', three: 'थ्री', bags: 'बैग्स',
  full: 'फ़ुल', one: 'वन', for: 'फ़ॉर', master: 'मास्टर', dame: 'डेम', and: 'ऐंड', boy: 'बॉय', who: 'हू', lives: 'लिव्ज़',
  down: 'डाउन', lane: 'लेन', rain: 'रेन', go: 'गो', away: 'अवे', come: 'कम', again: 'अगेन', another: 'अनदर', day: 'डे',
  johnny: 'जॉनी', wants: 'वॉन्ट्स', to: 'टू', play: 'प्ले',
  row: 'रो', your: 'योर', boat: 'बोट', gently: 'जेंटली', stream: 'स्ट्रीम', merrily: 'मेरिली', life: 'लाइफ़', is: 'इज़',
  but: 'बट', dream: 'ड्रीम', hickory: 'हिकरी', dickory: 'डिकरी', dock: 'डॉक', mouse: 'माउस', ran: 'रैन', clock: 'क्लॉक',
  struck: 'स्ट्रक', humpty: 'हम्प्टी', dumpty: 'डम्प्टी', sat: 'सैट', wall: 'वॉल', had: 'हैड', great: 'ग्रेट', fall: 'फ़ॉल',
  all: 'ऑल', kings: 'किंग्स', horses: 'हॉर्सेज़', men: 'मेन', could: 'कुड', not: 'नॉट', put: 'पुट', together: 'टुगेदर',
  jack: 'जैक', jill: 'जिल', went: 'वेंट', hill: 'हिल', fetch: 'फ़ेच', pail: 'पेल', of: 'ऑफ़', fell: 'फ़ेल', broke: 'ब्रोक',
  his: 'हिज़', crown: 'क्राउन', came: 'केम', tumbling: 'टम्बलिंग', after: 'आफ़्टर',
  // Sight words and "A and An", said in English inside a Hindi or Marathi line ("I can jump. मैं कूद सकती हूँ।").
  // The article is written "A" there, never "a", which is the phonics sound below.
  ball: 'बॉल', red: 'रेड', mat: 'मैट', runs: 'रन्स', can: 'कैन', jump: 'जम्प', see: 'सी', clap: 'क्लैप',
  school: 'स्कूल', my: 'माई', bag: 'बैग', bench: 'बेंच', wave: 'वेव', it: 'इट', fly: 'फ़्लाई', an: 'ऐन',
  // Blends ("B और L मिलकर — bluh"): the two consonants said together, then the word.
  bluh: 'ब्ल', kruh: 'क्र', fluh: 'फ़्ल', fruh: 'फ़्र', gruh: 'ग्र', pluh: 'प्ल', snuh: 'स्न', stuh: 'स्ट', truh: 'ट्र',
  block: 'ब्लॉक', flag: 'फ़्लैग', frog: 'फ़्रॉग', grapes: 'ग्रेप्स', plate: 'प्लेट', snake: 'स्नेक', stone: 'स्टोन', train: 'ट्रेन',
  // Simple sentences ("The cat sits. — बिल्ली बैठी है।").
  sits: 'सिट्स', bird: 'बर्ड', hot: 'हॉट', camel: 'कैमल', walks: 'वॉक्स',
  // Names in the peacock comparison, which only a reviewer hears.
  tripo: 'ट्रिपो', meshy: 'मेशी', sketchfab: 'स्केचफ़ैब',
  // The phonics sounds: the bare consonant, which is exactly what "buh" is trying to write.
  a: 'ऐ', buh: 'ब', kuh: 'क', duh: 'ड', eh: 'ए', fuh: 'फ़', guh: 'ग', huh: 'ह', ih: 'इ', juh: 'ज', luh: 'ल', muh: 'म',
  nuh: 'न', oh: 'ऑ', puh: 'प', kwuh: 'क्व', ruh: 'र', sss: 'स', tuh: 'ट', uh: 'अ', vuh: 'व', wuh: 'व', ks: 'क्स', yuh: 'य', zuh: 'ज़',
};

export const WORDS = {
  hi: DEVANAGARI_WORDS,
  mr: {
    ...DEVANAGARI_WORDS,
    apple: 'ॲपल', cat: 'कॅट', tap: 'टॅप', parrot: 'पॅरट', banyan: 'बॅनियन',
    ambulance: 'ॲम्ब्युलन्स', ant: 'ॲंट', crab: 'क्रॅब', mango: 'मँगो', rabbit: 'रॅबिट', van: 'व्हॅन', sketchfab: 'स्केचफॅब',
    camel: 'कॅमल', flag: 'फ्लॅग',
    ran: 'रॅन', sat: 'सॅट', had: 'हॅड',
    jack: 'जॅक',
    mat: 'मॅट', can: 'कॅन', clap: 'क्लॅप', bag: 'बॅग', an: 'ॲन',
  },
  or: {
    apple: 'ଆପଲ', banana: 'ବନାନା', cat: 'କ୍ୟାଟ', dog: 'ଡଗ', elephant: 'ଏଲିଫାଣ୍ଟ', fish: 'ଫିସ', goat: 'ଗୋଟ', hen: 'ହେନ',
    ice: 'ଆଇସ', cream: 'କ୍ରିମ', jeep: 'ଜିପ', kite: 'କାଇଟ', lion: 'ଲାୟନ', monkey: 'ମଙ୍କି', nest: 'ନେଷ୍ଟ', orange: 'ଅରେଞ୍ଜ',
    parrot: 'ପ୍ୟାରଟ', queen: 'କୁଇନ', rocket: 'ରକେଟ', sun: 'ସନ', tiger: 'ଟାଇଗର', umbrella: 'ଅମ୍ବ୍ରେଲା', violin: 'ଭାୟୋଲିନ',
    watermelon: 'ୱାଟରମେଲନ', xylophone: 'ଜାଇଲୋଫୋନ', yarn: 'ୟାର୍ନ', zebra: 'ଜେବ୍ରା', bus: 'ବସ', cup: 'କପ', go: 'ଗୋ',
    in: 'ଇନ', no: 'ନୋ', on: 'ଅନ', up: 'ଅପ', we: 'ୱି', the: 'ଦ', moo: 'ହମ୍ବା', bleat: 'ମେଁ ମେଁ', neigh: 'ହିଁ ହିଁ', cluck: 'କକ୍ କକ୍',
    // The letter beach. Written without a native speaker, like the rest of this table.
    ambulance: 'ଆମ୍ବୁଲାନ୍ସ', ant: 'ଆଣ୍ଟ', bear: 'ବେୟାର', butterfly: 'ବଟରଫ୍ଲାଏ', car: 'କାର', crab: 'କ୍ରାବ', crow: 'କ୍ରୋ',
    dolphin: 'ଡଲଫିନ', duck: 'ଡକ', eagle: 'ଇଗଲ', egg: 'ଏଗ', engine: 'ଇଞ୍ଜିନ', fire: 'ଫାୟାର', fox: 'ଫକ୍ସ',
    giraffe: 'ଜିରାଫ', grasshopper: 'ଗ୍ରାସହପର', helicopter: 'ହେଲିକପ୍ଟର', horse: 'ହର୍ସ', igloo: 'ଇଗ୍ଲୁ',
    insect: 'ଇନସେକ୍ଟ', kangaroo: 'କଙ୍ଗାରୁ', lemon: 'ଲେମନ', lotus: 'ଲୋଟସ', mango: 'ମ୍ୟାଙ୍ଗୋ', nurse: 'ନର୍ସ',
    onion: 'ଅନିଅନ', owl: 'ଆଉଲ', police: 'ପୋଲିସ', pumpkin: 'ପମ୍ପକିନ', rabbit: 'ରାବିଟ', rhino: 'ରାଇନୋ', sheep: 'ସିପ',
    ship: 'ସିପ', starfish: 'ଷ୍ଟାରଫିସ', tomato: 'ଟମାଟୋ', turtle: 'ଟର୍ଟଲ', van: 'ଭ୍ୟାନ', whale: 'ହ୍ୱେଲ', yak: 'ୟାକ',
    zebu: 'ଜେବୁ', zero: 'ଜିରୋ', tripo: 'ଟ୍ରିପୋ', meshy: 'ମେସି', sketchfab: 'ସ୍କେଚଫାବ',
    // Rhymes, said in English inside an Odia line.
    twinkle: 'ଟ୍ୱିଙ୍କଲ', little: 'ଲିଟିଲ', star: 'ଷ୍ଟାର', how: 'ହାଉ', wonder: 'ୱଣ୍ଡର', what: 'ୱାଟ', you: 'ୟୁ', are: 'ଆର',
    above: 'ଏବଭ', world: 'ୱାର୍ଲ୍ଡ', so: 'ସୋ', high: 'ହାଇ', like: 'ଲାଇକ', diamond: 'ଡାଇମଣ୍ଡ', sky: 'ସ୍କାଇ',
    baa: 'ବା', black: 'ବ୍ଲାକ', have: 'ହାଭ', any: 'ଏନି', wool: 'ୱୁଲ', yes: 'ୟେସ', sir: 'ସର', three: 'ଥ୍ରୀ', bags: 'ବ୍ୟାଗ୍ସ',
    full: 'ଫୁଲ', one: 'ୱନ', for: 'ଫର', master: 'ମାଷ୍ଟର', dame: 'ଡେମ', and: 'ଆଣ୍ଡ', boy: 'ବୟ', who: 'ହୁ', lives: 'ଲିଭ୍ସ',
    down: 'ଡାଉନ', lane: 'ଲେନ', rain: 'ରେନ', go: 'ଗୋ', away: 'ଅୱେ', come: 'କମ', again: 'ଅଗେନ', another: 'ଅନଦର', day: 'ଡେ',
    johnny: 'ଜନି', wants: 'ୱାଣ୍ଟ୍ସ', to: 'ଟୁ', play: 'ପ୍ଲେ',
    row: 'ରୋ', your: 'ୟୋର', boat: 'ବୋଟ', gently: 'ଜେଣ୍ଟଲି', stream: 'ଷ୍ଟ୍ରିମ', merrily: 'ମେରିଲି', life: 'ଲାଇଫ', is: 'ଇଜ',
    but: 'ବଟ', dream: 'ଡ୍ରିମ', hickory: 'ହିକରି', dickory: 'ଡିକରି', dock: 'ଡକ', mouse: 'ମାଉସ', ran: 'ରାନ', clock: 'କ୍ଲକ',
    struck: 'ଷ୍ଟ୍ରକ', humpty: 'ହମ୍ପଟି', dumpty: 'ଡମ୍ପଟି', sat: 'ସାଟ', wall: 'ୱାଲ', had: 'ହାଡ', great: 'ଗ୍ରେଟ', fall: 'ଫଲ',
    all: 'ଅଲ', kings: 'କିଙ୍ଗସ', horses: 'ହର୍ସେସ', men: 'ମେନ', could: 'କୁଡ', not: 'ନଟ', put: 'ପୁଟ', together: 'ଟୁଗେଦର',
    jack: 'ଜାକ', jill: 'ଜିଲ', went: 'ୱେଣ୍ଟ', hill: 'ହିଲ', fetch: 'ଫେଚ', pail: 'ପେଲ', of: 'ଅଫ', water: 'ୱାଟର', fell: 'ଫେଲ',
    broke: 'ବ୍ରୋକ', his: 'ହିଜ', crown: 'କ୍ରାଉନ', came: 'କେମ', tumbling: 'ଟମ୍ବଲିଂ', after: 'ଆଫ୍ଟର',
    // Sight words and "A and An".
    ball: 'ବଲ', red: 'ରେଡ', mat: 'ମ୍ୟାଟ', runs: 'ରନ୍ସ', can: 'କ୍ୟାନ', jump: 'ଜମ୍ପ', see: 'ସି', clap: 'କ୍ଲାପ',
    school: 'ସ୍କୁଲ', my: 'ମାଇ', bag: 'ବ୍ୟାଗ', bench: 'ବେଞ୍ଚ', wave: 'ୱେଭ', it: 'ଇଟ', fly: 'ଫ୍ଲାଇ', an: 'ଆନ',
    // Blends and simple sentences.
    bluh: 'ବ୍ଲ', kruh: 'କ୍ର', fluh: 'ଫ୍ଲ', fruh: 'ଫ୍ର', gruh: 'ଗ୍ର', pluh: 'ପ୍ଲ', snuh: 'ସ୍ନ', stuh: 'ଷ୍ଟ', truh: 'ଟ୍ର',
    block: 'ବ୍ଲକ', flag: 'ଫ୍ଲାଗ', frog: 'ଫ୍ରଗ', grapes: 'ଗ୍ରେପ୍ସ', plate: 'ପ୍ଲେଟ', snake: 'ସ୍ନେକ', stone: 'ଷ୍ଟୋନ', train: 'ଟ୍ରେନ',
    sits: 'ସିଟ୍ସ', bird: 'ବାର୍ଡ', hot: 'ହଟ', camel: 'କ୍ୟାମେଲ', walks: 'ୱାକ୍ସ',
    a: 'ଆ', buh: 'ବ', kuh: 'କ', duh: 'ଡ', eh: 'ଏ', fuh: 'ଫ', guh: 'ଗ', huh: 'ହ', ih: 'ଇ', juh: 'ଜ', luh: 'ଲ', muh: 'ମ',
    nuh: 'ନ', oh: 'ଅ', puh: 'ପ', kwuh: 'କ୍ୱ', ruh: 'ର', sss: 'ସ', tuh: 'ଟ', uh: 'ଅ', vuh: 'ଭ', wuh: 'ୱ', ks: 'କ୍ସ', yuh: 'ୟ', zuh: 'ଜ',
  },
};
