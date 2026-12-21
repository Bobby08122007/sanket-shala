// js/hand-renderer.js — Unified Sign Image Renderer (./assets/signs/) + Illustrated SVG Fallback

const SIGNS_BASE_PATH = './assets/signs';

let svgUidCounter = 0;

function nextUid(prefix = 'sh') {
  svgUidCounter += 1;
  return `${prefix}_${svgUidCounter}`;
}

const WORD_TO_DIGIT = {
  ZERO: '0',
  ONE: '1',
  TWO: '2',
  THREE: '3',
  FOUR: '4',
  FIVE: '5',
  SIX: '6',
  SEVEN: '7',
  EIGHT: '8',
  NINE: '9',
  TEN: '10',
  TWENTY: '20',
  FIFTY: '50',
  HUNDRED: '100'
};

const KNOWN_SIGN_FILES = new Set([
  '0.jpeg', '1.jpeg', '2.jpeg', '3.jpeg', '4.jpeg', '5.jpeg', '6.jpeg', '7.jpeg', '8.jpeg', '9.jpeg',
  '10.jpeg', '20.png', '50.jpeg', '100.jpeg',
  'a.png', 'b.png', 'c.png', 'd.png', 'e.png', 'f.png', 'g.png', 'h.png', 'i.png', 'j.png',
  'k.png', 'l.png', 'm.png', 'n.png', 'o.png', 'p.png', 'q.png', 'r.png', 's.png', 't.png',
  'u.png', 'v.png', 'w.png', 'x.png', 'y.png', 'z.png',
  'book.jpeg', 'brother.png', 'come.png', 'doctor.png', 'drink.png', 'eat.png', 'excuse%20me.png', 'family.png', 'father.png',
  'fine.png', 'finish.png', 'food.png', 'friend.png', 'give.png', 'go.png', 'good.png', 'goodbye.png', 'good_afternoon.jpeg', 'good_morning.png', 'good_night.png',
  'happy.png', 'hello.png', 'help.png', 'home.png', 'how.png', 'how_are_you.png', 'i_love_you.png', 'learn.png', 'listen.png',
  'me.png', 'milk.png', 'money.png', 'mother.png', 'namaste.png', 'no.png', 'now.png', 'ok.png', 'pain.png', 'perfect.png', 'phone.png', 'please.png',
  'sad.png', 'school.png', 'see.png', 'sick.png', 'sign.png', 'sister.jpeg', 'sleep.jpeg', 'sorry.png', 'stop.png', 'take.png', 'tea.jpeg', 'teacher.png', 'thank_you.png', 'time.png', 'today.png', 'tommrow.png', 'understand.png',
  'wait.png', 'water.png', 'welcome.png', 'well.png', 'what.png', 'when.png', 'where.png', 'who.png', 'why.png',
  'work.png', 'yes.png', 'yesterday.png', 'you.png'
]);

