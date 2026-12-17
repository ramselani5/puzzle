// Curated Word Hunt answers.
//
// Hand-picked common words, unlike allowed.js which is a generous 15,000-word
// dictionary used only to validate guesses. Nobody wants to lose a streak to
// "aalii", so answers come from here and guesses are checked against there.
//
// Roughly two years of daily puzzles. Add more freely — the only rules are
// that a word be five letters, lower case, and something a friend would
// recognise. tools/check-words.mjs enforces the first two and that every
// answer also exists in the guess dictionary.

export const ANSWERS = [
  'about', 'above', 'abuse', 'actor', 'acute', 'admit', 'adopt', 'adult', 'after', 'again',
  'agent', 'agree', 'ahead', 'alarm', 'album', 'alert', 'alike', 'alive', 'allow', 'alone',
  'along', 'alter', 'among', 'anger', 'angle', 'angry', 'apart', 'apple', 'apply', 'arena',
  'argue', 'arise', 'armor', 'aroma', 'array', 'arrow', 'aside', 'asset', 'audio', 'audit',
  'avoid', 'awake', 'award', 'aware', 'awful',

  'bacon', 'badge', 'badly', 'baker', 'basic', 'basin', 'batch', 'beach', 'beard', 'beast',
  'begin', 'being', 'belly', 'below', 'bench', 'berry', 'birth', 'black', 'blade', 'blame',
  'bland', 'blank', 'blast', 'blaze', 'bleak', 'blend', 'bless', 'blind', 'block', 'blood',
  'bloom', 'blown', 'blues', 'blunt', 'blush', 'board', 'boast', 'bonus', 'boost', 'booth',
  'bound', 'brain', 'brake', 'brand', 'brave', 'bread', 'break', 'breed', 'brick', 'bride',
  'brief', 'bring', 'broad', 'broke', 'brook', 'broom', 'brown', 'brush', 'buddy', 'build',
  'built', 'bunch', 'burst', 'buyer',

  'cabin', 'cable', 'candy', 'canal', 'cargo', 'carry', 'carve', 'catch', 'cause', 'cease',
  'chain', 'chair', 'chalk', 'charm', 'chart', 'chase', 'cheap', 'cheat', 'check', 'cheek',
  'cheer', 'chess', 'chest', 'chief', 'child', 'chill', 'choir', 'chose', 'chunk', 'cider',
  'cigar', 'civic', 'civil', 'claim', 'clamp', 'clash', 'clasp', 'class', 'clean', 'clear',
  'clerk', 'click', 'cliff', 'climb', 'cling', 'clock', 'clone', 'close', 'cloth', 'cloud',
  'clown', 'coach', 'coast', 'cobra', 'cocoa', 'coral', 'couch', 'cough', 'could', 'count',
  'court', 'cover', 'crack', 'craft', 'crane', 'crash', 'crate', 'crawl', 'crazy', 'cream',
  'creek', 'creep', 'crest', 'cried', 'crime', 'crisp', 'cross', 'crowd', 'crown', 'crude',
  'cruel', 'crumb', 'crush', 'crust', 'curve', 'cycle',

  'daily', 'dairy', 'dance', 'dated', 'dealt', 'death', 'debut', 'decay', 'decor', 'delay',
  'delta', 'dense', 'depth', 'derby', 'devil', 'diary', 'diner', 'dirty', 'disco', 'ditch',
  'diver', 'dizzy', 'dodge', 'doing', 'donor', 'doubt', 'dough', 'dozen', 'draft', 'drain',
  'drama', 'drank', 'dream', 'dress', 'dried', 'drift', 'drill', 'drink', 'drive', 'drove',
  'drown', 'drunk', 'dryer', 'dusty', 'dwarf', 'dwell',

  'eager', 'eagle', 'early', 'earth', 'easel', 'eaten', 'ebony', 'edged', 'eight', 'elbow',
  'elder', 'elect', 'elite', 'email', 'empty', 'enemy', 'enjoy', 'enter', 'entry', 'equal',
  'equip', 'error', 'essay', 'event', 'every', 'exact', 'exile', 'exist', 'extra',

  'fable', 'faced', 'faint', 'fairy', 'faith', 'false', 'fancy', 'fatal', 'fault', 'favor',
  'feast', 'fence', 'ferry', 'fetch', 'fever', 'fewer', 'fiber', 'field', 'fiery', 'fifth',
  'fifty', 'fight', 'final', 'finch', 'first', 'fixed', 'flame', 'flash', 'fleet', 'flesh',
  'flick', 'fling', 'flint', 'float', 'flock', 'flood', 'floor', 'flour', 'fluid', 'flush',
  'flute', 'focal', 'focus', 'foggy', 'folly', 'force', 'forge', 'forth', 'forty', 'forum',
  'found', 'frame', 'fraud', 'fresh', 'fried', 'frost', 'frown', 'fruit', 'fully', 'funny',

  'gauge', 'ghost', 'giant', 'given', 'giver', 'gland', 'glare', 'glass', 'gleam', 'glide',
  'globe', 'gloom', 'glory', 'glove', 'going', 'goose', 'grace', 'grade', 'grain', 'grand',
  'grant', 'grape', 'graph', 'grasp', 'grass', 'grave', 'gravy', 'graze', 'great', 'greed',
  'green', 'greet', 'grief', 'grill', 'grind', 'groan', 'groom', 'group', 'grove', 'growl',
  'grown', 'guard', 'guess', 'guest', 'guide', 'guild', 'guilt',

  'habit', 'hairy', 'handy', 'happy', 'hardy', 'harsh', 'haste', 'hatch', 'haunt', 'havoc',
  'heard', 'heart', 'heavy', 'hedge', 'hefty', 'hello', 'hence', 'hobby', 'hoist', 'holly',
  'honey', 'honor', 'horse', 'hotel', 'hound', 'house', 'hover', 'human', 'humid', 'humor',
  'hurry', 'husky',

  'ideal', 'image', 'imply', 'index', 'inner', 'input', 'irony', 'issue', 'ivory',

  'jeans', 'jelly', 'jewel', 'joint', 'jolly', 'joker', 'judge', 'juice', 'juicy', 'jumbo',

  'karma', 'kayak', 'kneel', 'knife', 'knock', 'known', 'koala',

  'label', 'labor', 'laden', 'lance', 'large', 'laser', 'later', 'laugh', 'layer', 'learn',
  'lease', 'leash', 'least', 'leave', 'ledge', 'legal', 'lemon', 'level', 'lever', 'light',
  'lilac', 'limit', 'linen', 'liner', 'lingo', 'liver', 'llama', 'lobby', 'local', 'lodge',
  'lofty', 'logic', 'loose', 'lorry', 'loser', 'lotus', 'lousy', 'lover', 'lower', 'loyal',
  'lucky', 'lunar', 'lunch', 'lying', 'lyric',

  'magic', 'major', 'maker', 'mango', 'maple', 'march', 'marry', 'marsh', 'match', 'maybe',
  'mayor', 'meant', 'medal', 'media', 'melon', 'mercy', 'merge', 'merit', 'merry', 'metal',
  'meter', 'midst', 'might', 'mimic', 'miner', 'minor', 'minus', 'mirth', 'mixed', 'model',
  'modem', 'moist', 'molar', 'money', 'month', 'moral', 'motor', 'mound', 'mount', 'mourn',
  'mouse', 'mouth', 'movie', 'mower', 'muddy', 'mural', 'music', 'musky',

  'naive', 'naked', 'nasty', 'naval', 'nerve', 'never', 'newly', 'nicer', 'niche', 'night',
  'ninth', 'noble', 'noise', 'noisy', 'north', 'notch', 'noted', 'novel', 'nurse', 'nylon',

  'oasis', 'occur', 'ocean', 'offer', 'often', 'olive', 'onion', 'onset', 'opera', 'orbit',
  'order', 'organ', 'other', 'otter', 'ought', 'ounce', 'outer', 'owing', 'owner', 'oxide',
  'ozone',

  'paint', 'panel', 'panic', 'paper', 'parka', 'party', 'pasta', 'patch', 'patio', 'pause',
  'peace', 'peach', 'pearl', 'pedal', 'penny', 'perch', 'peril', 'petal', 'phase', 'phone',
  'photo', 'piano', 'picky', 'piece', 'pilot', 'pinch', 'pitch', 'pivot', 'pixel', 'pizza',
  'place', 'plaid', 'plain', 'plane', 'plant', 'plate', 'plaza', 'plead', 'pleat', 'pluck',
  'plumb', 'plume', 'plump', 'plush', 'point', 'polar', 'porch', 'pound', 'power', 'press',
  'price', 'pride', 'prime', 'print', 'prior', 'prism', 'prize', 'probe', 'prone', 'proof',
  'proud', 'prove', 'prune', 'pulse', 'punch', 'pupil', 'puppy', 'purse',

  'quack', 'quail', 'quake', 'quart', 'queen', 'query', 'quest', 'queue', 'quick', 'quiet',
  'quilt', 'quirk', 'quite', 'quota', 'quote',

  'radar', 'radio', 'raise', 'rally', 'ranch', 'range', 'rapid', 'ratio', 'raven', 'reach',
  'react', 'ready', 'realm', 'rebel', 'refer', 'reign', 'relax', 'relay', 'renew', 'rhyme',
  'rider', 'ridge', 'rifle', 'right', 'rigid', 'rinse', 'risky', 'rival', 'river', 'roast',
  'robin', 'robot', 'rocky', 'rogue', 'roost', 'rough', 'round', 'route', 'rover', 'royal',
  'rugby', 'ruler', 'rumor', 'rural', 'rusty',

  'saint', 'salad', 'salon', 'salty', 'sandy', 'sauce', 'scale', 'scalp', 'scare', 'scarf',
  'scene', 'scent', 'scoop', 'scope', 'score', 'scout', 'scrap', 'screw', 'scrub', 'seize',
  'sense', 'serve', 'setup', 'seven', 'shade', 'shaft', 'shake', 'shall', 'shame', 'shape',
  'share', 'shark', 'sharp', 'shave', 'sheep', 'sheer', 'sheet', 'shelf', 'shell', 'shift',
  'shine', 'shiny', 'shirt', 'shock', 'shoot', 'shore', 'short', 'shout', 'shown', 'shrub',
  'shrug', 'sight', 'silly', 'since', 'siren', 'sixth', 'skate', 'skill', 'skirt', 'skull',
  'slate', 'sleep', 'sleet', 'slice', 'slide', 'slime', 'sling', 'slope', 'sloth', 'small',
  'smart', 'smash', 'smell', 'smile', 'smoke', 'snack', 'snake', 'sneak', 'snowy', 'solar',
  'solid', 'solve', 'sonic', 'sorry', 'sound', 'south', 'space', 'spare', 'spark', 'speak',
  'spear', 'speed', 'spell', 'spend', 'spent', 'spice', 'spicy', 'spike', 'spill', 'spine',
  'spiny', 'spite', 'split', 'spoil', 'spoke', 'spoon', 'sport', 'spout', 'spray', 'spree',
  'squad', 'squat', 'squid', 'stack', 'staff', 'stage', 'stain', 'stair', 'stake', 'stale',
  'stalk', 'stall', 'stamp', 'stand', 'stare', 'stark', 'start', 'state', 'steak', 'steal',
  'steam', 'steel', 'steep', 'steer', 'stern', 'stick', 'stiff', 'still', 'sting', 'stink',
  'stock', 'stole', 'stone', 'stood', 'stool', 'stoop', 'store', 'storm', 'story', 'stout',
  'stove', 'strap', 'straw', 'stray', 'strip', 'stuck', 'study', 'stuff', 'stump', 'stung',
  'style', 'sugar', 'suite', 'sunny', 'super', 'surge', 'swamp', 'swarm', 'swear', 'sweat',
  'sweep', 'sweet', 'swell', 'swept', 'swift', 'swing', 'swirl', 'sword', 'syrup',

  'table', 'taken', 'tally', 'talon', 'tango', 'taper', 'tardy', 'taste', 'tasty', 'teach',
  'tempo', 'tenth', 'thank', 'theft', 'their', 'theme', 'there', 'these', 'thick', 'thief',
  'thigh', 'thing', 'think', 'third', 'thorn', 'those', 'three', 'threw', 'throb', 'throw',
  'thumb', 'thyme', 'tidal', 'tiger', 'tight', 'timer', 'timid', 'tired', 'title', 'toast',
  'today', 'token', 'tonic', 'tooth', 'topic', 'torch', 'total', 'touch', 'tough', 'towel',
  'tower', 'toxic', 'trace', 'track', 'trade', 'trail', 'train', 'trait', 'tramp', 'trash',
  'tread', 'treat', 'trend', 'trial', 'tribe', 'trick', 'tried', 'trout', 'truck', 'truly',
  'trunk', 'trust', 'truth', 'tulip', 'tummy', 'tumor', 'tunic', 'turbo', 'tutor', 'tweed',
  'tweet', 'twice', 'twist', 'tying',

  'ulcer', 'uncle', 'under', 'undue', 'union', 'unite', 'unity', 'until', 'upper', 'upset',
  'urban', 'urged', 'usage', 'usher', 'usual', 'utter',

  'vague', 'valid', 'valor', 'value', 'valve', 'vapor', 'vault', 'venue', 'verse', 'video',
  'vigor', 'villa', 'vinyl', 'viral', 'virus', 'visit', 'vista', 'vital', 'vivid', 'vocal',
  'vodka', 'vogue', 'voice', 'voter', 'vowel',

  'wagon', 'waist', 'waste', 'watch', 'water', 'weary', 'weave', 'wedge', 'weigh', 'weird',
  'whale', 'wheat', 'wheel', 'where', 'which', 'while', 'whirl', 'whisk', 'white', 'whole',
  'whose', 'widen', 'wider', 'width', 'windy', 'witch', 'woman', 'women', 'world', 'worry',
  'worse', 'worst', 'worth', 'would', 'wound', 'woven', 'wrist', 'write', 'wrong', 'wrote',

  'yacht', 'yearn', 'yeast', 'yield', 'young', 'yours', 'youth', 'zebra', 'zesty',
]
