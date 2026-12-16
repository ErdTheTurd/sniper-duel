const GLYPHS = {
  S: ["011110", "110000", "110000", "011100", "000011", "000011", "011110"],
  N: ["110011", "111011", "111011", "110111", "110111", "110011", "110011"],
  I: ["111111", "001100", "001100", "001100", "001100", "001100", "111111"],
  P: ["111110", "110011", "110011", "111110", "110000", "110000", "110000"],
  E: ["111111", "110000", "110000", "111100", "110000", "110000", "111111"],
  R: ["111110", "110011", "110011", "111110", "110110", "110011", "110011"],
  D: ["111100", "110011", "110011", "110011", "110011", "110011", "111100"],
  U: ["110011", "110011", "110011", "110011", "110011", "110011", "011110"],
  L: ["110000", "110000", "110000", "110000", "110000", "110000", "111111"],
};

function stampWord(set, word, x, y) {
  let cursor = x;
  for (const ch of word) {
    const rows = GLYPHS[ch];
    rows.forEach((row, py) => {
      for (let px = 0; px < row.length; px++) {
        if (row[px] === "1") set(cursor + px, y + py);
      }
    });
    cursor += rows[0].length + 1;
  }
  return cursor;
}

function wordWidth(word) {
  return word.split("").reduce((sum, ch, i) => sum + GLYPHS[ch][0].length + (i ? 1 : 0), 0);
}

export function logoScale() {
  const h = window.innerHeight || 720;
  if (h >= 1400) return 10;
  if (h >= 1000) return 8;
  return 6;
}

export function drawLogo(canvas) {
  const scale = logoScale();
  const top = "SNIPER";
  const bot = "DUEL";
  const gap = 2;
  const letterH = 7;
  const origin = 26;
  const width = origin + Math.max(wordWidth(top), wordWidth(bot));
  const height = letterH + gap + letterH;
  const pad = 2;
  const pxW = width + pad * 2;
  const pxH = height + pad * 2;
  const dots = new Set();
  const mark = (x, y) => dots.add(`${x + pad},${y + pad}`);
  stampWord(mark, top, origin, 0);
  stampWord(mark, bot, origin, letterH + gap);
  const ring = 11;
  for (let y = -ring; y <= ring; y++) {
    for (let x = -ring; x <= ring; x++) {
      const d = x * x + y * y;
      if (d >= 64 && d <= 100) mark(x + ring, y + ring + 1);
      if (Math.abs(x) <= 1 && Math.abs(y) <= 4 && d > 9) mark(x + ring, y + ring + 1);
      if (Math.abs(y) <= 1 && Math.abs(x) <= 4 && d > 9) mark(x + ring, y + ring + 1);
    }
  }

  canvas.width = pxW;
  canvas.height = pxH;
  canvas.style.width = `${pxW * scale}px`;
  canvas.style.height = `${pxH * scale}px`;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, pxW, pxH);
  const paint = (ox, oy, color) => {
    ctx.fillStyle = color;
    dots.forEach((key) => {
      const [x, y] = key.split(",").map(Number);
      ctx.fillRect(x + ox, y + oy, 1, 1);
    });
  };
  paint(1, 1, "#3a2418");
  paint(1, 0, "#1c1612");
  paint(-1, 0, "#1c1612");
  paint(0, 1, "#1c1612");
  paint(0, -1, "#1c1612");
  paint(0, 0, "#e6d7b4");
  return scale;
}