const SIGN_IMAGE_MAP = {
  // Greetings & Politeness
  NAMASTE: 'namaste.png',
  GREET: 'namaste.png',
  GREETINGS: 'namaste.png',
  'NAMASTE / GREET': 'namaste.png',
  'NAMASTE / GREETINGS': 'namaste.png',
  HELLO: 'hello.png',
  HI: 'hello.png',
  GOODBYE: 'goodbye.png',
  BYE: 'goodbye.png',
  'I LOVE YOU': 'i_love_you.png',
  LOVE: 'i_love_you.png',
  'THANK YOU': 'thank_you.png',
  THANKS: 'thank_you.png',
  SORRY: 'sorry.png',
  PLEASE: 'please.png',
  'EXCUSE ME': 'excuse%20me.png',
  YES: 'yes.png',
  NO: 'no.png',
  GOOD: 'good.png',
  WELCOME: 'welcome.png',
  'GOOD MORNING': 'good_morning.png',
  'GOOD AFTERNOON': 'good_afternoon.jpeg',
  'GOOD NIGHT': 'good_night.png',
  'HOW ARE YOU': 'how_are_you.png',
  FINE: 'fine.png',
  WELL: 'well.png',
  'FINE / WELL': 'fine.png',

  // Family, People & Daily Life
  ME: 'me.png',
  I: 'me.png',
  'ME / I': 'me.png',
  YOU: 'you.png',
  MOTHER: 'mother.png',
  FATHER: 'father.png',
  BROTHER: 'brother.png',
  SISTER: 'sister.jpeg',
  FAMILY: 'family.png',
  FRIEND: 'friend.png',
  TEACHER: 'teacher.png',
  DOCTOR: 'doctor.png',
  HOME: 'home.png',
  SCHOOL: 'school.png',
  STUDY: 'school.png',
  'SCHOOL / STUDY': 'school.png',
  WORK: 'work.png',
  EAT: 'eat.png',
  FOOD: 'food.png',
  'EAT / FOOD': 'eat.png',
  DRINK: 'drink.png',
  WATER: 'water.png',
  TEA: 'tea.jpeg',
  CHAI: 'tea.jpeg',
  'TEA / CHAI': 'tea.jpeg',
  MILK: 'milk.png',
  SLEEP: 'sleep.jpeg',
  REST: 'sleep.jpeg',
  'SLEEP / REST': 'sleep.jpeg',
  BOOK: 'book.jpeg',
  READ: 'book.jpeg',
  'BOOK / READ': 'book.jpeg',
  PHONE: 'phone.png',
  CALL: 'phone.png',
  'PHONE / CALL': 'phone.png',
  MONEY: 'money.png',
  PAY: 'money.png',
  'MONEY / PAY': 'money.png',
  HELP: 'help.png',
  OK: 'ok.png',
  PERFECT: 'perfect.png',
  'OK / PERFECT': 'ok.png',

  // Questions, Time & Actions
  WHAT: 'what.png',
  WHERE: 'where.png',
  WHEN: 'when.png',
  WHY: 'why.png',
  WHO: 'who.png',
  HOW: 'how.png',
  TODAY: 'today.png',
  NOW: 'now.png',
  'TODAY / NOW': 'today.png',
  TOMORROW: 'tommrow.png',
  YESTERDAY: 'yesterday.png',
  TIME: 'time.png',
  CLOCK: 'time.png',
  'TIME / CLOCK': 'time.png',
  COME: 'come.png',
  GO: 'go.png',
  STOP: 'stop.png',
  WAIT: 'wait.png',
  'STOP / WAIT': 'stop.png',
  LEARN: 'learn.png',
  SIGN: 'sign.png',
  LANGUAGE: 'sign.png',
  'SIGN / LANGUAGE': 'sign.png',
  LISTEN: 'listen.png',
  HEAR: 'listen.png',
  'LISTEN / HEAR': 'listen.png',
  SEE: 'see.png',
  LOOK: 'see.png',
  'SEE / LOOK': 'see.png',
  GIVE: 'give.png',
  TAKE: 'take.png',
  UNDERSTAND: 'understand.png',
  HAPPY: 'happy.png',
  SAD: 'sad.png',
  SICK: 'sick.png',
  PAIN: 'pain.png',
  'SICK / PAIN': 'sick.png',
  FINISH: 'finish.png',
  DONE: 'finish.png',
  'FINISH / DONE': 'finish.png',

  // Alphabet A-Z
  A: 'a.png', 'LETTER A': 'a.png',
  B: 'b.png', 'LETTER B': 'b.png',
  C: 'c.png', 'LETTER C': 'c.png',
  D: 'd.png', 'LETTER D': 'd.png',
  E: 'e.png', 'LETTER E': 'e.png',
  F: 'f.png', 'LETTER F': 'f.png',
  G: 'g.png', 'LETTER G': 'g.png',
  H: 'h.png', 'LETTER H': 'h.png',
  I: 'i.png', 'LETTER I': 'i.png',
  J: 'j.png', 'LETTER J': 'j.png',
  K: 'k.png', 'LETTER K': 'k.png',
  L: 'l.png', 'LETTER L': 'l.png',
  M: 'm.png', 'LETTER M': 'm.png',
  N: 'n.png', 'LETTER N': 'n.png',
  O: 'o.png', 'LETTER O': 'o.png',
  P: 'p.png', 'LETTER P': 'p.png',
  Q: 'q.png', 'LETTER Q': 'q.png',
  R: 'r.png', 'LETTER R': 'r.png',
  S: 's.png', 'LETTER S': 's.png',
  T: 't.png', 'LETTER T': 't.png',
  U: 'u.png', 'LETTER U': 'u.png',
  V: 'v.png', 'LETTER V': 'v.png',
  W: 'w.png', 'LETTER W': 'w.png',
  X: 'x.png', 'LETTER X': 'x.png',
  Y: 'y.png', 'LETTER Y': 'y.png',
  Z: 'z.png', 'LETTER Z': 'z.png',

  // Numbers 0-9 (.jpeg assets)
  '0': '0.jpeg', 'NUMBER 0': '0.jpeg', ZERO: '0.jpeg',
  '1': '1.jpeg', 'NUMBER 1': '1.jpeg', ONE: '1.jpeg',
  '2': '2.jpeg', 'NUMBER 2': '2.jpeg', TWO: '2.jpeg',
  '3': '3.jpeg', 'NUMBER 3': '3.jpeg', THREE: '3.jpeg',
  '4': '4.jpeg', 'NUMBER 4': '4.jpeg', FOUR: '4.jpeg',
  '5': '5.jpeg', 'NUMBER 5': '5.jpeg', FIVE: '5.jpeg',
  '6': '6.jpeg', 'NUMBER 6': '6.jpeg', SIX: '6.jpeg',
  '7': '7.jpeg', 'NUMBER 7': '7.jpeg', SEVEN: '7.jpeg',
  '8': '8.jpeg', 'NUMBER 8': '8.jpeg', EIGHT: '8.jpeg',
  '9': '9.jpeg', 'NUMBER 9': '9.jpeg', NINE: '9.jpeg',
  '10': '10.jpeg', 'NUMBER 10': '10.jpeg', TEN: '10.jpeg',
  '20': '20.png', 'NUMBER 20': '20.png', TWENTY: '20.png',
  '50': '50.jpeg', 'NUMBER 50': '50.jpeg', FIFTY: '50.jpeg',
  '100': '100.jpeg', 'NUMBER 100': '100.jpeg', HUNDRED: '100.jpeg'
};

