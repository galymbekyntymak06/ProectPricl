/**
 * Криптографически стойкая генерация паролей и парольных фраз через Web Crypto API.
 * Используется равномерный выбор без смещения (rejection sampling).
 */

export type RandomSource = (buffer: Uint32Array<ArrayBuffer>) => Uint32Array<ArrayBuffer>;

const defaultRandomSource: RandomSource = (buffer) => {
  globalThis.crypto.getRandomValues(buffer);
  return buffer;
};

/** Возвращает равномерно распределённое целое число в диапазоне [0, max) */
export function secureRandomInt(
  max: number,
  random: RandomSource = defaultRandomSource,
): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
    throw new RangeError('max must be an integer in (0, 2^32]');
  }
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const value = random(buffer)[0];
    if (value < limit) {
      return value % max;
    }
  }
  throw new Error('Random source is not producing usable values');
}

const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/';
const AMBIGUOUS = new Set(['0', 'O', 'o', '1', 'l', 'I', '|']);

export interface PasswordOptions {
  length: number;
  lowercase: boolean;
  uppercase: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export interface GeneratedSecret {
  value: string;
  entropyBits: number;
}

export const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 16,
  lowercase: true,
  uppercase: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: true,
};

function filterSet(chars: string, excludeAmbiguous: boolean): string {
  return excludeAmbiguous ? [...chars].filter((c) => !AMBIGUOUS.has(c)).join('') : chars;
}

function shuffle<T>(items: T[], random: RandomSource): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function generatePassword(
  options: PasswordOptions,
  random: RandomSource = defaultRandomSource,
): GeneratedSecret {
  const groups: string[] = [];
  if (options.lowercase) groups.push(filterSet(LOWER, options.excludeAmbiguous));
  if (options.uppercase) groups.push(filterSet(UPPER, options.excludeAmbiguous));
  if (options.digits) groups.push(filterSet(DIGITS, options.excludeAmbiguous));
  if (options.symbols) groups.push(filterSet(SYMBOLS, options.excludeAmbiguous));
  if (groups.length === 0) {
    groups.push(filterSet(LOWER, options.excludeAmbiguous));
  }

  const length = Math.max(groups.length, Math.min(128, Math.floor(options.length)));
  const alphabet = groups.join('');
  // Гарантируем хотя бы один символ из каждой выбранной группы, затем перемешиваем
  const chars: string[] = groups.map(
    (group) => group[secureRandomInt(group.length, random)],
  );
  while (chars.length < length) {
    chars.push(alphabet[secureRandomInt(alphabet.length, random)]);
  }
  const value = shuffle(chars, random).join('');
  return { value, entropyBits: Math.round(length * Math.log2(alphabet.length)) };
}

export interface PassphraseOptions {
  words: number;
  separator: string;
  capitalize: boolean;
  addNumber: boolean;
}

export const DEFAULT_PASSPHRASE_OPTIONS: PassphraseOptions = {
  words: 6,
  separator: '-',
  capitalize: true,
  addNumber: true,
};

