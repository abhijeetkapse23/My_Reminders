// Generates app icons from inline SVG. Run: node scripts/make-icons.mjs (needs `sharp`).
import sharp from 'sharp';
const bell = (stroke, sw = 34) => `
  <g fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M512 250 c-120 0 -200 92 -200 214 v118 c0 46 -22 86 -58 116 h516 c-36 -30 -58 -70 -58 -116 v-118 c0 -122 -80 -214 -200 -214 z"/>
    <path d="M512 250 v-46"/>
    <path d="M452 760 c10 34 34 56 60 56 s50 -22 60 -56"/>
  </g>`;
const gold = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#F0D7A2"/><stop offset=".55" stop-color="#D6B370"/><stop offset="1" stop-color="#9C7A3C"/></linearGradient>
  <radialGradient id="bg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#1D1B19"/><stop offset="1" stop-color="#0A0A0D"/></radialGradient></defs>`;
const svg = (body, bg = true) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${gold}
  ${bg ? '<rect width="1024" height="1024" fill="url(#bg)"/>' : ''}${body}</svg>`);
const ring = '<circle cx="512" cy="512" r="380" fill="none" stroke="url(#g)" stroke-width="6" opacity=".55"/>';
const scaled = (inner, s) => `<g transform="translate(512 512) scale(${s}) translate(-512 -512)">${inner}</g>`;

await sharp(svg(ring + bell('url(#g)'))).png().toFile('assets/icon.png');
await sharp(svg(scaled(ring + bell('url(#g)'), 0.62), false)).png().toFile('assets/adaptive-icon.png');
await sharp(svg(scaled(bell('url(#g)', 30), 0.9), false)).resize(512, 512).png().toFile('assets/splash-icon.png');
await sharp(svg(bell('#FFFFFF', 60), false)).resize(96, 96).png().toFile('assets/notification-icon.png');
await sharp(svg(ring + bell('url(#g)'))).resize(48, 48).png().toFile('assets/favicon.png');
console.log('icons written');
