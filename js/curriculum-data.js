// Sanket Shala — Comprehensive ISL (Indian Sign Language) Curriculum
const POSE_TEMPLATES = {
  wave: {
    classifierKey: 'OPEN_PALM',
    motion: 'wave',
    pose: { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'wave' }
  },
  openPalm: {
    classifierKey: 'OPEN_PALM',
    motion: 'none',
    pose: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'none' }
  },
  nod: {
    classifierKey: 'CLOSED_FIST',
    motion: 'nod',
    pose: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod' }
  },
  fistCircle: {
    classifierKey: 'CLOSED_FIST',
    motion: 'circle',
    pose: { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'circle' }
  },
  circle: {
    classifierKey: 'OPEN_PALM',
    motion: 'circle',
    pose: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'circle' }
  },
  forward: {
    classifierKey: 'THANK_YOU',
    motion: 'forward',
    pose: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'forward' }
  },
  point: {
    classifierKey: 'POINT_UP',
    motion: 'forward',
    pose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down', motion: 'forward' }
  },
  pointUp: {
    classifierKey: 'POINT_UP',
    motion: 'none',
    pose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down', motion: 'none' }
  },
  thumbUp: {
    classifierKey: 'THUMB_UP',
    motion: 'forward',
    pose: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'forward' }
  },
  pinch: {
    classifierKey: 'OK_PINCH',
    motion: 'none',
    pose: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'none' }
  },
  cup: {
    classifierKey: 'C_SHAPE',
    motion: 'nod',
    pose: { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half', motion: 'nod' }
  },
  victory: {
    classifierKey: 'VICTORY_V',
    motion: 'nod',
    pose: { thumb: 'across', index: 'spread', middle: 'spread', ring: 'down', pinky: 'down', motion: 'nod' }
  },
  twoHandHelp: {
    classifierKey: 'TWO_HAND_HELP',
    motion: 'nod',
    pose: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod' }
  }
};

export function createWordEntry({
  id,
  word,
  category = 'daily',
  stage = 4,
  stageLabel = 'Stage 4 • Family, People & Daily Life',
  level = 'Intermediate',
  xp = 30,
  template = 'point',
  classifierKey = null,
  aliases = [],
  hint = '',
  steps = []
}) {
  const tpl = POSE_TEMPLATES[template] || POSE_TEMPLATES.point;
  const resolvedKey = classifierKey || tpl.classifierKey;
  const resolvedAliases = Array.isArray(aliases) ? aliases : [];
  const resolvedHint =
    hint || `Show ${word} cleanly with steady hand placement and clear orientation.`;
  const resolvedSteps =
    steps.length >= 2
      ? steps
      : [
          `Prepare handshape for ${word} at chest or shoulder height.`,
          resolvedHint,
          'Hold steady so landmarks stay clear in frame.'
        ];

  return {
    id,
    word: String(word).toUpperCase(),
    category,
    stage,
    stageLabel,
    level,
    classifierKey: resolvedKey,
    aliases: resolvedAliases,
    xp,
    motion: tpl.motion,
    isl: {
      classifierKey: resolvedKey,
      aliases: resolvedAliases,
      pose: { ...tpl.pose },
      hint: resolvedHint.startsWith('ISL:') ? resolvedHint : `ISL: ${resolvedHint}`,
      steps: resolvedSteps
    }
  };
}

