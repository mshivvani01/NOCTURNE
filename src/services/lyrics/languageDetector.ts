import { francAll } from 'franc-min';
import type { LyricsKind } from '../../types/lyrics';

export type LyricsLanguageClass = 'english' | 'non-english' | 'mixed' | 'instrumental' | 'unknown';

export interface SectionValidation {
  index: number;
  classification: LyricsLanguageClass;
  englishLines: number;
  nonEnglishLines: number;
  neutralLines: number;
  kept: boolean;
}

export interface LanguageDetectionResult {
  classification: LyricsLanguageClass;
  confidence: number;
  englishLineCount: number;
  nonEnglishLineCount: number;
  totalLines: number;
  englishWordRatio: number;
  foreignWordRatio: number;
  /** Statistical language code from offline trigram model (e.g. 'eng', 'spa', 'tam', 'und'). */
  statisticalLang?: string;
  /** Section-level validation summary. */
  sections?: SectionValidation[];
  /** Present when classification === 'mixed': filtered text keeping only validated English lines with original timestamps. */
  filteredText?: string;
  reason: string;
}

export const UNSUPPORTED_LANGUAGE_MESSAGE = 'NOCTURNE currently supports English lyrics only.';

const NON_LATIN_SCRIPT =
  /[\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Thai}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Sinhala}\p{Script=Myanmar}\p{Script=Khmer}\p{Script=Lao}\p{Script=Tibetan}\p{Script=Ethiopic}\p{Script=Georgian}\p{Script=Armenian}]/u;

const FOREIGN_DIACRITICS = /[\u00e0-\u00f6\u00f8-\u00ff\u0100-\u017f\u00bf\u00a1]/i;

const INSTRUMENTAL_MARKER =
  /^(\[?\s*(instrumental|music|interlude|solo|break|intro|outro)\s*\]?|[♪♫♩♬\s.\-_*~]+)$/i;

