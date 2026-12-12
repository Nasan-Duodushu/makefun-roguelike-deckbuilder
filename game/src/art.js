// art.js — original inline-SVG artwork: pest creatures, the conductor,
// the flower train and seasonal scenery. No external images anywhere.

function eyes(x1, x2, y, r = 4) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="#263238"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#263238"/>` +
    `<circle cx="${x1 + 1.5}" cy="${y - 1.5}" r="${r * 0.35}" fill="#fff"/><circle cx="${x2 + 1.5}" cy="${y - 1.5}" r="${r * 0.35}" fill="#fff"/>`;
}

function cheeks(x1, x2, y) {
  return `<ellipse cx="${x1}" cy="${y}" rx="7" ry="4.5" fill="#ff9eb5" opacity="0.75"/><ellipse cx="${x2}" cy="${y}" rx="7" ry="4.5" fill="#ff9eb5" opacity="0.75"/>`;
}

// Each pest is a 120x120 viewBox drawing built from simple shapes.
export function creatureArt(kind, color) {
  const c = color || "#8bc34a";
  let body = "";
  switch (kind) {
    case "aphid":
      body = `<ellipse cx="60" cy="72" rx="34" ry="30" fill="${c}"/>
        <path d="M42 46 Q30 22 18 18 M78 46 Q90 22 102 18" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="18" cy="18" r="6" fill="#558b2f"/><circle cx="102" cy="18" r="6" fill="#558b2f"/>
        <path d="M34 66 Q60 78 86 66 M36 84 Q60 94 84 84" stroke="#558b2f" stroke-width="3" fill="none" opacity="0.6"/>
        ${eyes(48, 72, 62)}${cheeks(38, 82, 74)}
        <path d="M52 80 Q60 74 68 80" stroke="#263238" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      break;
    case "snail":
      body = `<path d="M14 96 Q14 70 44 68 L92 68 Q106 68 106 82 L106 96 Z" fill="#ffe0b2"/>
        <circle cx="48" cy="58" r="34" fill="${c}"/><circle cx="48" cy="58" r="23" fill="#ffcc80"/><circle cx="48" cy="58" r="12" fill="${c}"/>
        <path d="M92 68 Q96 44 104 38 M84 68 Q84 46 90 38" stroke="#ffe0b2" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="105" cy="36" r="6" fill="#263238"/><circle cx="91" cy="36" r="6" fill="#263238"/>
        <path d="M88 84 Q96 88 102 84" stroke="#263238" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      break;
    case "crow":
      body = `<ellipse cx="60" cy="70" rx="32" ry="34" fill="${c}"/>
        <path d="M30 78 Q6 92 12 108 Q30 104 40 92 Z" fill="#283593"/>
        <ellipse cx="44" cy="74" rx="13" ry="22" fill="#3949ab" transform="rotate(18 44 74)"/>
        <circle cx="66" cy="38" r="20" fill="${c}"/>
        <path d="M82 38 L108 46 L82 54 Z" fill="#ffb300"/>
        <rect x="48" y="10" width="36" height="9" rx="4" fill="#263238"/><rect x="56" y="-2" width="20" height="14" rx="3" fill="#37474f"/>
        ${eyes(60, 74, 36, 3.5)}`;
      break;
    case "mole":
      body = `<ellipse cx="60" cy="74" rx="36" ry="30" fill="${c}"/>
        <ellipse cx="60" cy="84" rx="20" ry="15" fill="#d7ccc8"/>
        <path d="M26 88 L8 98 M94 88 L112 98" stroke="#8d6e63" stroke-width="8" stroke-linecap="round"/>
        <circle cx="60" cy="66" r="7" fill="#f48fb1"/>
        ${eyes(44, 76, 54, 3.5)}
        <path d="M40 34 Q60 22 80 34 L76 44 Q60 36 44 44 Z" fill="#fdd835"/>
        <rect x="52" y="84" width="16" height="10" rx="2" fill="#fff" stroke="#bcaaa4"/>`;
      break;
    case "bee":
      body = `<ellipse cx="38" cy="38" rx="20" ry="11" fill="#e1f5fe" opacity="0.9" transform="rotate(-28 38 38)"/>
        <ellipse cx="84" cy="38" rx="20" ry="11" fill="#e1f5fe" opacity="0.9" transform="rotate(28 84 38)"/>
        <ellipse cx="60" cy="72" rx="32" ry="32" fill="${c}"/>
        <path d="M34 58 Q60 68 86 58 L86 72 Q60 82 34 72 Z M38 88 Q60 97 82 88 L78 100 Q60 107 42 100 Z" fill="#37474f"/>
        <path d="M60 104 L60 116" stroke="#37474f" stroke-width="5" stroke-linecap="round"/>
        ${eyes(48, 72, 56)}${cheeks(38, 82, 66)}
        <path d="M54 66 Q60 62 66 66" stroke="#263238" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      break;
    case "frog":
      body = `<ellipse cx="60" cy="78" rx="38" ry="28" fill="${c}"/>
        <ellipse cx="60" cy="88" rx="22" ry="15" fill="#e0f2f1"/>
        <circle cx="38" cy="44" r="13" fill="${c}"/><circle cx="82" cy="44" r="13" fill="${c}"/>
        <circle cx="38" cy="44" r="8" fill="#fff"/><circle cx="82" cy="44" r="8" fill="#fff"/>
        ${eyes(38, 82, 44, 4.5)}${cheeks(30, 90, 72)}
        <path d="M42 68 Q60 80 78 68" stroke="#263238" stroke-width="3" fill="none" stroke-linecap="round"/>
        <rect x="44" y="20" width="32" height="8" rx="4" fill="#00695c"/><rect x="52" y="8" width="16" height="14" rx="3" fill="#00897b"/>`;
      break;
    case "moth":
      body = `<ellipse cx="30" cy="58" rx="26" ry="36" fill="${c}" opacity="0.85" transform="rotate(24 30 58)"/>
        <ellipse cx="90" cy="58" rx="26" ry="36" fill="${c}" opacity="0.85" transform="rotate(-24 90 58)"/>
        <circle cx="28" cy="52" r="8" fill="#f3e5f5"/><circle cx="92" cy="52" r="8" fill="#f3e5f5"/>
        <ellipse cx="60" cy="70" rx="17" ry="34" fill="#7b1fa2"/>
        <path d="M52 40 Q40 18 28 14 M68 40 Q80 18 92 14" stroke="#7b1fa2" stroke-width="4" fill="none" stroke-linecap="round"/>
        ${eyes(53, 67, 56, 3.5)}${cheeks(46, 74, 66)}`;
      break;
    case "weed":
      body = `<path d="M60 108 Q52 70 40 44 M60 108 Q62 64 60 34 M60 108 Q72 68 84 42" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M40 48 Q18 40 12 20 Q34 24 44 38 Z M84 46 Q106 38 110 16 Q88 22 80 36 Z M60 38 Q48 14 60 2 Q74 16 64 38 Z" fill="#7cb342"/>
        <circle cx="60" cy="66" r="21" fill="${c}"/>
        ${eyes(52, 68, 62, 3.5)}
        <path d="M50 78 Q60 72 70 78" stroke="#263238" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M34 84 L16 74 M86 84 L104 74" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`;
      break;
    case "hail":
      body = `<path d="M60 6 L88 34 L102 72 L82 108 L38 108 L18 72 L32 34 Z" fill="${c}" opacity="0.92"/>
        <path d="M60 6 L60 108 M18 72 L102 72 M32 34 L88 34" stroke="#e1f5fe" stroke-width="3" opacity="0.8"/>
        ${eyes(47, 73, 58)}${cheeks(36, 84, 70)}
        <path d="M52 80 Q60 86 68 80" stroke="#01579b" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      break;
    case "baron":
      body = `<path d="M60 112 Q44 76 30 52 M60 112 Q60 70 60 40 M60 112 Q78 76 92 50" stroke="#4a148c" stroke-width="11" fill="none" stroke-linecap="round"/>
        <path d="M30 54 L12 34 M34 68 L14 60 M92 52 L110 32 M88 68 L108 60 M60 42 L60 16" stroke="#6a1b9a" stroke-width="6" stroke-linecap="round"/>
        <circle cx="60" cy="66" r="27" fill="${c}"/>
        <path d="M38 44 L46 24 L56 40 L64 20 L72 40 L82 24 L84 46 Q60 36 38 44 Z" fill="#fdd835"/>
        ${eyes(50, 70, 62, 4)}
        <path d="M46 82 Q60 74 74 82" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <circle cx="60" cy="96" r="6" fill="#e040fb"/>`;
      break;
    default:
      body = `<circle cx="60" cy="64" r="36" fill="${c}"/>${eyes(47, 73, 58)}`;
  }
  return `<svg viewBox="0 0 120 120" class="creature-svg" aria-hidden="true">${body}</svg>`;
}

// The conductor-gardener: cap, scarf, watering can, big smile.
export function conductorArt() {
  return `<svg viewBox="0 0 140 160" class="conductor-svg" aria-hidden="true">
    <ellipse cx="70" cy="150" rx="42" ry="8" fill="#000" opacity="0.12"/>
    <path d="M48 96 L44 146 L62 146 L66 108 L74 108 L78 146 L96 146 L92 96 Z" fill="#33691e"/>
    <path d="M40 58 Q70 44 100 58 L96 100 Q70 110 44 100 Z" fill="#00897b"/>
    <path d="M44 64 Q20 78 16 100" stroke="#00897b" stroke-width="13" fill="none" stroke-linecap="round"/>
    <path d="M96 64 Q118 74 122 92" stroke="#00897b" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="70" cy="38" r="26" fill="#ffcc9e"/>
    <path d="M42 34 Q44 8 70 8 Q96 8 98 34 Q70 24 42 34 Z" fill="#2e7d32"/>
    <rect x="40" y="30" width="60" height="8" rx="4" fill="#1b5e20"/>
    <circle cx="70" cy="20" r="6" fill="#fdd835"/>
    <path d="M50 58 Q70 68 90 58 L88 72 Q70 80 52 72 Z" fill="#e86aa8"/>
    ${eyes(60, 80, 40, 3.5)}${cheeks(50, 90, 50)}
    <path d="M61 52 Q70 59 79 52" stroke="#263238" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g transform="translate(2 96)"><path d="M6 14 L34 14 L30 38 L10 38 Z" fill="#42a5f5"/><path d="M34 18 L48 8 L52 14 L38 26 Z" fill="#1e88e5"/><circle cx="52" cy="8" r="4" fill="#90caf9"/><path d="M10 14 Q20 2 32 14" stroke="#1e88e5" stroke-width="4" fill="none"/></g>
    <circle cx="122" cy="96" r="9" fill="#fdd835"/><circle cx="122" cy="96" r="4" fill="#f9a825"/>
  </svg>`;
}

// Rolling hills, sun, flower field and the little train — the combat backdrop.
export function sceneryArt(seasonId) {
  const hill = seasonId === "winter" ? "#e8f4fb" : seasonId === "autumn" ? "#f2c078" : "#a5d68a";
  const hill2 = seasonId === "winter" ? "#d3e9f6" : seasonId === "autumn" ? "#e8a558" : "#7fbf5f";
  const flowers = [];
  const cols = ["#e86aa8", "#fdd835", "#ba68c8", "#ff8a65", "#ffffff"];
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % 1280;
    const y = 560 + ((i * 89) % 210);
    flowers.push(`<circle cx="${x}" cy="${y}" r="${4 + (i % 3)}" fill="${cols[i % cols.length]}" opacity="0.9"/>`);
  }
  return `<svg class="scenery" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <circle cx="1130" cy="96" r="52" fill="#fff59d"/><circle cx="1130" cy="96" r="38" fill="#fdd835"/>
    <g fill="#ffffff" opacity="0.92"><ellipse cx="220" cy="90" rx="90" ry="26"/><ellipse cx="290" cy="76" rx="60" ry="22"/>
    <ellipse cx="760" cy="64" rx="80" ry="22"/><ellipse cx="820" cy="52" rx="52" ry="18"/></g>
    <path d="M0 430 Q320 330 640 420 Q960 500 1280 400 L1280 800 L0 800 Z" fill="${hill}"/>
    <path d="M0 540 Q360 460 720 540 Q1040 610 1280 540 L1280 800 L0 800 Z" fill="${hill2}"/>
    ${flowers.join("")}
    <g><rect x="0" y="618" width="1280" height="7" fill="#8d6e63"/><rect x="0" y="636" width="1280" height="7" fill="#8d6e63"/>
    ${Array.from({ length: 22 }, (_, i) => `<rect x="${i * 60 + 8}" y="612" width="12" height="38" rx="3" fill="#a1887f"/>`).join("")}</g>
    <g transform="translate(56 512)">
      <rect x="0" y="26" width="150" height="66" rx="14" fill="#e86aa8"/>
      <rect x="96" y="-6" width="52" height="44" rx="10" fill="#c2185b"/>
      <rect x="104" y="2" width="36" height="26" rx="5" fill="#e1f5fe"/>
      <rect x="14" y="38" width="30" height="26" rx="5" fill="#fff3d6"/><rect x="54" y="38" width="30" height="26" rx="5" fill="#fff3d6"/>
      <rect x="16" y="-16" width="20" height="44" rx="6" fill="#6a1b9a"/>
      <circle cx="26" cy="-26" r="13" fill="#fff" opacity="0.85"/><circle cx="48" cy="-40" r="17" fill="#fff" opacity="0.7"/>
      <path d="M0 92 L-16 108 L14 108 Z" fill="#fdd835"/>
      <circle cx="36" cy="100" r="17" fill="#37474f"/><circle cx="36" cy="100" r="7" fill="#b0bec5"/>
      <circle cx="112" cy="100" r="17" fill="#37474f"/><circle cx="112" cy="100" r="7" fill="#b0bec5"/>
      <circle cx="20" cy="18" r="7" fill="#fdd835"/><circle cx="44" cy="12" r="6" fill="#ba68c8"/><circle cx="66" cy="18" r="7" fill="#ff8a65"/>
    </g>
  </svg>`;
}