// Stage 3: Greetings & Politeness (16 Signs)
export const GREETINGS_WORDS = [
  {
    id: 'w_hello',
    word: 'HELLO',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'OPEN_PALM',
    xp: 25,
    motion: 'wave',
    isl: {
      pose: { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'wave' },
      hint: 'ISL: Raise open palm near temple/forehead and wave gently outward or side to side.',
      steps: [
        'Open all five fingers with palm facing forward.',
        'Hold hand near forehead or shoulder height.',
        'Wave gently side to side while maintaining eye contact.'
      ]
    }
  },
  {
    id: 'w_goodbye',
    word: 'GOODBYE',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'OPEN_PALM',
    xp: 25,
    motion: 'nod',
    isl: {
      pose: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'nod' },
      hint: 'ISL: Open hand facing outward, fold fingers gently down and up.',
      steps: ['Hold open palm facing forward.', 'Bend four fingers down toward palm.', 'Open and close fingers twice smoothly.']
    }
  },
  createWordEntry({
    id: 'w_namaste',
    word: 'NAMASTE / GREET',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 25,
    template: 'twoHandHelp',
    classifierKey: 'TWO_HAND_NAMASTE',
    aliases: ['TWO_HAND_NAMASTE'],
    hint: 'Bring both open palms together near chest height with a respectful slight nod.',
    steps: [
      'Extend all fingers on both hands with palms flat.',
      'Press both palms together cleanly at center of chest.',
      'Bow head slightly while maintaining eye contact.'
    ]
  }),
  {
    id: 'w_please',
    word: 'PLEASE',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'PLEASE',
    xp: 30,
    motion: 'circle',
    isl: {
      pose: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'circle' },
      hint: 'ISL: Place flat palm on chest and rub in a smooth circular motion.',
      steps: ['Keep five fingers together in a flat palm.', 'Place palm flat against center of chest.', 'Rub in a smooth clockwise circle.']
    }
  },
  {
    id: 'w_thankyou',
    word: 'THANK YOU',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'THANK_YOU',
    aliases: [],
    xp: 30,
    motion: 'forward',
    isl: {
      classifierKey: 'THANK_YOU',
      aliases: ['OPEN_PALM', 'FOUR_UP', 'TWO_HAND_OPEN', 'TWO_HAND_NAMASTE'],
      pose: { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up', motion: 'forward' },
      hint: 'ISL: Touch flat fingertips near chin/mouth and sweep smoothly forward (1 or 2 hands).',
      steps: ['Bring flat fingertips near chin.', 'Keep palm angled inward then outward.', 'Sweep hand smoothly forward and hold steady.']
    }
  },
  {
    id: 'w_sorry',
    word: 'SORRY',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'SORRY',
    xp: 30,
    motion: 'circle',
    isl: {
      pose: { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'circle' },
      hint: 'ISL: Make a fist and rub gently in a circle over the chest.',
      steps: ['Form a fist with thumb resting neatly.', 'Place against center of chest.', 'Rub in a small circle.']
    }
  },
  createWordEntry({
    id: 'w_excuseme',
    word: 'EXCUSE ME',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 30,
    template: 'forward',
    classifierKey: 'OPEN_PALM',
    aliases: ['TWO_HAND_OPEN'],
    hint: 'Brush fingertips of dominant hand lightly forward across the open non-dominant palm.'
  }),
  {
    id: 'w_yes',
    word: 'YES',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'CLOSED_FIST',
    xp: 25,
    motion: 'nod',
    isl: {
      pose: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod' },
      hint: 'ISL: Form a fist and nod your wrist up and down.',
      steps: ['Make a firm fist.', 'Hold at shoulder height.', 'Nod wrist up and down twice.']
    }
  },
  {
    id: 'w_no',
    word: 'NO',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'PINCH_NO',
    xp: 25,
    motion: 'nod',
    isl: {
      pose: { thumb: 'pinch', index: 'half', middle: 'half', ring: 'down', pinky: 'down', motion: 'nod' },
      hint: 'ISL: Tap index/middle and thumb together or wave index finger.',
      steps: ['Bring thumb and index/middle together.', 'Tap gently twice.', 'Pair with a clear head shake for No.']
    }
  },
  {
    id: 'w_iloveyou',
    word: 'I LOVE YOU',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'I_LOVE_YOU',
    xp: 35,
    motion: 'wave',
    isl: {
      pose: { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'up', motion: 'wave' },
      hint: 'ISL: Extend thumb, index, and pinky together facing forward.',
      steps: ['Fold middle and ring fingers down.', 'Extend thumb, index, and pinky.', 'Hold palm facing forward.']
    }
  },
  {
    id: 'w_good',
    word: 'GOOD',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    classifierKey: 'THUMB_UP',
    xp: 25,
    motion: 'forward',
    isl: {
      pose: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'forward' },
      hint: 'ISL: Thumbs-up gesture held cleanly with fingers curled.',
      steps: ['Curl four fingers into palm.', 'Point thumb straight up.', 'Hold steady at chest/shoulder level.']
    }
  },
  createWordEntry({
    id: 'w_welcome',
    word: 'WELCOME',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 25,
    template: 'wave',
    hint: 'Sweep open palm smoothly inward/forward in a welcoming gesture.'
  }),
  createWordEntry({
    id: 'w_morning',
    word: 'GOOD MORNING',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 30,
    template: 'thumbUp',
    hint: 'Combine a clean GOOD gesture with an upward morning lift.'
  }),
  createWordEntry({
    id: 'w_afternoon',
    word: 'GOOD AFTERNOON',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 30,
    template: 'openPalm',
    hint: 'Show GOOD followed by flat palm angled slightly forward at shoulder height.'
  }),
  createWordEntry({
    id: 'w_night',
    word: 'GOOD NIGHT',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 30,
    template: 'nod',
    hint: 'Show GOOD followed by a gentle downward resting palm motion.'
  }),
  createWordEntry({
    id: 'w_howareyou',
    word: 'HOW ARE YOU',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 30,
    template: 'point',
    classifierKey: 'HOW_ARE_YOU',
    aliases: ['TWO_HAND_OPEN'],
    hint: 'Roll curved hands forward and point cleanly toward the listener.'
  }),
  createWordEntry({
    id: 'w_fine',
    word: 'FINE / WELL',
    category: 'greetings',
    stage: 3,
    stageLabel: 'Stage 3 • Greetings & Politeness',
    level: 'Intermediate',
    xp: 25,
    template: 'wave',
    hint: 'Tap open thumb/palm lightly at center of chest with an upright posture.'
  })
];