const LRC_TIMESTAMP_PREFIX = /^(\s*(?:\[\d{1,3}:\d{1,2}(?::\d{1,3})?(?:\.\d{1,3})?\])+)/;
const LRC_META_LINE = /^\[[a-zA-Z#]+:[^\]]*\]\s*$/;
const SECTION_HEADER =
  /^\[(?:verse|chorus|bridge|pre-chorus|post-chorus|intro|outro|hook|refrain|instrumental|solo|break)[^\]]*\]\s*$/i;

// Core English vocabulary: function words, contractions, common lyric words, and informal/slang terms.
const ENGLISH_WORDS = new Set([
  'i', 'im', "i'm", 'ive', "i've", 'ill', "i'll", 'id', "i'd", 'me', 'my', 'mine', 'myself',
  'you', 'youre', "you're", 'youve', "you've", 'youll', "you'll", 'youd', "you'd", 'your', 'yours', 'yourself', 'ya', "y'all", 'yall',
  'he', 'hes', "he's", 'him', 'his', 'himself', 'she', 'shes', "she's", 'her', 'hers', 'herself',
  'it', 'its', "it's", 'itself', 'we', 'were', "we're", 'weve', "we've", 'us', 'our', 'ours', 'ourselves',
  'they', 'theyre', "they're", 'theyve', "they've", 'them', 'their', 'theirs', 'themselves',
  'the', 'a', 'an', 'this', 'that', 'these', 'those', 'there', 'here', 'where', 'when', 'why', 'how', 'what', 'which', 'who', 'whom', 'whose',
  'and', 'or', 'but', 'if', 'then', 'else', 'because', 'cause', "'cause", 'cuz', 'while', 'though', 'although', 'until', 'unless', 'since', 'so', 'yet', 'nor',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'from', 'by', 'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'over', 'again', 'out', 'off', 'up', 'down', 'away', 'back', 'around', 'without', 'within', 'against', 'through', 'across', 'behind', 'beside', 'near', 'toward', 'towards',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'done',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  'dont', "don't", 'doesnt', "doesn't", 'didnt', "didn't", 'wont', "won't", 'cant', "can't", 'couldnt', "couldn't", 'shouldnt', "shouldn't", 'wouldnt', "wouldn't", 'isnt', "isn't", 'arent', "aren't", 'wasnt', "wasnt", "wasn't", 'werent', "weren't", 'havent', "haven't", 'hasnt', "hasn't", 'aint', "ain't",
  'thats', "that's", 'whats', "what's", 'theres', "there's", 'heres', "here's", 'lets', "let's", 'whos', "who's", 'hows', "how's",
  'not', 'no', 'yes', 'never', 'always', 'ever', 'just', 'only', 'even', 'still', 'also', 'too', 'very', 'more', 'most', 'much', 'many', 'some', 'any', 'all', 'every', 'each', 'both', 'few', 'none', 'nothing', 'something', 'everything', 'anything', 'someone', 'everyone', 'anyone', 'nobody', 'everybody', 'nowhere', 'somewhere', 'everywhere',
  'now', 'today', 'tonight', 'tomorrow', 'yesterday', 'night', 'day', 'morning', 'evening', 'midnight', 'time', 'times', 'forever', 'moment', 'minute', 'hour', 'year', 'years', 'life', 'world', 'home', 'way', 'place', 'earth', 'heaven',
  'go', 'goes', 'going', 'gone', 'went', 'gonna', 'come', 'comes', 'coming', 'came', 'get', 'gets', 'getting', 'got', 'gotta', 'give', 'gives', 'giving', 'gave', 'given', 'take', 'takes', 'taking', 'took', 'taken', 'make', 'makes', 'making', 'made',
  'know', 'knows', 'knowing', 'knew', 'known', 'think', 'thinks', 'thinking', 'thought', 'see', 'sees', 'seeing', 'saw', 'seen', 'look', 'looks', 'looking', 'looked', 'want', 'wants', 'wanting', 'wanted', 'wanna', 'need', 'needs', 'needed', 'feel', 'feels', 'feeling', 'felt',
  'love', 'loves', 'loving', 'loved', 'like', 'likes', 'liked', 'hate', 'miss', 'wish', 'hope', 'care', 'believe', 'remember', 'forget', 'forgive', 'hold', 'keep', 'kept', 'leave', 'left', 'stay', 'wait', 'waiting', 'run', 'running', 'ran', 'walk', 'walking', 'fall', 'falling', 'fell', 'fly', 'flying', 'stand', 'standing', 'sit', 'sleep', 'wake', 'dream', 'dreams', 'dreaming',
  'say', 'says', 'saying', 'said', 'tell', 'tells', 'telling', 'told', 'talk', 'talking', 'speak', 'call', 'ask', 'hear', 'heard', 'listen', 'sing', 'singing', 'song', 'play', 'playing', 'dance', 'dancing', 'cry', 'crying', 'laugh', 'smile', 'breathe', 'die', 'live', 'living', 'try', 'trying', 'tried', 'tryna', 'finna',
  'turn', 'turning', 'turned', 'stop', 'start', 'break', 'breaking', 'broke', 'burn', 'burning', 'shine', 'shining', 'fade', 'fading', 'save', 'lose', 'lost', 'find', 'found', 'show', 'hide', 'bring', 'carry', 'catch', 'chase', 'follow', 'move', 'touch', 'kiss', 'pull', 'push', 'open', 'close', 'watch', 'reach', 'drive', 'ride', 'burn', 'glow',
  'good', 'bad', 'best', 'better', 'worst', 'new', 'old', 'young', 'long', 'short', 'high', 'low', 'big', 'small', 'little', 'great', 'true', 'real', 'right', 'wrong', 'hard', 'easy', 'fast', 'slow', 'dark', 'light', 'bright', 'cold', 'hot', 'warm', 'sweet', 'deep', 'alone', 'together', 'free', 'broken', 'alive', 'dead', 'same', 'different', 'last', 'first', 'next', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'hundred', 'thousand', 'million',
  'heart', 'soul', 'mind', 'head', 'eyes', 'face', 'hand', 'hands', 'arms', 'lips', 'voice', 'tears', 'pain', 'fear', 'fire', 'rain', 'sky', 'sun', 'moon', 'star', 'stars', 'shadow', 'shadows', 'road', 'street', 'city', 'door', 'room', 'bed', 'glass', 'water', 'wind', 'blood', 'gold', 'silver', 'black', 'white', 'blue', 'red', 'green', 'ocean', 'sea', 'river', 'mountain', 'silence', 'sound', 'music', 'beat', 'rhythm', 'memory', 'memories', 'story', 'truth', 'lie', 'lies',
  'man', 'woman', 'boy', 'girl', 'baby', 'babe', 'friend', 'friends', 'people', 'god', 'angel', 'king', 'queen', 'child', 'children', 'mother', 'father', 'brother', 'sister',
  'yeah', 'yea', 'yep', 'nah', 'nope', 'oh', 'ooh', 'uh', 'huh', 'hey', 'hi', 'hello', 'bye', 'goodbye', 'please', 'thank', 'thanks', 'sorry', 'well', 'okay', 'ok',
  'bro', 'bruh', 'homie', 'fam', 'vibe', 'vibes', 'chill', 'lit', 'dope', 'lowkey', 'highkey', 'flex', 'drip', 'savage', 'swag', 'kinda', 'sorta', 'outta', 'boutta', 'imma', 'nothin', 'somethin', 'lovin', 'feelin', 'runnin', 'comin', 'goin', 'doin', 'makin', 'takin', 'lookin', 'waitin', 'thinkin', 'walkin', 'talkin',
  'café', 'cafe', 'naive', 'fiance', 'fiancee', 'resume', 'cliche', 'deja', 'solo',
  'dares', 'dared', 'daring', 'sores', 'sorely', 'merely', 'grander', 'grandest',
  'hums', 'hummed', 'humming', 'sins', 'sinned', 'eras', 'vans',
  'cons', 'sims',
  'hall', 'walk', 'mile', 'feet', 'melody', 'tune', 'shadow', 'whisper', 'rules', 'pond', 'artist',
]);

// Neutral vocalizations: do not prove English on their own, nor foreign.
const NEUTRAL_VOCALIZATIONS = new Set([
  'oh', 'ooh', 'oooh', 'ah', 'ahh', 'la', 'na', 'da', 'hm', 'hmm', 'mm', 'mmm',
  'hey', 'yeah', 'yea', 'uh', 'uhh', 'woah', 'whoa', 'ayy', 'ay', 'sha', 'ba', 'doo', 'bop', 'boom',
]);

// High-signal non-English Latin-script & romanized markers.
// Carefully excludes standard English words (e.g. "will", "die", "son", "solo", "yo", "male", "pal", "din")
// so English lyrics are never penalized by homographs.
const STRONG_FOREIGN_LATIN_MARKERS = new Set([
  // Spanish
  'que', 'los', 'las', 'por', 'como', 'pero', 'amor', 'corazon', 'quiero', 'eres', 'estoy',
  'cuando', 'siempre', 'noche', 'vida', 'todo', 'nada', 'eso', 'esta', 'muy', 'ella', 
  'tiene', 'quieres', 'puedo', 'siento', 'una', 'unos', 'unas', 'donde', 'quien', 'nunca', 'beso',
  'ojos', 'alma', 'cielo', 'fuego', 'luna', 'contigo', 'conmigo', 'bailar', 'baila', 'canta', 'llorar',
  'sueno', 'deseo', 'verdad', 'mentira', 'tiempo', 'mundo', 'camino', 'juntos', 'lejos', 'cerca', 'aqui',
  'ahora', 'luego', 'tengo', 'tienes', 'quiereme', 'dime', 'vamos', 'mira', 'siente', 'eres', 'soy',
  // French
  'je', 'il', 'elle', 'nous', 'vous', 'ils', 'les', 'des', 'dans', 'pour', 'qui', 'avec', 
  'mes', 'tes', 'ses', 'cette', 'tout', 'mais', 'suis', 'aime', 'coeur', 'nuit', 'toujours', 'jamais', 'rien',
  'moi', 'toi', 'etre', 'avoir', 'faire', 'chez', 'sans', 'sous', 'triste', 'monde', 'rever', 'veux', 'peux',
  'sais', 'vais', 'vois', 'temps', 'jour', 'vie', 'mort', 'ciel', 'terre', 'mer', 'soleil', 'lune', 'etoile',
  'amour', 'chanson', 'parler', 'chanter', 'danser', 'pleurer', 'oublier', 'attendre', 'ensemble', 'pourquoi',
  'parce', 'quand', 'comme', 'aussi', 'beaucoup', 'petit', 'doux', 'douce',
  // Portuguese
  'voce', 'nao', 'uma', 'meu', 'minha', 'seu', 'sua', 'teu', 'coracao', 'noite', 'tudo', 'muito',
  'agora', 'fazer', 'saudade', 'beijo', 'olhos', 'quero', 'sinto', 'paixao', 'vida', 'tempo', 'mundo',
  'amanha', 'ontem', 'hoje', 'sempre', 'nunca', 'ninguem', 'alguem', 'comigo', 'contigo', 'ficar', 'amar',
  // German
  'ich', 'wir', 'ihr', 'und', 'der', 'das', 'ein', 'eine', 'nicht', 'ist', 'sind', 'mit', 'auf',
  'fur', 'von', 'zu', 'mein', 'dein', 'sein', 'liebe', 'herz', 'nacht', 'immer', 'nie', 'alles', 'nichts',
  'wenn', 'aber', 'auch', 'noch', 'schon', 'dich', 'mich', 'euch', 'weil', 'doch', 'kann', 'heute', 'morgen',
  'welt', 'leben', 'traum', 'traume', 'sterne', 'himmel', 'sonne', 'mond', 'allein', 'zusammen', 'warum',
  // Italian
  'lui', 'lei', 'noi', 'voi', 'che', 'non', 'mio', 'mia', 'tuo', 'tua', 'amore', 'cuore',
  'notte', 'tutto', 'niente', 'sono', 'voglio', 'piu', 'cosi', 'senza', 'occhi', 'bacio', 'sempre',
  'vita', 'tempo', 'mondo', 'cielo', 'stelle', 'sole', 'luna', 'sogno', 'insieme', 'perche', 'quando', 'dove',
  // Romanized Hindi / Urdu
  'hai', 'hain', 'hoon', 'mein', 'tum', 'aap', 'woh', 'yeh', 'kya', 'kyun', 'kaise',
  'kab', 'kahan', 'aur', 'nahi', 'nahin', 'dil', 'pyar', 'pyaar', 'ishq', 'mohabbat', 'zindagi', 'raat',
  'tera', 'meri', 'tere', 'teri', 'mera', 'apna', 'sapna', 'khuda', 'jaana', 'jaan', 'sanam', 'rabba',
  'duniya', 'aankhon', 'saath', 'bina', 'liye', 'hua', 'hui', 'raha', 'rahi', 'karo', 'kuch', 'intezaar',
  'dhadkan', 'saanson', 'tumhe', 'tumse', 'mujhe', 'mujhse', 'tujhe', 'tujhse', 'humse', 'humein', 'aapse',
  'chahat', 'bewafa', 'deewana', 'khushi', 'gham', 'aansu', 'hasna', 'rona', 'jeena', 'marna', 'aaj', 'abhi',
  'yahan', 'wahan', 'kuchh', 'bhool', 'yaad', 'chaand', 'taare', 'subah', 'shaam', 'baarish', 'hawa',
  'saagar', 'nazar', 'khwab', 'armaan', 'rooh', 'kasam', 'wada', 'sajna', 'piya', 'saajan', 'chupke',
  'dheere', 'lagta', 'lagti', 'jaane', 'maane', 'pehle', 'paas', 'khamoshi', 'tanhai', 'junoon',
  // Romanized Tamil
  'naan', 'avan', 'aval', 'athu', 'ithu', 'enna', 'eppadi', 'enge', 'yaar', 'unnai', 'ennai',
  'unakku', 'enakku', 'kaadhal', 'kadhal', 'kadhale', 'anbe', 'uyire', 'uyir', 'kannae', 'nenjam', 'manasu',
  'maname', 'vaazhkai', 'iravu', 'pagal', 'vaa', 'sollu', 'paaru', 'illai', 'illa', 'aanaal', 'pothum',
  'podhum', 'vendam', 'romba', 'konjam', 'nalla', 'kanna', 'thevai', 'thozha', 'machan', 'machaan', 'azhagi',
  'azhagu', 'mazhai', 'kaatru', 'nilavu', 'sorgam', 'ithayam', 'poovae', 'poove', 'kanmani', 'marakkadhe',
  'varuvaai', 'irundha', 'kooda', 'ennaikum', 'ingae', 'angae', 'vaanga', 'ponga', 'theriyum', 'theriyala',
  'pidikkum', 'pidikkala', 'vaanam', 'boomi', 'kaalam', 'neram', 'kanavu', 'sirippu', 'thanimai', 'thunai',
  'veedu', 'paattu', 'isai', 'kuyil', 'malar', 'penne', 'ponne', 'chellam', 'thangam', 'nanba', 'nanban',
  'vaazhga', 'vanakkam', 'nandri', 'kadavul', 'saami', 'deivam', 'vazhi', 'munbe', 'pogadhe', 'thalli',
  // Romanized Telugu
  'nenu', 'nuvvu', 'meeru', 'tanu', 'adi', 'idi', 'enti', 'ela', 'ekkada', 'evaru', 'ninnu', 'naku',
  'neeku', 'prema', 'hrudayam', 'jeevitam', 'raatri', 'pagalu', 'cheppu', 'choodu', 'ledu', 'kaadu',
  'kaani', 'chaala', 'konchem', 'manchi', 'kaavali', 'vaana', 'gaali', 'vennela', 'swargam', 'puvvu',
  'chiru', 'navvu', 'kallu', 'kalalu', 'paata', 'sangeetam', 'mitrama', 'sneham', 'anandam', 'badha',
  'kanniru', 'eppudu', 'ikkada', 'akkada', 'telugu', 'priya', 'priyatama',
  // Romanized Malayalam
  'njan', 'enthu', 'engane', 'evide', 'aaru', 'ninne', 'enne', 'ninakku', 'enikku', 'pranayam', 'hridayam',
  'manassu', 'jeevitham', 'raathri', 'pakal', 'parayu', 'nokku', 'alla', 'pakshe', 'valare', 'kurachu',
  'venam', 'mazha', 'kaattu', 'nilaavu', 'poovu', 'chirichu', 'kannu', 'swapnam', 'sangeetham', 'koottukaran',
  'santhosham', 'dukham', 'kannuneer', 'ippo', 'eppo', 'ivide', 'avide', 'mathram', 'innale', 'naale',
  // Romanized Kannada
  'naanu', 'neenu', 'avanu', 'avalu', 'adu', 'idu', 'enu', 'hege', 'elli', 'yaaru', 'nanna', 'ninage',
  'nanage', 'preethi', 'hrudaya', 'jeevana', 'hagalu', 'helu', 'nodu', 'aadare', 'tumba', 'swalpa',
  'olleya', 'beku', 'beladingalu', 'swarga', 'hoovu', 'nagu', 'kanasu', 'haadu', 'sangeetha', 'geleya',
  'sneha', 'khushi', 'kanneeru', 'eega', 'yaavaga', 'illi', 'alli', 'kannada', 'cheluve', 'olavu',
  // Romanized Korean
  'sarang', 'saranghae', 'saranghaeyo', 'naneun', 'neoneun', 'geu', 'igeo', 'jigeum', 'oneul',
  'nae', 'neol', 'neoreul', 'naega', 'niga', 'isseo', 'eopseo', 'gajima', 'hajima', 'mianhae', 'gomawo',
  'bogo', 'sipeo', 'johahae', 'areumdawo', 'nunmul', 'gaseum', 'byeol', 'ggum', 'kkum', 'ireohke',
  'wae', 'mwo', 'eodi', 'eonje', 'aniya', 'geureohge', 'jinjja', 'daebak', 'oppa', 'unnie', 'hyung',
  'noona', 'chingu', 'annyeong', 'yeongwonhi', 'saranghanda', 'gwaenchana', 'meolli',
  // Romanized Japanese
  'watashi', 'boku', 'kimi', 'anata', 'kare', 'kanojo', 'kore', 'doko', 'itsu', 'nani',
  'nande', 'doushite', 'kono', 'sono', 'suki', 'daisuki', 'aishiteru', 'kokoro', 'yume', 'sora', 'yoru',
  'hikari', 'namida', 'ashita', 'kinou', 'zutto', 'kitto', 'motto', 'hontou', 'arigatou',
  'gomen', 'sayonara', 'kawaii', 'sekai', 'mirai', 'kaze', 'hana', 'tsuki', 'hoshi', 'kanashii',
  // Indonesian / Malay / Tagalog
  'aku', 'kamu', 'cinta', 'kasih', 'rindu', 'hati', 'malam', 'tidur', 'sayang', 'jangan', 'bisa', 'tidak',
  'mahal', 'kita', 'ikaw', 'ako', 'sinta', 'araw', 'gabi', 'buhay', 'walang', 
]);


// Words that are strong foreign markers in non-English contexts but collide with valid English words
// (e.g. "dare", "sore", "mere", "grand", "hum", "per", "sin", "era", "encore").
// These only count as foreign when corroborated by unambiguous foreign evidence in the line or section.
const CONTEXTUAL_FOREIGN_MARKERS = new Set([
  'dare', 'sore', 'mere', 'grand', 'hum', 'bam', 'sin', 'era', 'van', 'encore', 'belle', 'beau',
  'par', 'per', 'con', 'koi', 'hindi', 'ima', 'nee', 'sim', 'del', 'nos', 'sus', 'mas', 'para',
  'pas', 'mon', 'du', 'io', 'mai', 'tha', 'thi', 'baa', 'uri', 'umi', 'puso', 'ven', 'sola',
]);

// Romanized Indian suffix/phonotactic patterns that strongly indicate non-English words
// (only checked on words NOT in ENGLISH_WORDS).
const ROMANIZED_INDIC_SUFFIX = /(?:kkum|kkala|aadhe|adhe|irukku|irundha|poga|vaanga|ponga|thaan|dhaan|kooda|namma|enga|unga|aayiram|uyire|kaadhal|hruday|pranay|sangeet|mohabb|zindag|dhadkan|intezaar|bewafa)$/i;

function stripLineFormatting(line: string): string {
  return line
    .replace(/^\s*(?:\[\d{1,3}:\d{1,2}(?::\d{1,3})?(?:\.\d{1,3})?\])+/g, '')
    .replace(/<\d{1,3}:\d{1,2}(?::\d{1,3})?(?:\.\d{1,3})?>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseLineTimestampMs(line: string): number | null {
  const m = /^\s*\[(\d{1,3}):(\d{1,2})(?:\.(\d{1,3}))?\]/.exec(line);
  if (!m) return null;
  const mins = Number(m[1]);
  const secs = Number(m[2]);
  const frac = m[3] ? Number(m[3].padEnd(3, '0').slice(0, 3)) : 0;
  if (!Number.isFinite(mins) || !Number.isFinite(secs) || !Number.isFinite(frac)) return null;
  return (mins * 60 + secs) * 1000 + frac;
}

function tokenizeLatin(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .split(/[^a-z']+/i)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

function isEnglishMorphology(word: string): boolean {
  if (ENGLISH_WORDS.has(word)) return true;
  if (word.includes("'") && /^(?:[a-z]+'(?:s|t|re|ve|ll|d|m)|[a-z]+n't)$/.test(word)) return true;
  if (word.length >= 5 && /(?:ing|tion|sion|ness|ment|able|ible|ight|ould|ough|less|ful|ship)$/.test(word)) return true;
  return false;
}

interface LineAnalysis {
  index: number;
  raw: string;
  clean: string;
  hasTimestamp: boolean;
  timestampMs: number | null;
  isMeta: boolean;
  isSectionHeader: boolean;
  isBlank: boolean;
  label: 'english' | 'non-english' | 'neutral' | 'ambiguous' | 'empty';
  englishCount: number;
  foreignCount: number;
  neutralCount: number;
  totalWords: number;
  hasNonLatin: boolean;
}

function statisticalCheck(text: string): { lang: string; isStrongNonEnglish: boolean; isEnglish: boolean } {
  const cleaned = text.trim();
  if (cleaned.length < 22) return { lang: 'und', isStrongNonEnglish: false, isEnglish: false };
  try {
    const ranked = francAll(cleaned, { minLength: 10 });
    if (!ranked || ranked.length === 0) return { lang: 'und', isStrongNonEnglish: false, isEnglish: false };
    const [topLang, topScore] = ranked[0];
    if (topLang === 'und') return { lang: 'und', isStrongNonEnglish: false, isEnglish: false };
    const engEntry = ranked.find(([code]) => code === 'eng');
    const engScore = engEntry ? engEntry[1] : 0;
    if (topLang === 'eng') {
      return { lang: 'eng', isStrongNonEnglish: false, isEnglish: topScore >= 0.75 };
    }
    // Strong non-English if top language beats English by a clear margin and has high score
    const isStrongNonEnglish = topScore >= 0.86 && topScore - engScore >= 0.14;
    return { lang: topLang, isStrongNonEnglish, isEnglish: false };
  } catch {
    return { lang: 'und', isStrongNonEnglish: false, isEnglish: false };
  }
}

function analyzeLine(raw: string, index: number): LineAnalysis {
  const trimmed = raw.trim();
  const isMeta = LRC_META_LINE.test(trimmed);
  const isSectionHeader = SECTION_HEADER.test(trimmed);
  const isBlank = trimmed.length === 0;
  if (isBlank || isMeta || isSectionHeader) {
    return {
      index,
      raw,
      clean: '',
      hasTimestamp: false,
      timestampMs: null,
      isMeta,
      isSectionHeader,
      isBlank,
      label: 'empty',
      englishCount: 0,
      foreignCount: 0,
      neutralCount: 0,
      totalWords: 0,
      hasNonLatin: false,
    };
  }

  const hasTimestamp = LRC_TIMESTAMP_PREFIX.test(trimmed);
  const timestampMs = parseLineTimestampMs(trimmed);
  const clean = stripLineFormatting(trimmed);
  if (!clean || INSTRUMENTAL_MARKER.test(clean)) {
    return {
      index,
      raw,
      clean: '',
      hasTimestamp,
      timestampMs,
      isMeta: false,
      isSectionHeader: false,
      isBlank: false,
      label: 'empty',
      englishCount: 0,
      foreignCount: 0,
      neutralCount: 0,
      totalWords: 0,
      hasNonLatin: false,
    };
  }

  // Stage 1: Unicode script identification (even a single non-Latin character flags the line as non-English).
  if (NON_LATIN_SCRIPT.test(clean)) {
    const tokens = clean.split(/\s+/).filter(Boolean);
    return {
      index,
      raw,
      clean,
      hasTimestamp,
      timestampMs,
      isMeta: false,
      isSectionHeader: false,
      isBlank: false,
      label: 'non-english',
      englishCount: 0,
      foreignCount: Math.max(1, tokens.length),
      neutralCount: 0,
      totalWords: Math.max(1, tokens.length),
      hasNonLatin: true,
    };
  }

  const words = tokenizeLatin(clean);
  if (words.length === 0) {
    return {
      index,
      raw,
      clean,
      hasTimestamp,
      timestampMs,
      isMeta: false,
      isSectionHeader: false,
      isBlank: false,
      label: 'empty',
      englishCount: 0,
      foreignCount: 0,
      neutralCount: 0,
      totalWords: 0,
      hasNonLatin: false,
    };
  }

  let englishCount = 0;
  let foreignCount = 0;
  let contextualForeignCount = 0;
  let neutralCount = 0;
  const hasForeignDiacritic = FOREIGN_DIACRITICS.test(clean);

  for (const w of words) {
    if (STRONG_FOREIGN_LATIN_MARKERS.has(w)) {
      foreignCount++;
    } else if (CONTEXTUAL_FOREIGN_MARKERS.has(w)) {
      contextualForeignCount++;
      if (isEnglishMorphology(w)) englishCount++;
    } else if (NEUTRAL_VOCALIZATIONS.has(w)) {
      neutralCount++;
    } else if (isEnglishMorphology(w)) {
      englishCount++;
    } else if (ROMANIZED_INDIC_SUFFIX.test(w)) {
      foreignCount++;
    }
  }

  // Only promote contextual foreign words to foreignCount if corroborated by unambiguous foreign evidence
  if (
    contextualForeignCount > 0 &&
    (foreignCount > 0 || hasForeignDiacritic || (contextualForeignCount >= 2 && englishCount <= contextualForeignCount))
  ) {
    foreignCount += contextualForeignCount;
  }

  if (hasForeignDiacritic && englishCount < words.length * 0.6) {
    foreignCount = Math.max(foreignCount, 1);
  }

  // Stage 2: Statistical trigram check on long-enough Latin lines
  const stat = statisticalCheck(clean);

  // Strict intra-line policy: any clear foreign signal or statistical non-English line is flagged non-english
  let label: LineAnalysis['label'] = 'ambiguous';
  if (foreignCount >= 1 && (foreignCount >= englishCount || foreignCount >= 2 || hasForeignDiacritic)) {
    label = 'non-english';
  } else if (foreignCount >= 1 && englishCount > 0) {
    // Mixed phrase inside a single line (e.g. "Dance with me mi amor", "I miss you ennai marakkadhe")
    // Suppress the line so foreign phrases are never rendered.
    label = 'non-english';
  } else if (stat.isStrongNonEnglish && englishCount < words.length * 0.5) {
    label = 'non-english';
  } else if (neutralCount === words.length) {
    label = 'neutral';
  } else if (englishCount > 0 && foreignCount === 0 && (englishCount >= 2 || englishCount / words.length >= 0.4 || stat.isEnglish)) {
    label = 'english';
  } else if (englishCount === 1 && words.length <= 2 && foreignCount === 0) {
    // Short 1-2 word English line like "Goodbye" or "Wait"
    label = 'english';
  } else if (stat.isEnglish && foreignCount === 0) {
    label = 'english';
  }

  return {
    index,
    raw,
    clean,
    hasTimestamp,
    timestampMs,
    isMeta: false,
    isSectionHeader: false,
    isBlank: false,
    label,
    englishCount,
    foreignCount,
    neutralCount,
    totalWords: words.length,
    hasNonLatin: false,
  };
}

interface SectionGroup {
  index: number;
  lines: LineAnalysis[];
}

function groupIntoSections(analyzed: LineAnalysis[]): SectionGroup[] {
  const sections: SectionGroup[] = [];
  let current: LineAnalysis[] = [];
  let lastTs: number | null = null;

  const flush = (): void => {
    if (current.length > 0) {
      sections.push({ index: sections.length, lines: current });
      current = [];
    }
  };

  for (const line of analyzed) {
    if (line.isBlank || line.isSectionHeader) {
      flush();
      lastTs = null;
      continue;
    }
    if (line.isMeta || line.label === 'empty') continue;
    if (lastTs !== null && line.timestampMs !== null && line.timestampMs - lastTs >= 8000) {
      flush();
    }
    current.push(line);
    if (line.timestampMs !== null) lastTs = line.timestampMs;
  }
  flush();
  return sections;
}

/**
 * Multi-stage offline English-only lyrics classifier & mixed-language section filter.
 *
 * Stages:
 *  1. Unicode script identification (rejects/suppresses any non-Latin script).
 *  2. Line-level & intra-line validation (lexical + morphological + romanized Indic/CJK + diacritics + trigram stats).
 *  3. Surrounding-context validation for neutral vocalizations & short lines.
 *  4. Independent section-level classification (prevents song-level majority from bypassing foreign sections).
 *  5. Full-song statistical + structural classification with conservative rejection of ambiguous text.
 */
export function detectLyricsLanguage(
  text: string,
  _kind: LyricsKind = 'lrc',
  opts: { instrumental?: boolean } = {},
): LanguageDetectionResult {
  if (opts.instrumental) {
    return {
      classification: 'instrumental',
      confidence: 1,
      englishLineCount: 0,
      nonEnglishLineCount: 0,
      totalLines: 0,
      englishWordRatio: 0,
      foreignWordRatio: 0,
      reason: 'Provider marked track as instrumental.',
    };
  }
  if (typeof text !== 'string' || !text.trim()) {
    return {
      classification: 'unknown',
      confidence: 0,
      englishLineCount: 0,
      nonEnglishLineCount: 0,
      totalLines: 0,
      englishWordRatio: 0,
      foreignWordRatio: 0,
      reason: 'Empty lyrics.',
    };
  }

  const rawLines = text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const analyzed = rawLines.map((raw, i) => analyzeLine(raw, i));
  const contentLines = analyzed.filter((l) => l.label !== 'empty');

  if (contentLines.length === 0) {
    const hasExplicitInstrumental = rawLines.some((l) => {
      const stripped = l.replace(LRC_TIMESTAMP_PREFIX, '').trim();
      return stripped.length > 0 && INSTRUMENTAL_MARKER.test(stripped);
    });
    return {
      classification: hasExplicitInstrumental ? 'instrumental' : 'unknown',
      confidence: hasExplicitInstrumental ? 0.9 : 0,
      englishLineCount: 0,
      nonEnglishLineCount: 0,
      totalLines: 0,
      englishWordRatio: 0,
      foreignWordRatio: 0,
      reason: hasExplicitInstrumental ? 'Lyrics indicate instrumental track.' : 'No lyric words found.',
    };
  }

  // Stage 3: Contextual validation for neutral & ambiguous lines
  for (let i = 0; i < analyzed.length; i++) {
    const line = analyzed[i];
    if (line.label === 'neutral') {
      const prev = analyzed.slice(Math.max(0, i - 2), i).reverse().find((l) => l.label !== 'empty');
      const next = analyzed.slice(i + 1, Math.min(analyzed.length, i + 3)).find((l) => l.label !== 'empty');
      if (prev?.label === 'non-english' || next?.label === 'non-english') {
        line.label = 'non-english';
      }
    } else if (line.label === 'ambiguous') {
      // Check if statistical model on surrounding context indicates non-English
      const stat = statisticalCheck(line.clean);
      if (stat.isStrongNonEnglish) {
        line.label = 'non-english';
      }
    }
  }

  // Stage 4: Section-level independent validation
  const sections = groupIntoSections(analyzed);
  const sectionValidations: SectionValidation[] = [];
  const suppressedLineIndices = new Set<number>();

  for (const sec of sections) {
    const eng = sec.lines.filter((l) => l.label === 'english').length;
    const nonEng = sec.lines.filter((l) => l.label === 'non-english').length;
    const neu = sec.lines.filter((l) => l.label === 'neutral').length;
    const secText = sec.lines.map((l) => l.clean).join(' ');
    const secStat = statisticalCheck(secText);

    let secClass: LyricsLanguageClass = 'unknown';
    let kept = false;

    if (nonEng > 0 && eng === 0) {
      secClass = 'non-english';
    } else if (nonEng > 0 && eng > 0) {
      secClass = 'mixed';
      kept = true; // individual non-english lines in this section are suppressed below
    } else if (eng > 0 && nonEng === 0) {
      if (secStat.isStrongNonEnglish && eng < sec.lines.length) {
        secClass = 'non-english';
      } else {
        secClass = 'english';
        kept = true;
      }
    } else if (secStat.isStrongNonEnglish) {
      secClass = 'non-english';
    }

    if (!kept) {
      for (const l of sec.lines) suppressedLineIndices.add(l.index);
    } else {
      for (const l of sec.lines) {
        if (l.label === 'non-english' || l.label === 'ambiguous') {
          suppressedLineIndices.add(l.index);
        }
      }
    }

    sectionValidations.push({
      index: sec.index,
      classification: secClass,
      englishLines: eng,
      nonEnglishLines: nonEng,
      neutralLines: neu,
      kept,
    });
  }

  const totalWords = contentLines.reduce((s, l) => s + l.totalWords, 0);
  const totalEnglishWords = contentLines.reduce((s, l) => s + l.englishCount, 0);
  const totalForeignWords = contentLines.reduce((s, l) => s + l.foreignCount, 0);
  const englishLineCount = contentLines.filter((l) => l.label === 'english' && !suppressedLineIndices.has(l.index)).length;
  const nonEnglishLineCount = contentLines.filter((l) => l.label === 'non-english').length;
  const ambiguousLineCount = contentLines.filter((l) => l.label === 'ambiguous').length;

  const englishWordRatio = totalWords > 0 ? totalEnglishWords / totalWords : 0;
  const foreignWordRatio = totalWords > 0 ? totalForeignWords / totalWords : 0;

  const fullCleanText = contentLines.map((l) => l.clean).join('\n');
  const fullStat = statisticalCheck(fullCleanText);
  const hasNonLatin = NON_LATIN_SCRIPT.test(text);

  // Stage 5: Full-song classification (NO majority-language loophole!)
  // Any non-English line (even 1 out of 20) prevents 'english' classification.
  if (nonEnglishLineCount > 0) {
    // Check if there are genuine validated English lines/sections to preserve
    const keptEnglishLines = contentLines.filter((l) => l.label === 'english' && !suppressedLineIndices.has(l.index));
    const keptEnglishWords = keptEnglishLines.reduce((s, l) => s + l.englishCount, 0);

    // Only classify as 'mixed' if there is genuine English content (not just 1 stray word like "baby" in a foreign song)
    if (keptEnglishLines.length >= 2 && keptEnglishWords >= 4) {
      const keptRaw = analyzed
        .filter((l, idx) => {
          if (l.isMeta) return true;
          if (l.label === 'empty' || suppressedLineIndices.has(l.index)) return false;
          if (l.label === 'english') return true;
          if (l.label === 'neutral') {
            const prev = analyzed[idx - 1];
            const next = analyzed[idx + 1];
            return (
              (prev?.label === 'english' && !suppressedLineIndices.has(prev.index)) ||
              (next?.label === 'english' && !suppressedLineIndices.has(next.index))
            );
          }
          return false;
        })
        .map((l) => l.raw);

      return {
        classification: 'mixed',
        confidence: Math.min(0.95, 0.65 + (keptEnglishLines.length / contentLines.length) * 0.3),
        englishLineCount,
        nonEnglishLineCount,
        totalLines: contentLines.length,
        englishWordRatio,
        foreignWordRatio,
        statisticalLang: fullStat.lang,
        sections: sectionValidations,
        filteredText: keptRaw.join('\n'),
        reason: 'Mixed-language lyrics: suppressed non-English lines/sections and preserved English timestamps.',
      };
    }

    return {
      classification: 'non-english',
      confidence: Math.min(1, 0.72 + Math.max(foreignWordRatio, hasNonLatin ? 0.25 : 0) * 0.28),
      englishLineCount,
      nonEnglishLineCount,
      totalLines: contentLines.length,
      englishWordRatio,
      foreignWordRatio,
      statisticalLang: fullStat.lang,
      sections: sectionValidations,
      reason: 'Detected non-English lyrics.',
    };
  }

  // Zero non-English lines detected, but check total words & statistical/ambiguous signals
  if (totalWords < 2 || (totalWords < 4 && !(totalEnglishWords >= 2 && englishWordRatio >= 0.6))) {
    return {
      classification: 'unknown',
      confidence: 0.2,
      englishLineCount,
      nonEnglishLineCount,
      totalLines: contentLines.length,
      englishWordRatio,
      foreignWordRatio,
      statisticalLang: fullStat.lang,
      sections: sectionValidations,
      reason: 'Insufficient lyric text to classify language confidently.',
    };
  }

  if (fullStat.isStrongNonEnglish && englishWordRatio < 0.45) {
    return {
      classification: 'non-english',
      confidence: 0.78,
      englishLineCount,
      nonEnglishLineCount,
      totalLines: contentLines.length,
      englishWordRatio,
      foreignWordRatio,
      statisticalLang: fullStat.lang,
      sections: sectionValidations,
      reason: `Statistical language detector identified non-English (${fullStat.lang}).`,
    };
  }

  if (englishLineCount >= 1 && englishWordRatio >= 0.3 && ambiguousLineCount <= contentLines.length * 0.5) {
    const conf = Math.min(
      1,
      0.6 + englishWordRatio * 0.3 + (fullStat.isEnglish ? 0.1 : 0),
    );
    const hasSuppressedOrAmbiguous = suppressedLineIndices.size > 0 || ambiguousLineCount > 0;
    const filteredText = hasSuppressedOrAmbiguous
      ? analyzed
          .filter((l, idx) => {
            if (l.isMeta) return true;
            if (l.label === 'empty' || suppressedLineIndices.has(l.index) || l.label === 'ambiguous') return false;
            if (l.label === 'english') return true;
            if (l.label === 'neutral') {
              const prev = analyzed[idx - 1];
              const next = analyzed[idx + 1];
              return prev?.label === 'english' || next?.label === 'english';
            }
            return false;
          })
          .map((l) => l.raw)
          .join('\n')
      : undefined;
    return {
      classification: 'english',
      confidence: Math.round(conf * 1000) / 1000,
      englishLineCount,
      nonEnglishLineCount,
      totalLines: contentLines.length,
      englishWordRatio,
      foreignWordRatio,
      statisticalLang: fullStat.lang,
      sections: sectionValidations,
      ...(filteredText !== undefined ? { filteredText } : {}),
      reason: hasSuppressedOrAmbiguous
        ? 'Classified as English with ambiguous lines sanitized.'
        : 'Confidently classified as English lyrics.',
    };
  }

  return {
    classification: 'unknown',
    confidence: 0.3,
    englishLineCount,
    nonEnglishLineCount,
    totalLines: contentLines.length,
    englishWordRatio,
    foreignWordRatio,
    statisticalLang: fullStat.lang,
    sections: sectionValidations,
    reason: 'Language could not be confidently determined.',
  };
}


const DETECT_CACHE_MAX = 128;
const detectMemo = new Map<string, LanguageDetectionResult>();

export function detectLyricsLanguageCached(
  text: string,
  kind: LyricsKind = 'lrc',
  opts: { instrumental?: boolean } = {},
): LanguageDetectionResult {
  if (text.length > 65_536) return detectLyricsLanguage(text, kind, opts);
  const key = `${kind}:${opts.instrumental ? '1' : '0'}:${text}`;
  const hit = detectMemo.get(key);
  if (hit) return hit;
  const res = detectLyricsLanguage(text, kind, opts);
  detectMemo.set(key, res);
  if (detectMemo.size > DETECT_CACHE_MAX) {
    const oldest = detectMemo.keys().next().value;
    if (oldest !== undefined) detectMemo.delete(oldest);
  }
  return res;
}

export type EnglishPolicyResult =
  | { status: 'ready'; text: string; detection: LanguageDetectionResult }
  | { status: 'unsupported-language'; detection: LanguageDetectionResult }
  | { status: 'instrumental'; detection: LanguageDetectionResult }
  | { status: 'ambiguous'; detection: LanguageDetectionResult };

/**
 * V5.0 Centralized English Validation & Sanitization Boundary.
 * Every lyrics source (remote, local, cached, imported) MUST pass through this boundary before reaching the renderer.
 * Never returns unfiltered text when ambiguous or non-English lines were suppressed.
 */
export function enforceEnglishPolicy(
  text: string,
  kind: LyricsKind = 'lrc',
  opts: { englishOnly: boolean; instrumental?: boolean },
): EnglishPolicyResult {
  const detection = detectLyricsLanguageCached(text, kind, { instrumental: opts.instrumental });
  if (opts.instrumental || detection.classification === 'instrumental') {
    return { status: 'instrumental', detection };
  }
  if (!opts.englishOnly) {
    return { status: 'ready', text, detection };
  }
  switch (detection.classification) {
    case 'english': {
      const sanitized = detection.filteredText !== undefined ? detection.filteredText : text;
      if (!sanitized.trim()) return { status: 'ambiguous', detection };
      return { status: 'ready', text: sanitized, detection };
    }
    case 'mixed': {
      const sanitized = detection.filteredText ?? '';
      if (!sanitized.trim()) return { status: 'unsupported-language', detection };
      return { status: 'ready', text: sanitized, detection };
    }
    case 'non-english':
      return { status: 'unsupported-language', detection };
    case 'unknown':
      return { status: 'ambiguous', detection };
  }
}