export function resolveSignImageFile(pose = {}, signLabel = '') {
  const raw = String(
    signLabel ||
      pose.label ||
      pose.word ||
      pose.letter ||
      pose.name ||
      pose.title ||
      pose.sign ||
      pose.id ||
      ''
  )
    .trim()
    .toUpperCase();

  const pickIfKnown = (candidate) => {
    if (!candidate) return null;
    if (KNOWN_SIGN_FILES.has(candidate)) return candidate;
    return null;
  };

  if (raw) {
    const direct = pickIfKnown(SIGN_IMAGE_MAP[raw]);
    if (direct) return direct;

    const cleaned = raw
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/^ISL\s*[•\-:|]\s*/i, '')
      .replace(/^(?:LETTER|NUMBER|SIGN)\s+/i, '')
      .split('/')[0]
      .trim();

    if (/^[0-9]+$/.test(cleaned)) {
      return pickIfKnown(`${cleaned}.jpeg`) || pickIfKnown(`${cleaned}.png`);
    }
    if (WORD_TO_DIGIT[cleaned]) {
      const d = WORD_TO_DIGIT[cleaned];
      return pickIfKnown(`${d}.jpeg`) || pickIfKnown(`${d}.png`);
    }
    if (SIGN_IMAGE_MAP[cleaned]) {
      const hit = pickIfKnown(SIGN_IMAGE_MAP[cleaned]);
      if (hit) return hit;
    }

    const slug = cleaned
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    if (WORD_TO_DIGIT[slug.toUpperCase()]) {
      const d = WORD_TO_DIGIT[slug.toUpperCase()];
      return pickIfKnown(`${d}.jpeg`) || pickIfKnown(`${d}.png`);
    }
    if (SIGN_IMAGE_MAP[slug.toUpperCase()]) {
      const hit = pickIfKnown(SIGN_IMAGE_MAP[slug.toUpperCase()]);
      if (hit) return hit;
    }
    return pickIfKnown(`${slug}.png`) || pickIfKnown(`${slug}.jpeg`);
  }

  const isTwoHand = Boolean(pose.twoHand || pose.hands === 2);
  const { thumb, index, middle, ring, pinky, motion } = pose;

  if (isTwoHand) {
    if (motion === 'circle') return 'family.png';
    if (thumb === 'up' && index === 'down') return 'help.png';
    return 'namaste.png';
  }
  if ((thumb === 'pinch' || index === 'pinch') && middle === 'up' && ring === 'up' && pinky === 'up') {
    return 'f.png';
  }
  if (thumb === 'out' && index === 'up' && middle === 'down' && ring === 'down' && pinky === 'up') {
    return 'i_love_you.png';
  }
  if (motion === 'wave' && (index === 'spread' || middle === 'spread')) {
    return 'hello.png';
  }
  if (motion === 'forward' && index === 'up' && middle === 'up' && ring === 'up' && pinky === 'up') {
    return 'thank_you.png';
  }
  if (index === 'down' && middle === 'down' && ring === 'down' && pinky === 'down' && (!motion || motion === 'none')) {
    return 'a.png';
  }
  if (thumb === 'in' && index === 'up' && middle === 'up' && ring === 'up' && pinky === 'up' && (!motion || motion === 'none')) {
    return 'b.png';
  }
  if (index === 'half' && middle === 'half' && ring === 'half' && pinky === 'half' && (!motion || motion === 'none')) {
    return 'c.png';
  }

  return null;
}