// Stage 4: Family, People & Daily Life (24 Signs)
export const DAILY_WORDS = [
  {
    id: 'w_me',
    word: 'ME / I',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    classifierKey: 'POINT_UP',
    xp: 20,
    motion: 'none',
    isl: {
      pose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down', motion: 'none' },
      hint: 'ISL: Point index finger toward the center of your chest.',
      steps: ['Extend index finger only.', 'Point toward center of chest.', 'Keep other fingers tucked.']
    }
  },
  {
    id: 'w_you',
    word: 'YOU',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    classifierKey: 'POINT_UP',
    xp: 20,
    motion: 'forward',
    isl: {
      pose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down', motion: 'forward' },
      hint: 'ISL: Point index finger toward the person you are addressing.',
      steps: ['Extend index finger.', 'Point forward toward listener.', 'Maintain eye contact.']
    }
  },
  createWordEntry({
    id: 'w_mother',
    word: 'MOTHER',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'wave',
    hint: 'Tap open thumb gently near chin/lower face with fingers spread.'
  }),
  createWordEntry({
    id: 'w_father',
    word: 'FATHER',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'wave',
    hint: 'Tap open thumb gently near forehead with fingers spread.'
  }),
  createWordEntry({
    id: 'w_brother',
    word: 'BROTHER',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'point',
    classifierKey: 'TWO_HAND_POINT',
    aliases: ['TWO_HAND_POINT'],
    hint: 'Touch forehead lightly then bring both index fingers side by side at chest height.'
  }),
  createWordEntry({
    id: 'w_sister',
    word: 'SISTER',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'point',
    classifierKey: 'TWO_HAND_POINT',
    aliases: ['TWO_HAND_POINT'],
    hint: 'Touch chin lightly then bring both index fingers side by side at chest height.'
  }),
  createWordEntry({
    id: 'w_family',
    word: 'FAMILY',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 35,
    template: 'circle',
    classifierKey: 'TWO_HAND_FAMILY',
    aliases: ['TWO_HAND_FAMILY'],
    hint: 'Sweep both hands outward in a circle joining together in front.'
  }),
  {
    id: 'w_friend',
    word: 'FRIEND',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    classifierKey: 'TWO_HAND_POINT',
    aliases: ['TWO_HAND_FRIEND'],
    xp: 30,
    motion: 'nod',
    isl: {
      pose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod' },
      hint: 'ISL: Bring index fingers together gently to show friendship.',
      steps: ['Raise index fingers.', 'Bring together gently.', 'Hold steady at chest height.']
    }
  },
  createWordEntry({
    id: 'w_teacher',
    word: 'TEACHER',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 35,
    template: 'openPalm',
    classifierKey: 'TWO_HAND_OPEN',
    aliases: ['TWO_HAND_OPEN'],
    hint: 'Move flat hands forward from temples then sweep downward for person.'
  }),
  createWordEntry({
    id: 'w_doctor',
    word: 'DOCTOR',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 35,
    template: 'pinch',
    aliases: [],
    hint: 'Tap fingertips gently on the inner wrist as if checking a pulse.'
  }),
  createWordEntry({
    id: 'w_home',
    word: 'HOME',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'nod',
    classifierKey: 'TWO_HAND_HOME',
    aliases: ['TWO_HAND_HOME'],
    hint: 'Touch fingertips near mouth/cheek and move smoothly to side of jaw.'
  }),
  createWordEntry({
    id: 'w_school',
    word: 'SCHOOL / STUDY',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 35,
    template: 'twoHandHelp',
    classifierKey: 'TWO_HAND_SCHOOL',
    aliases: ['TWO_HAND_SCHOOL', 'TWO_HAND_OPEN'],
    hint: 'Bring flat palms together twice cleanly at chest level.'
  }),
  createWordEntry({
    id: 'w_work',
    word: 'WORK',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'nod',
    classifierKey: 'TWO_HAND_FIST',
    aliases: ['TWO_HAND_FIST'],
    hint: 'Tap closed fists gently together at wrist/knuckle level.'
  }),
  createWordEntry({
    id: 'w_eat',
    word: 'EAT / FOOD',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'nod',
    classifierKey: 'EAT_FOOD',
    aliases: ['EAT_FOOD', 'PINCH_NO'],
    hint: 'Bring fingertips gently toward mouth in a tapping motion.'
  }),
  createWordEntry({
    id: 'w_drink',
    word: 'DRINK',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'cup',
    classifierKey: 'DRINK_CUP',
    aliases: ['DRINK_CUP', 'C_SHAPE'],
    hint: 'Cup hand lightly and tilt toward mouth as if drinking.'
  }),
  {
    id: 'w_water',
    word: 'WATER',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    classifierKey: 'THREE_W',
    aliases: ['THREE_W', 'C_SHAPE'],
    xp: 30,
    motion: 'nod',
    isl: {
      pose: { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half', motion: 'nod' },
      hint: 'ISL: Cup hand or tap W/cupped fingers near mouth and chin twice.',
      steps: ['Cup fingers gently.', 'Bring near mouth/chin.', 'Tap twice cleanly.']
    }
  },
  createWordEntry({
    id: 'w_tea',
    word: 'TEA / CHAI',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'pinch',
    hint: 'Pinch thumb and index like holding a small teacup rim and tilt toward mouth.'
  }),
  createWordEntry({
    id: 'w_milk',
    word: 'MILK',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'nod',
    hint: 'Open and close fist gently twice in front of chest.'
  }),
  createWordEntry({
    id: 'w_sleep',
    word: 'SLEEP / REST',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'openPalm',
    hint: 'Rest flat open palm against tilted cheek as if resting on a pillow.'
  }),
  createWordEntry({
    id: 'w_book',
    word: 'BOOK / READ',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'twoHandOpen',
    classifierKey: 'TWO_HAND_OPEN',
    aliases: ['TWO_HAND_OPEN'],
    hint: 'Hold flat palms together then open them outward like opening a book.'
  }),
  createWordEntry({
    id: 'w_phone',
    word: 'PHONE / CALL',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'wave',
    classifierKey: 'Y_SHAPE',
    aliases: ['I_LOVE_YOU', 'Y_SHAPE'],
    hint: 'Extend thumb and pinky (Y-shape) and hold near ear and cheek.'
  }),
  createWordEntry({
    id: 'w_money',
    word: 'MONEY / PAY',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    xp: 30,
    template: 'pinch',
    hint: 'Rub thumb across fingertips lightly with palm facing upward.'
  }),
  {
    id: 'w_help',
    word: 'HELP',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    classifierKey: 'TWO_HAND_HELP',
    aliases: ['TWO_HAND_HELP'],
    xp: 30,
    motion: 'nod',
    isl: {
      pose: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod' },
      hint: 'ISL: Place thumb-up hand on open palm and lift upward.',
      steps: ['Raise thumb with fingers closed.', 'Rest above open palm.', 'Lift upward together.']
    }
  },
  {
    id: 'w_ok',
    word: 'OK / PERFECT',
    category: 'daily',
    stage: 4,
    stageLabel: 'Stage 4 • Family, People & Daily Life',
    level: 'Intermediate',
    classifierKey: 'OK_PINCH',
    xp: 30,
    motion: 'none',
    isl: {
      pose: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'none' },
      hint: 'ISL: Touch thumb and index tip into a circle while raising other 3 fingers.',
      steps: ['Touch thumb and index fingertips.', 'Keep middle, ring, and pinky extended.', 'Hold steady facing forward.']
    }
  }
];