/** Список простых английских слов для парольных фраз (каждое слово ≈ 8,5 бита энтропии) */
export const PASSPHRASE_WORDS: readonly string[] = [
  'acid',
  'acorn',
  'actor',
  'adult',
  'agent',
  'album',
  'alien',
  'alley',
  'amber',
  'anchor',
  'angle',
  'ankle',
  'apple',
  'apron',
  'arena',
  'armor',
  'arrow',
  'atlas',
  'attic',
  'audio',
  'autumn',
  'avocado',
  'bacon',
  'badge',
  'bagel',
  'baker',
  'bamboo',
  'banana',
  'banjo',
  'barn',
  'basil',
  'basket',
  'beach',
  'beacon',
  'beard',
  'beaver',
  'bench',
  'berry',
  'bicycle',
  'bingo',
  'birch',
  'biscuit',
  'blanket',
  'blender',
  'blossom',
  'bonus',
  'border',
  'bottle',
  'boulder',
  'bracket',
  'branch',
  'breeze',
  'brick',
  'bridge',
  'broccoli',
  'bronze',
  'bubble',
  'bucket',
  'buffalo',
  'bundle',
  'butter',
  'button',
  'cabin',
  'cactus',
  'camel',
  'camera',
  'candle',
  'canoe',
  'canyon',
  'carbon',
  'carpet',
  'carrot',
  'castle',
  'cattle',
  'cedar',
  'cello',
  'cement',
  'cereal',
  'chalk',
  'channel',
  'cheese',
  'cherry',
  'chess',
  'chimney',
  'cider',
  'cinema',
  'circus',
  'citizen',
  'clover',
  'cobalt',
  'coconut',
  'comet',
  'compass',
  'copper',
  'coral',
  'cotton',
  'cougar',
  'cousin',
  'coyote',
  'crayon',
  'credit',
  'cricket',
  'crystal',
  'cupboard',
  'curtain',
  'cushion',
  'dagger',
  'daisy',
  'dancer',
  'debris',
  'decade',
  'delta',
  'denim',
  'desert',
  'diamond',
  'diesel',
  'dinner',
  'doctor',
  'dolphin',
  'domino',
  'donkey',
  'dragon',
  'drawer',
  'dream',
  'drum',
  'eagle',
  'easel',
  'echo',
  'eclipse',
  'elbow',
  'elder',
  'empire',
  'engine',
  'envoy',
  'equator',
  'fabric',
  'falcon',
  'fender',
  'ferry',
  'festival',
  'fiddle',
  'figure',
  'filter',
  'finger',
  'flame',
  'flannel',
  'flute',
  'forest',
  'fossil',
  'fountain',
  'fox',
  'galaxy',
  'garden',
  'garlic',
  'gazelle',
  'gecko',
  'giant',
  'ginger',
  'giraffe',
  'glacier',
  'globe',
  'goblet',
  'gopher',
  'gorilla',
  'gospel',
  'granite',
  'grape',
  'gravel',
  'guitar',
  'hammer',
  'harbor',
  'harvest',
  'hazel',
  'helmet',
  'hermit',
  'hockey',
  'honey',
  'horizon',
  'hornet',
  'hotel',
  'hummus',
  'husky',
  'igloo',
  'index',
  'island',
  'ivory',
  'jacket',
  'jaguar',
  'jasmine',
  'jelly',
  'jigsaw',
  'jockey',
  'journal',
  'jungle',
  'kayak',
  'kernel',
  'kettle',
  'kitten',
  'koala',
  'ladder',
  'lagoon',
  'lantern',
  'laptop',
  'lasso',
  'lemon',
  'leopard',
  'lilac',
  'linen',
  'lizard',
  'lobster',
  'locket',
  'lotus',
  'lumber',
  'magnet',
  'mango',
  'maple',
  'marble',
  'market',
  'meadow',
  'melon',
  'mentor',
  'meteor',
  'mirror',
  'mitten',
  'monkey',
  'morning',
  'mosaic',
  'muffin',
  'museum',
  'mustard',
  'napkin',
  'nectar',
  'needle',
  'nickel',
  'noodle',
  'nutmeg',
  'oasis',
  'ocean',
  'olive',
  'onion',
  'opera',
  'orange',
  'orbit',
  'orchid',
  'otter',
  'oxygen',
  'paddle',
  'palace',
  'panda',
  'paper',
  'parrot',
  'pasta',
  'peanut',
  'pebble',
  'pelican',
  'pencil',
  'pepper',
  'piano',
  'pickle',
  'pigeon',
  'pillow',
  'pilot',
  'pirate',
  'planet',
  'pocket',
  'poetry',
  'polar',
  'pony',
  'potato',
  'prairie',
  'prism',
  'puzzle',
  'pyramid',
  'quartz',
  'quiver',
  'rabbit',
  'radar',
  'radish',
  'raven',
  'record',
  'reef',
  'ribbon',
  'river',
  'robot',
  'rocket',
  'rodeo',
  'rooster',
  'rubber',
  'saddle',
  'safari',
  'salmon',
  'sandal',
  'saturn',
  'scarf',
  'school',
  'scooter',
  'season',
  'shadow',
  'shelter',
  'signal',
  'silver',
  'skate',
  'sketch',
  'sleeve',
  'slogan',
  'socket',
  'sofa',
  'spider',
  'spinach',
  'sponge',
  'spring',
  'squash',
  'stadium',
  'statue',
  'stone',
  'sugar',
  'summit',
  'sunset',
  'super',
  'swamp',
  'sweater',
  'symbol',
  'syrup',
  'tablet',
  'tango',
  'teapot',
  'temple',
  'tennis',
  'thunder',
  'ticket',
  'tiger',
  'timber',
  'tomato',
  'topaz',
  'tornado',
  'tractor',
  'trumpet',
  'tulip',
  'tundra',
  'turtle',
  'tuxedo',
  'umbrella',
  'unicorn',
  'valley',
  'vanilla',
  'velvet',
  'violin',
  'volcano',
  'voyage',
  'waffle',
  'walnut',
  'walrus',
  'wander',
  'whale',
  'whistle',
  'willow',
  'window',
  'winter',
  'wizard',
  'wolf',
  'yogurt',
  'zebra',
  'zenith',
  'zigzag',
  'zipper',
];

export function generatePassphrase(
  options: PassphraseOptions,
  random: RandomSource = defaultRandomSource,
): GeneratedSecret {
  const count = Math.max(3, Math.min(12, Math.floor(options.words)));
  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const word = PASSPHRASE_WORDS[secureRandomInt(PASSPHRASE_WORDS.length, random)];
    parts.push(options.capitalize ? word[0].toUpperCase() + word.slice(1) : word);
  }
  let entropy = count * Math.log2(PASSPHRASE_WORDS.length);
  if (options.addNumber) {
    const position = secureRandomInt(parts.length, random);
    parts[position] = `${parts[position]}${secureRandomInt(100, random)}`;
    entropy += Math.log2(100) + Math.log2(count);
  }
  return { value: parts.join(options.separator), entropyBits: Math.round(entropy) };
}