export function getSignImageUrl(pose = {}, signLabel = '') {
  const file = resolveSignImageFile(pose, signLabel);
  return file ? `${SIGNS_BASE_PATH}/${file}` : null;
}

function renderMotionOverlay(motion) {
  if (!motion || motion === 'none') return '';

  if (motion === 'wave') {
    return `
      <g fill="none" stroke="#8C6BB1" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">
        <path d="M132 34 C144 26, 156 30, 166 24" />
        <polyline points="138,25 130,35 142,39" />
        <polyline points="159,20 168,23 163,32" />
        <path d="M44 68 C38 82, 38 96, 44 110" stroke-width="2.2" opacity="0.55" />
      </g>
    `;
  }

  if (motion === 'forward') {
    return `
      <g fill="none" stroke="#8C6BB1" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.92">
        <path d="M136 94 C154 106, 162 122, 164 140" />
        <polyline points="155,134 164,143 171,132" />
      </g>
    `;
  }

  if (motion === 'circle') {
    return `
      <g fill="none" stroke="#8C6BB1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">
        <path d="M74 36 C92 26, 114 26, 130 36" />
        <polyline points="123,29 132,37 121,41" />
        <path d="M130 164 C112 174, 90 174, 74 164" />
        <polyline points="81,171 72,163 83,159" />
      </g>
    `;
  }

  if (motion === 'nod') {
    return `
      <g fill="none" stroke="#8C6BB1" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">
        <path d="M144 62 C152 80, 152 102, 144 120" />
        <polyline points="138,112 144,122 152,113" />
      </g>
    `;
  }

  return '';
}