// Stage 5: Questions, Time, Actions & Feelings (25 Signs)
export const ACTIONS_TIME_WORDS = [
  createWordEntry({
    id: 'w_what',
    word: 'WHAT',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'wave',
    hint: 'Hold open palms upward and shake slightly side to side with lowered eyebrows.'
  }),
  createWordEntry({
    id: 'w_where',
    word: 'WHERE',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'pointUp',
    hint: 'Raise index finger upright and wave gently side to side with questioning expression.'
  }),
  createWordEntry({
    id: 'w_when',
    word: 'WHEN',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'circle',
    classifierKey: 'POINT_UP',
    aliases: ['POINT_UP'],
    hint: 'Circle one index finger around the stationary upright index finger.'
  }),
  createWordEntry({
    id: 'w_why',
    word: 'WHY',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'point',
    hint: 'Touch forehead lightly and draw hand forward into a questioning posture.'
  }),
  createWordEntry({
    id: 'w_who',
    word: 'WHO',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'pointUp',
    hint: 'Circle index finger lightly near chin/lips with a questioning facial expression.'
  }),
  createWordEntry({
    id: 'w_how',
    word: 'HOW',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'cup',
    classifierKey: 'C_SHAPE',
    aliases: ['TWO_HAND_OPEN'],
    hint: 'Place curved hands back-to-back and roll palms upward.'
  }),
  createWordEntry({
    id: 'w_today',
    word: 'TODAY / NOW',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'nod',
    classifierKey: 'TWO_HAND_OPEN',
    aliases: ['TWO_HAND_FIST'],
    hint: 'Drop both palms slightly downward in front of chest to indicate the present.'
  }),
  createWordEntry({
    id: 'w_tomorrow',
    word: 'TOMORROW',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'thumbUp',
    hint: 'Place thumb near cheek and arc smoothly forward into tomorrow.'
  }),
  createWordEntry({
    id: 'w_yesterday',
    word: 'YESTERDAY',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'thumbUp',
    hint: 'Touch thumb near cheek and arc backward toward shoulder for the past.'
  }),
  createWordEntry({
    id: 'w_time',
    word: 'TIME / CLOCK',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'point',
    hint: 'Tap index finger twice on the back of your non-dominant wrist.'
  }),
  createWordEntry({
    id: 'w_come',
    word: 'COME',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'point',
    hint: 'Extend index finger outward and beckon smoothly inward toward chest.'
  }),
  createWordEntry({
    id: 'w_go',
    word: 'GO',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'point',
    hint: 'Point index finger forward and sweep cleanly outward away from body.'
  }),
  createWordEntry({
    id: 'w_stop',
    word: 'STOP / WAIT',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 25,
    template: 'openPalm',
    hint: 'Hold flat open palm facing firmly forward at chest/shoulder height.'
  }),
  createWordEntry({
    id: 'w_learn',
    word: 'LEARN',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 35,
    template: 'twoHandHelp',
    classifierKey: 'TWO_HAND_HELP',
    aliases: ['TWO_HAND_HELP'],
    hint: 'Use two hands to lift knowledge from open palm toward forehead/mind.'
  }),
  createWordEntry({
    id: 'w_understand',
    word: 'UNDERSTAND',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 35,
    template: 'pointUp',
    hint: 'Hold fist near temple/forehead and flick index finger cleanly upward.'
  }),
  createWordEntry({
    id: 'w_sign',
    word: 'SIGN / LANGUAGE',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 35,
    template: 'point',
    classifierKey: 'TWO_HAND_POINT',
    aliases: ['TWO_HAND_POINT'],
    hint: 'Alternate rolling both index fingers inward toward each other at chest height.'
  }),
  createWordEntry({
    id: 'w_listen',
    word: 'LISTEN / HEAR',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'cup',
    hint: 'Cup hand lightly behind or beside your ear with an attentive expression.'
  }),
  createWordEntry({
    id: 'w_see',
    word: 'SEE / LOOK',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'victory',
    hint: 'Point V-fingers (index & middle) from eyes smoothly forward.'
  }),
  createWordEntry({
    id: 'w_give',
    word: 'GIVE',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'forward',
    classifierKey: 'OPEN_PALM',
    aliases: ['OPEN_PALM'],
    hint: 'Move open palm smoothly forward from chest toward the receiver.'
  }),
  createWordEntry({
    id: 'w_take',
    word: 'TAKE',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'nod',
    hint: 'Reach open hand forward and close into a firm fist while drawing inward.'
  }),
  createWordEntry({
    id: 'w_happy',
    word: 'HAPPY',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'circle',
    hint: 'Brush open palm upward on chest twice with a bright facial expression.'
  }),
  createWordEntry({
    id: 'w_sad',
    word: 'SAD',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'openPalm',
    hint: 'Draw open fingers downward in front of face with a gentle downcast expression.'
  }),
  createWordEntry({
    id: 'w_sick',
    word: 'SICK / PAIN',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 35,
    template: 'point',
    classifierKey: 'TWO_HAND_POINT',
    aliases: ['TWO_HAND_POINT'],
    hint: 'Point index fingers toward each other and jab gently to indicate pain or illness.'
  }),
  createWordEntry({
    id: 'w_finish',
    word: 'FINISH / DONE',
    category: 'actions',
    stage: 5,
    stageLabel: 'Stage 5 • Questions, Time & Actions',
    level: 'Advanced',
    xp: 30,
    template: 'wave',
    hint: 'Hold open hands palms-inward and flick wrists outward cleanly.'
  })
];

export const EXTRA_WORDS = [...GREETINGS_WORDS.slice(11), ...DAILY_WORDS.slice(15), ...ACTIONS_TIME_WORDS];

export const WORDS_DICTIONARY = [
  ...GREETINGS_WORDS,
  ...DAILY_WORDS,
  ...ACTIONS_TIME_WORDS
];

// Stage 1: ISL Alphabet A–Z (26 Signs)
const ALPHABET_SPECS = [
  { letter: 'A', islKey: 'A_FIST', islPose: { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL A: Closed fist with thumb resting neatly along the side.' },
  { letter: 'B', islKey: 'FOUR_UP', islPose: { thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'up' }, islHint: 'ISL B: Four fingers straight up together, thumb tucked across palm.' },
  { letter: 'C', islKey: 'C_SHAPE', islPose: { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, islHint: 'ISL C: Curve all fingers and thumb into a crisp C arc.' },
  { letter: 'D', islKey: 'POINT_UP', islPose: { thumb: 'pinch', index: 'up', middle: 'half', ring: 'half', pinky: 'half' }, islHint: 'ISL D: Index straight up while thumb touches curled middle/ring tips.' },
  { letter: 'E', islKey: 'CLOSED_FIST', islPose: { thumb: 'across', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, islHint: 'ISL E: Fingertips curled tightly toward upper palm and thumb.' },
  { letter: 'F', islKey: 'OK_PINCH', islPose: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread' }, islHint: 'ISL F: Thumb and index form a circle with three fingers extended.' },
  { letter: 'G', islKey: 'G_POINT', islPose: { thumb: 'out', index: 'half', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL G: Index and thumb extended horizontally in parallel.' },
  { letter: 'H', islKey: 'U_CLOSE', islPose: { thumb: 'across', index: 'half', middle: 'half', ring: 'down', pinky: 'down' }, islHint: 'ISL H: Index and middle fingers extended side by side.' },
  { letter: 'I', islKey: 'PINKY_UP', islPose: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'up' }, islHint: 'ISL I: Pinky finger extended straight upward, other fingers curled.' },
  { letter: 'J', islKey: 'PINKY_UP', islPose: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'up', motion: 'circle' }, islHint: 'ISL J: Pinky extended while tracing a curved J scoop.' },
  { letter: 'K', islKey: 'VICTORY_V', islPose: { thumb: 'up', index: 'up', middle: 'spread', ring: 'down', pinky: 'down' }, islHint: 'ISL K: Index and middle raised with thumb placed between them.' },
  { letter: 'L', islKey: 'L_SHAPE', islPose: { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL L: Thumb extended outward and index straight up at 90°.' },
  { letter: 'M', islKey: 'CLOSED_FIST', islPose: { thumb: 'across', index: 'half', middle: 'half', ring: 'half', pinky: 'down' }, islHint: 'ISL M: Three fingers folded forward over the tucked thumb.' },
  { letter: 'N', islKey: 'CLOSED_FIST', islPose: { thumb: 'across', index: 'half', middle: 'half', ring: 'down', pinky: 'down' }, islHint: 'ISL N: Two fingers (index & middle) folded over tucked thumb.' },
  { letter: 'O', islKey: 'O_CIRCLE', islPose: { thumb: 'pinch', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, islHint: 'ISL O: All fingertips meet the thumb tip to form a round O.' },
  { letter: 'P', islKey: 'G_POINT', islPose: { thumb: 'down', index: 'half', middle: 'half', ring: 'down', pinky: 'down' }, islHint: 'ISL P: Downward-angled K posture with middle finger pointing down.' },
  { letter: 'Q', islKey: 'G_POINT', islPose: { thumb: 'down', index: 'half', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL Q: Downward-pointing index and thumb posture.' },
  { letter: 'R', islKey: 'VICTORY_V', islPose: { thumb: 'across', index: 'up', middle: 'up', ring: 'down', pinky: 'down', crossed: true }, islHint: 'ISL R: Index and middle fingers crossed upright.' },
  { letter: 'S', islKey: 'CLOSED_FIST', islPose: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL S: Firm closed fist with thumb wrapped across the front.' },
  { letter: 'T', islKey: 'CLOSED_FIST', islPose: { thumb: 'up', index: 'half', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL T: Thumb tucked cleanly between index and middle fingers.' },
  { letter: 'U', islKey: 'U_CLOSE', islPose: { thumb: 'across', index: 'up', middle: 'up', ring: 'down', pinky: 'down' }, islHint: 'ISL U: Index and middle fingers pressed together pointing straight up.' },
  { letter: 'V', islKey: 'VICTORY_V', islPose: { thumb: 'across', index: 'spread', middle: 'spread', ring: 'down', pinky: 'down' }, islHint: 'ISL V: Index and middle fingers spread cleanly into a V.' },
  { letter: 'W', islKey: 'THREE_W', islPose: { thumb: 'across', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'down' }, islHint: 'ISL W: Index, middle, and ring fingers extended and spread.' },
  { letter: 'X', islKey: 'X_HOOK', islPose: { thumb: 'across', index: 'half', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL X: Index finger bent into a crisp hook shape.' },
  { letter: 'Y', islKey: 'Y_SHAPE', islPose: { thumb: 'out', index: 'down', middle: 'down', ring: 'down', pinky: 'up' }, islHint: 'ISL Y: Thumb and pinky extended wide with middle fingers curled.' },
  { letter: 'Z', islKey: 'POINT_UP', islPose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down', motion: 'circle' }, islHint: 'ISL Z: Trace a sharp Z path in the air with your index finger.' }
];

export const ALPHABET_DICTIONARY = ALPHABET_SPECS.map((spec) => ({
  id: `a_${spec.letter.toLowerCase()}`,
  word: spec.letter,
  shortLabel: spec.letter,
  category: 'alphabet',
  stage: 1,
  stageLabel: 'Stage 1 • ISL Alphabet (A–Z)',
  level: 'Beginner',
  classifierKey: spec.islKey,
  xp: 15,
  motion: spec.islPose.motion || 'none',
  isl: {
    pose: { ...spec.islPose, badge: spec.letter },
    hint: spec.islHint,
    steps: [
      `Form the ${spec.letter} handshape clearly in front of a well-lit background.`,
      spec.islHint,
      'Hold steady for ~1 second so the camera can verify your posture.'
    ]
  }
}));

// Stage 2: ISL Numbers 1–10, 0, 20, 50, 100 (14 Signs)
const NUMBER_SPECS = [
  { num: '1', islKey: 'POINT_UP', islPose: { thumb: 'across', index: 'up', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL 1: Index finger extended straight upward.' },
  { num: '2', islKey: 'VICTORY_V', islPose: { thumb: 'across', index: 'spread', middle: 'spread', ring: 'down', pinky: 'down' }, islHint: 'ISL 2: Index and middle fingers extended cleanly.' },
  { num: '3', islKey: 'THREE_W', islPose: { thumb: 'out', index: 'up', middle: 'up', ring: 'down', pinky: 'down' }, islHint: 'ISL 3: Thumb, index, and middle fingers extended.' },
  { num: '4', islKey: 'FOUR_UP', islPose: { thumb: 'across', index: 'up', middle: 'up', ring: 'up', pinky: 'up' }, islHint: 'ISL 4: Four fingers extended upward with thumb tucked.' },
  { num: '5', islKey: 'OPEN_PALM', islPose: { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread' }, islHint: 'ISL 5: All five fingers open and spread wide.' },
  { num: '6', islKey: 'PINKY_UP', islAliases: ['SIX_SIGN'], islPose: { thumb: 'across', index: 'down', middle: 'down', ring: 'down', pinky: 'up' }, islHint: 'ISL 6: Pinky extended upward (or thumb-pinky touch).' },
  { num: '7', islKey: 'PINCH_NO', islPose: { thumb: 'pinch', index: 'half', middle: 'half', ring: 'down', pinky: 'down' }, islHint: 'ISL 7: Ring/middle tip touches thumb cleanly.' },
  { num: '8', islKey: 'L_SHAPE', islAliases: ['EIGHT_SIGN'], islPose: { thumb: 'out', index: 'up', middle: 'down', ring: 'down', pinky: 'down' }, islHint: 'ISL 8: Thumb and index extended in an open L-angle.' },
  { num: '9', islKey: 'OK_PINCH', islPose: { thumb: 'pinch', index: 'half', middle: 'spread', ring: 'spread', pinky: 'spread' }, islHint: 'ISL 9: Thumb and index pinch circle with 3 fingers raised.' },
  { num: '10', islKey: 'THUMB_UP', islPose: { thumb: 'up', index: 'down', middle: 'down', ring: 'down', pinky: 'down', motion: 'wave' }, islHint: 'ISL 10: Thumb extended upward with a crisp wrist twist.' },
  { num: '0', islKey: 'O_CIRCLE', islPose: { thumb: 'pinch', index: 'half', middle: 'half', ring: 'half', pinky: 'half' }, islHint: 'ISL 0: Curved O/C handshape with fingertips touching thumb.' },
  { num: '20', islKey: 'PINCH_NO', islPose: { thumb: 'pinch', index: 'half', middle: 'down', ring: 'down', pinky: 'down', motion: 'nod' }, islHint: 'ISL 20: Tap thumb and index tip twice cleanly.' },
  { num: '50', islKey: 'OPEN_PALM', islPose: { thumb: 'out', index: 'spread', middle: 'spread', ring: 'spread', pinky: 'spread', motion: 'nod' }, islHint: 'ISL 50: Flash open 5 palm then curve into 0.' },
  { num: '100', islKey: 'C_SHAPE', islAliases: ['O_CIRCLE'], islPose: { thumb: 'out', index: 'half', middle: 'half', ring: 'half', pinky: 'half', motion: 'forward' }, islHint: 'ISL 100: Show 1 followed by C-shape swept slightly sideward.' }
];

export const NUMBERS_DICTIONARY = NUMBER_SPECS.map((spec) => ({
  id: `n_${spec.num}`,
  word: spec.num,
  shortLabel: spec.num,
  category: 'numbers',
  stage: 2,
  stageLabel: 'Stage 2 • ISL Numbers & Counting',
  level: 'Beginner',
  classifierKey: spec.islKey,
  aliases: spec.islAliases || [],
  xp: 15,
  motion: spec.islPose.motion || 'none',
  isl: {
    pose: { ...spec.islPose, badge: spec.num },
    hint: spec.islHint,
    steps: [
      `Show number ${spec.num} clearly with palm facing forward.`,
      spec.islHint,
      'Hold steady in frame for landmark verification.'
    ]
  }
}));

export const TROPHY_TIERS = [
  { id: 't1', name: 'First Spark', xpRequired: 50, badge: '✦', desc: 'Earn your first 50 XP in ISL practice.' },
  { id: 't2', name: 'Alphabet Explorer', xpRequired: 200, badge: '◈', desc: 'Reach 200 XP across letters and numbers.' },
  { id: 't3', name: 'Daily Signer', xpRequired: 500, badge: '🔥', desc: 'Reach 500 XP building daily signing habits.' },
  { id: 't4', name: 'Sanket Scholar', xpRequired: 1000, badge: '🎓', desc: 'Reach 1,000 XP across everyday expressions.' },
  { id: 't5', name: 'ISL Communicator', xpRequired: 1500, badge: '🌟', desc: 'Reach 1,500 XP with multi-stage fluency.' },
  { id: 't6', name: 'ISL Grandmaster', xpRequired: 2200, badge: '🏆', desc: 'Master the complete 100+ sign curriculum.' }
];

export function getSignVariant(item) {
  if (!item) return null;
  const variant = item.isl || {};
  return {
    ...item,
    lang: 'ISL',
    pose: variant.pose || { thumb: 'out', index: 'up', middle: 'up', ring: 'up', pinky: 'up' },
    hint: variant.hint || `Practice ${item.word} in ISL.`,
    steps: variant.steps || ['Prepare handshape.', 'Hold steady in frame.'],
    classifierKey: variant.classifierKey || item.classifierKey || 'OPEN_PALM',
    aliases: Array.isArray(variant.aliases) ? variant.aliases : item.aliases || []
  };
}

export const LEARNING_TRACK = [
  ...ALPHABET_DICTIONARY,
  ...NUMBERS_DICTIONARY,
  ...WORDS_DICTIONARY
];

export const FULL_CURRICULUM = LEARNING_TRACK;

export function getNextSignInTrack(currentId) {
  if (!Array.isArray(LEARNING_TRACK) || !LEARNING_TRACK.length) return null;
  const idx = LEARNING_TRACK.findIndex((item) => item.id === currentId);
  if (idx < 0) return LEARNING_TRACK[0];
  return LEARNING_TRACK[(idx + 1) % LEARNING_TRACK.length];
}