function renderSingleDetailedHand(pose = {}, uid) {
  const thumb = pose.thumb || 'out';
  const index = pose.index || 'up';
  const middle = pose.middle || 'up';
  const ring = pose.ring || 'up';
  const pinky = pose.pinky || 'up';

  const fingerSpecs = [
    { key: 'index', state: index, baseX: 72, baseY: 96, spreadAngle: -10, len: 56, width: 14 },
    { key: 'middle', state: middle, baseX: 89, baseY: 93, spreadAngle: -2, len: 62, width: 14.5 },
    { key: 'ring', state: ring, baseX: 106, baseY: 96, spreadAngle: 6, len: 57, width: 14 },
    { key: 'pinky', state: pinky, baseX: 122, baseY: 103, spreadAngle: 14, len: 46, width: 12.5 }
  ];

  const renderFinger = (f) => {
    const angle = f.state === 'spread' ? f.spreadAngle : f.spreadAngle * 0.22;
    const isCurled = f.state === 'down';
    const isHalf = f.state === 'half' || f.state === 'pinch';

    if (isCurled) {
      return `
        <g transform="translate(${f.baseX}, ${f.baseY}) rotate(${angle * 0.3})">
          <rect x="${-f.width / 2}" y="-6" width="${f.width}" height="24" rx="${f.width / 2}"
            fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.6" />
          <path d="M${-f.width * 0.32} 7 Q0 10 ${f.width * 0.32} 7" fill="none" stroke="#9E6647" stroke-width="1.2" stroke-linecap="round" />
        </g>
      `;
    }

    if (isHalf) {
      const hLen = f.len * 0.62;
      return `
        <g transform="translate(${f.baseX}, ${f.baseY}) rotate(${angle})">
          <path d="M${-f.width / 2} 4 L${-f.width * 0.44} ${-hLen + 8} Q0 ${-hLen - 6} ${f.width * 0.44} ${-hLen + 8} L${f.width / 2} 4 Z"
            fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M${-f.width * 0.28} ${-hLen * 0.52} Q0 ${-hLen * 0.56} ${f.width * 0.28} ${-hLen * 0.52}"
            fill="none" stroke="#A66D4E" stroke-width="1.15" stroke-linecap="round" />
        </g>
      `;
    }

    return `
      <g transform="translate(${f.baseX}, ${f.baseY}) rotate(${angle})">
        <rect x="${-f.width / 2}" y="${-f.len}" width="${f.width}" height="${f.len + 6}" rx="${f.width / 2}"
          fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.6" />
        <path d="M${-f.width * 0.28} ${-f.len * 0.36} Q0 ${-f.len * 0.39} ${f.width * 0.28} ${-f.len * 0.36}"
          fill="none" stroke="#A66D4E" stroke-width="1.15" stroke-linecap="round" />
        <path d="M${-f.width * 0.26} ${-f.len * 0.68} Q0 ${-f.len * 0.71} ${f.width * 0.26} ${-f.len * 0.68}"
          fill="none" stroke="#A66D4E" stroke-width="1.15" stroke-linecap="round" />
        <ellipse cx="0" cy="${-f.len + 6.5}" rx="${f.width * 0.26}" ry="4.2" fill="#FBE5D6" opacity="0.65" />
      </g>
    `;
  };

  let thumbSvg = '';
  if (thumb === 'out' || thumb === 'up') {
    const tAngle = thumb === 'up' ? -24 : -48;
    thumbSvg = `
      <g transform="translate(64, 134) rotate(${tAngle})">
        <rect x="-8" y="-42" width="16" height="46" rx="8"
          fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.6" />
        <path d="M-4 -20 Q0 -23 4 -20" fill="none" stroke="#A66D4E" stroke-width="1.2" stroke-linecap="round" />
        <ellipse cx="0" cy="-35" rx="4.2" ry="4.8" fill="#FBE5D6" opacity="0.65" />
      </g>
    `;
  } else {
    thumbSvg = `
      <g transform="translate(68, 122) rotate(32)">
        <rect x="-7.5" y="-26" width="15" height="32" rx="7.5"
          fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.6" />
      </g>
    `;
  }

  return `
    <g filter="url(#softShadow_${uid})">
      <path d="M74 152 L72 186 L122 186 L120 152 Z"
        fill="url(#wristGrad_${uid})" stroke="#8C583A" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M84 162 L83 184 M110 162 L111 184" stroke="#B57B5B" stroke-width="1.1" opacity="0.55" />
      ${fingerSpecs.map(renderFinger).join('')}
      <path d="M62 106 C60 94, 72 88, 97 88 C122 88, 132 95, 130 112 L126 144 C124 156, 112 162, 96 162 C78 162, 65 154, 62 138 Z"
        fill="url(#palmGrad_${uid})" stroke="#8C583A" stroke-width="1.7" stroke-linejoin="round" />
      <path d="M74 114 C88 111, 106 113, 120 121" fill="none" stroke="#A66D4E" stroke-width="1.35" stroke-linecap="round" opacity="0.72" />
      <path d="M71 126 C86 127, 102 133, 113 145" fill="none" stroke="#A66D4E" stroke-width="1.35" stroke-linecap="round" opacity="0.68" />
      <path d="M82 148 C91 142, 99 135, 103 125" fill="none" stroke="#A66D4E" stroke-width="1.2" stroke-linecap="round" opacity="0.55" />
      ${thumbSvg}
      <g>
        <circle cx="72" cy="100" r="3.4" fill="#63B3ED" stroke="#FFFFFF" stroke-width="1.1" />
        <circle cx="89" cy="97" r="3.4" fill="#63B3ED" stroke="#FFFFFF" stroke-width="1.1" />
        <circle cx="106" cy="100" r="3.4" fill="#63B3ED" stroke="#FFFFFF" stroke-width="1.1" />
        <circle cx="121" cy="106" r="3.4" fill="#63B3ED" stroke="#FFFFFF" stroke-width="1.1" />
        <circle cx="67" cy="136" r="3.4" fill="#63B3ED" stroke="#FFFFFF" stroke-width="1.1" />
      </g>
    </g>
  `;
}

function renderTwoHandComposition(pose = {}, uid) {
  const motion = pose.motion || 'nod';
  if (motion === 'circle') {
    return `
      <g filter="url(#softShadow_${uid})">
        <g transform="translate(-34, 6) scale(0.86)">
          ${renderSingleDetailedHand({ thumb: 'pinch', index: 'pinch', middle: 'spread', ring: 'spread', pinky: 'spread' }, uid)}
        </g>
        <g transform="translate(234, 6) scale(-0.86, 0.86)">
          ${renderSingleDetailedHand({ thumb: 'pinch', index: 'pinch', middle: 'spread', ring: 'spread', pinky: 'spread' }, uid)}
        </g>
      </g>
    `;
  }

  return `
    <g filter="url(#softShadow_${uid})">
      <ellipse cx="100" cy="105" rx="46" ry="56" fill="#F6D399" opacity="0.28" />
      <g transform="translate(88, 152) rotate(-14)">
        <path d="M-16 0 L-18 34 L6 34 L4 0 Z" fill="url(#wristGrad_${uid})" stroke="#8C583A" stroke-width="1.5" />
        <path d="M-22 -14 C-24 -56, -12 -96, 2 -106 C8 -108, 12 -96, 10 -66 L8 2 Z"
          fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.7" stroke-linejoin="round" />
        <path d="M-12 -52 L-6 -84 M-5 -54 L0 -92" stroke="#A66D4E" stroke-width="1.15" stroke-linecap="round" opacity="0.7" />
      </g>
      <g transform="translate(112, 152) rotate(14)">
        <path d="M-4 0 L-6 34 L18 34 L16 0 Z" fill="url(#wristGrad_${uid})" stroke="#8C583A" stroke-width="1.5" />
        <path d="M22 -14 C24 -56, 12 -96, -2 -106 C-8 -108, -12 -96, -10 -66 L-8 2 Z"
          fill="url(#skinGrad_${uid})" stroke="#8C583A" stroke-width="1.7" stroke-linejoin="round" />
        <path d="M12 -52 L6 -84 M5 -54 L0 -92" stroke="#A66D4E" stroke-width="1.15" stroke-linecap="round" opacity="0.7" />
      </g>
    </g>
  `;
}

export function createHandSVG(pose = {}, signLabel = '') {
  const uid = nextUid('hand');
  const key = String(signLabel || pose.label || pose.word || '')
    .trim()
    .toUpperCase();
  const isTwoHand = Boolean(pose.twoHand || pose.hands === 2);
  const innerArt = isTwoHand
    ? renderTwoHandComposition(pose, uid)
    : renderSingleDetailedHand(pose, uid);

  const badgeTag = pose?.badge
    ? `<rect x="14" y="14" rx="10" width="44" height="24" fill="#3B185F" opacity="0.92" />
       <text x="36" y="30" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">${String(pose.badge).slice(0, 4)}</text>`
    : '';

  const fallbackSvg = `
    <svg viewBox="0 0 200 200" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${key || 'ISL Hand Posture'}">
      <defs>
        <linearGradient id="skinGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FAD3B8" />
          <stop offset="55%" stop-color="#EEB693" />
          <stop offset="100%" stop-color="#D99873" />
        </linearGradient>
        <linearGradient id="palmGrad_${uid}" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stop-color="#FBE0CC" />
          <stop offset="60%" stop-color="#F1BC9B" />
          <stop offset="100%" stop-color="#DC9C77" />
        </linearGradient>
        <linearGradient id="wristGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#DF9E79" />
          <stop offset="50%" stop-color="#F2BF9E" />
          <stop offset="100%" stop-color="#D6926C" />
        </linearGradient>
        <filter id="softShadow_${uid}" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#3B185F" flood-opacity="0.16" />
        </filter>
      </defs>

      ${innerArt}
      ${renderMotionOverlay(pose.motion)}
      ${badgeTag}
    </svg>
  `;

  const imageFile = resolveSignImageFile(pose, signLabel);
  if (!imageFile) return fallbackSvg;

  const imgSrc = `${SIGNS_BASE_PATH}/${imageFile}`;

  return `
    <div class="w-full h-full flex items-center justify-center overflow-hidden">
      <img
        src="${imgSrc}"
        alt="${key || imageFile} ISL sign"
        loading="lazy"
        decoding="async"
        class="w-full h-full object-contain rounded-xl"
        onerror="
          this.style.display = 'none';
          if (this.nextElementSibling) this.nextElementSibling.style.display = 'flex';
        "
      />
      <div class="w-full h-full items-center justify-center" style="display:none;">
        ${fallbackSvg}
      </div>
    </div>
  `;
}

export function renderSignVisual(item, fallbackPose = null, fallbackLabel = '') {
  if (item && typeof item === 'object') {
    const pose = item.pose || fallbackPose || {};
    const label = item.word || item.title || item.shortLabel || item.id || fallbackLabel;
    return createHandSVG(pose, label);
  }
  return createHandSVG(fallbackPose || {}, fallbackLabel || String(item || ''));
}