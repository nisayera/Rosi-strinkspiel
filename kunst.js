/* kunst.js – alle Zeichnungen als SVG-Strings. Licht kommt immer von oben (Haengelampe), leicht von links. */
var KUNST = (function () {
  'use strict';
  let zaehler = 0;
  const neu = () => 'ku' + (++zaehler);

  const T = '#2a0d12';                       // Tinte, Konturen
  const F = {
    wand: '#5a1424', wand2: '#3d0b18', holz: '#7a4524', holz2: '#4d2a17', holzL: '#a9683a',
    fl: '#14523f', flD: '#0c382b', flL: '#2b8264', deckel: '#f4e8cb', deckelD: '#d8c49a',
    bier: '#ffc531', bierD: '#e08f1c', bierL: '#ffe39a', schaum: '#fff8e7', schaumD: '#e6d6b4',
    rot: '#d8232f', rotD: '#9d1420', haut: '#f4bf97', hautD: '#d88f69', hautL: '#ffdfbf',
    haar: '#c4562a', haarD: '#8c3417', haarL: '#ee8f4c', gold: '#ffc531', goldD: '#c47a12', lippe: '#c41e35'
  };

  /* ---------- CSS ---------- */
  const css = `
.rosi,.kneipe,.krugfigur,.bombe{display:block;overflow:visible}
.kneipe{overflow:hidden}
.rosi .g{display:none}
.rosi:not([data-laune]) .g-normal,.rosi[data-laune="normal"] .g-normal,.rosi[data-laune="froh"] .g-froh,
.rosi[data-laune="frech"] .g-frech,.rosi[data-laune="schock"] .g-schock{display:block}
.rosi .blinzel{opacity:0;animation:ku-blinzel 4.6s linear infinite}
.rosi .kopf{animation:ku-atmen 4.2s ease-in-out infinite;transform-origin:160px 270px}
.rosi .prost{animation:ku-prost 4.2s ease-in-out infinite;transform-origin:280px 400px}
.rosi[data-laune="froh"] .kopf{animation:ku-lachen .5s ease-in-out infinite}
.rosi[data-laune="froh"] .prost{animation:ku-prosten .9s ease-in-out infinite}
.rosi[data-laune="frech"] .kopf{animation:ku-kess 2.6s ease-in-out infinite}
@keyframes ku-blinzel{0%,94%{opacity:0}95%,98%{opacity:1}99%,100%{opacity:0}}
@keyframes ku-atmen{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes ku-prost{0%,100%{transform:rotate(0)}50%{transform:rotate(-1.6deg)}}
@keyframes ku-lachen{0%,100%{transform:translateY(0) rotate(-1.4deg)}50%{transform:translateY(-5px) rotate(1.4deg)}}
@keyframes ku-prosten{0%,100%{transform:rotate(1deg)}50%{transform:rotate(-5deg)}}
@keyframes ku-kess{0%,100%{transform:rotate(3deg)}50%{transform:rotate(5deg)}}
.krugfigur .bein1,.krugfigur .bein2{transform-origin:50px 90px}
.krugfigur.laeuft .bein1{animation:ku-bein .34s ease-in-out infinite alternate}
.krugfigur.laeuft .bein2{animation:ku-bein .34s ease-in-out infinite alternate-reverse}
.krugfigur.laeuft .leib{animation:ku-huepf .17s ease-in-out infinite alternate}
@keyframes ku-bein{from{transform:rotate(-34deg)}to{transform:rotate(34deg)}}
@keyframes ku-huepf{from{transform:translateY(0) rotate(3deg)}to{transform:translateY(-4px) rotate(5deg)}}
.krugfigur .leib{transform-origin:50px 90px}
.bombe .funke{transform-origin:162px 30px;animation:ku-funke .28s steps(2,jump-none) infinite}
@keyframes ku-funke{from{transform:scale(1) rotate(0)}to{transform:scale(1.22) rotate(22deg)}}
.kf{display:inline-block;width:1em;height:1em;vertical-align:-.12em;fill:currentColor}
.ki{display:block;width:100%;height:100%}
.sk{position:relative;display:inline-block;box-sizing:border-box;width:5em;height:7em;border-radius:.42em;flex:none;
 background:#fffaf0;color:${T};border:.09em solid ${T};box-shadow:0 .18em 0 rgba(20,4,8,.55);overflow:hidden;user-select:none}
.sk svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.sk.rot{color:#c8152a}.sk.schwarz{color:${T}}
.sk text{font-family:var(--text,"Asap Condensed","Arial Narrow",sans-serif);font-weight:700;fill:currentColor}
@media (prefers-reduced-motion:reduce){.rosi *,.krugfigur *,.bombe *{animation:none!important}}
`;
  if (typeof document !== 'undefined' && !document.getElementById('kunst-css')) {
    const st = document.createElement('style');
    st.id = 'kunst-css';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- Kartenfarben ---------- */
  const FP = {
    herz: 'M16 29C5 20.5 1.5 15 1.5 10 1.5 5.600 4.800 2.800 8.700 2.800c3.200 0 5.900 1.900 7.300 4.900 1.400-3 4.100-4.900 7.300-4.900 3.900 0 7.200 2.800 7.200 7.200C30.500 15 27 20.500 16 29z',
    karo: 'M16 1.500C18.800 7 22.800 12 27.500 16 22.800 20 18.800 25 16 30.500 13.200 25 9.200 20 4.500 16 9.200 12 13.200 7 16 1.500z',
    pik: 'M16 1.500C20 8 30 12.500 30 19.200c0 3.700-2.800 6.100-6 6.100-2.700 0-4.800-1.300-6-3.300.3 3.700 1.500 6.400 4 8.500H10c2.500-2.100 3.700-4.800 4-8.500-1.200 2-3.300 3.300-6 3.300-3.200 0-6-2.400-6-6.100C2 12.500 12 8 16 1.500z',
    kreuz: 'M16 1.500a6.700 6.700 0 0 1 5.600 10.400 6.700 6.700 0 1 1-3.700 9.800c.3 3.800 1.500 6.600 4.100 8.800H10c2.600-2.200 3.800-5 4.100-8.800a6.700 6.700 0 1 1-3.700-9.800A6.700 6.700 0 0 1 16 1.500z'
  };
  const fp = f => FP[f] || FP.herz;
  const farbe = f => `<svg class="kf kf-${f}" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="${fp(f)}"/></svg>`;

  /* ---------- Rosi ---------- */
  const AUGE = 'M-15 4C-9-9 6-12 16-4 11 8-5 10-15 4z';
  const AUGEH = 'M-15 3C-8-4 7-6 16-3 11 8-5 10-15 3z';      // halb gesenktes Lid
  // seite: -1 linkes Auge (vom Betrachter), +1 rechtes. Lokal zeigt +x immer nach aussen.
  function auge(x, y, seite, o) {
    const id = neu(), form = o.weit ? 'M-15 2C-12-16 11-17 16-1 12 14-10 15-15 2z' : (o.halb ? AUGEH : AUGE);
    const ix = (o.blick || 0) * seite, iy = o.weit ? -1 : (o.halb ? 0 : -1.500), r = o.weit ? 5.500 : 8;
    const oben = o.weit ? 'M-15 2C-12-16 11-17 16-1L22-6' : (o.halb ? 'M-15 3C-8-4 7-6 16-3L23-9' : 'M-15 4C-9-9 6-12 16-4L23-10');
    const schatten = o.weit ? 'M-15-3C-10-23 14-24 21-7L16-1C11-17-12-16-15 2z' : 'M-15 2C-12-16 12-20 22-9L16-3C6-10-8-8-15 3z';
    return `<g transform="translate(${x} ${y}) scale(${seite} 1)">
<clipPath id="${id}"><path d="${form}"/></clipPath>
<path d="${schatten}" fill="${F.flL}"/>
<path d="${form}" fill="#fffdf6"/>
<g clip-path="url(#${id})"><circle cx="${ix}" cy="${iy}" r="${r}" fill="#3f7d4d"/><circle cx="${ix}" cy="${iy}" r="${o.weit ? 2.600 : 4.300}" fill="${T}"/><path d="M-18-14H20V${o.weit ? -8 : -3}H-18z" fill="${T}" opacity=".16"/></g>
<circle cx="${ix - 2.500 * seite}" cy="${iy - 2.500}" r="${o.weit ? 1.600 : 2.300}" fill="#fff"/>
<path d="${oben}" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-11 6C-4 10 8 9 14 1" fill="none" stroke="${T}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<g class="blinzel"><path d="${o.weit ? 'M-17 2C-13-19 12-20 19-2 13 17-11 18-17 2z' : 'M-17 3C-11-13 10-16 20-7 13 10-5 12-17 3z'}" fill="${F.flL}"/><path d="M-15 5C-6 11 8 10 18 1L23 2" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/></g>
</g>`;
  }
  const zu = (x, y, seite, lachend) => `<g transform="translate(${x} ${y}) scale(${seite} 1)">
<path d="${lachend ? 'M-16 5C-9-10 9-12 17 2 8-3-7-3-16 5z' : 'M-16 0C-10-13 10-16 21-7L17 1C8 9-7 9-16 0z'}" fill="${F.flL}"/>
<path d="${lachend ? 'M-16 6C-8-6 8-7 17 4L23 1' : 'M-16 0C-7 9 8 9 17 1L24 3M10 6L14 11'}" fill="none" stroke="${T}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const braue = d => `<path d="${d}" fill="none" stroke="${T}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#a8431f" stroke-width="5" stroke-linecap="round"/>`;

  const PONY = 'M100 170C94 124 118 92 160 91c44-1 68 32 61 79-6-20-15-33-29-42-20 18-58 20-76 8-8 9-13 19-16 34z';
  const GESICHT = 'M106 148C105 190 114 216 136 236c14 12 34 12 48 0 22-20 31-46 30-88-1-36-22-56-54-56s-53 20-54 56z';

  function rosi() {
    const cg = neu(), ck = neu(), ch = neu(), cb = neu(), ct = neu();
    const mundInnen = '#5a0f1c';
    const cM1 = neu(), cM2 = neu();
    const M_FROH = 'M130 197C146 203 174 203 190 197 192 222 177 234 160 234S128 222 130 197z';
    const M_FRECH = 'M135 211C152 217 174 211 193 193 195 212 179 228 160 227 147 226 138 220 135 211z';
    return `<svg class="rosi" viewBox="0 0 320 420" data-laune="normal" role="img" aria-label="Rosi, die Wirtin" stroke-linejoin="round">
<defs><clipPath id="${cg}"><path d="${GESICHT}"/></clipPath><clipPath id="${ck}"><path d="M64 420C60 376 60 332 80 302c8-9 18-13 28-15 3 20 14 33 32 33 10 0 17-3 20 6 3-9 10-6 20-6 18 0 29-13 32-33 10 2 20 6 28 15 20 30 20 74 16 118z"/></clipPath>
<clipPath id="${ch}"><path d="M92 196C74 172 74 142 88 120 66 88 78 40 116 22 142 6 186 5 210 24c36 20 46 66 26 96 12 24 10 54-8 76z"/></clipPath>
<clipPath id="${cb}"><path d="M262 246h50v66q0 8-8 8h-34q-8 0-8-8z"/></clipPath><clipPath id="${ct}"><path d="M78 298C88 282 108 278 120 288L114 368 74 362z"/></clipPath>
<clipPath id="${cM1}"><path d="${M_FROH}"/></clipPath><clipPath id="${cM2}"><path d="${M_FRECH}"/></clipPath></defs>

<g fill="none" stroke-linecap="round"><path d="M74 326L36 388 70 396" stroke="${T}" stroke-width="37"/><path d="M74 326L36 388 70 396" stroke="${F.haut}" stroke-width="27"/></g>
<g fill="none" stroke-linecap="round"><path d="M244 326L266 400" stroke="${T}" stroke-width="37"/><path d="M244 326L266 400" stroke="${F.hautD}" stroke-width="27"/></g>

<path d="M136 222v36c-12 14-34 20-50 32v44h148v-44c-16-12-38-18-50-32v-36z" fill="${F.haut}" stroke="${T}" stroke-width="5"/>
<path d="M138.500 224h43v34c-6 16-38 14-43-12z" fill="${F.hautD}"/>
<path d="M160 296v24" stroke="${F.hautD}" stroke-width="4" stroke-linecap="round"/>
<path d="M136 247c12 9 36 9 48 0v11c-12 9-36 9-48 0z" fill="${T}"/>
<path d="M160 256l4 3 5-1 1 5 4 3-2 5 2 5-5 2-2 5-5-1-4 3-4-3-5 1-2-5-5-2 2-5-2-5 4-3 1-5 5 1z" transform="translate(1.500 0)" fill="${F.gold}" stroke="${T}" stroke-width="3"/>
<circle cx="160" cy="270" r="4" fill="${F.rot}"/>

<path d="M64 420C60 376 60 332 80 302c8-9 18-13 28-15 3 20 14 33 32 33 10 0 17-3 20 6 3-9 10-6 20-6 18 0 29-13 32-33 10 2 20 6 28 15 20 30 20 74 16 118z" fill="${F.fl}" stroke="${T}" stroke-width="5"/>
<g clip-path="url(#${ck})"><path d="M200 420c22-30 26-80 14-134h60v134z" fill="${F.flD}"/><path d="M100 330c10 14 30 18 46 14M220 330c-10 14-30 18-46 14" fill="none" stroke="${F.flD}" stroke-width="5" stroke-linecap="round"/><path d="M108 290c3 20 14 33 32 33 10 0 17-3 20 6 3-9 10-6 20-6 18 0 29-13 32-33" fill="none" stroke="${F.flL}" stroke-width="6"/></g>
<path d="M54 336c-8-26 8-48 34-48 12 0 18 10 16 26-2 20-10 34-22 38-12 3-24-4-28-16z" fill="${F.fl}" stroke="${T}" stroke-width="5"/><path d="M62 316c2-12 12-20 26-20" fill="none" stroke="${F.flL}" stroke-width="7" stroke-linecap="round"/>
<path d="M266 336c8-26-8-48-34-48-12 0-18 10-16 26 2 20 10 34 22 38 12 3 24-4 28-16z" fill="${F.fl}" stroke="${T}" stroke-width="5"/><path d="M260 336c6-20-2-34-14-38 4 16 0 36-10 50 10 4 20-2 24-12z" fill="${F.flD}"/><path d="M226 296c8-2 16-1 22 3" fill="none" stroke="${F.flL}" stroke-width="7" stroke-linecap="round"/>

<path d="M116 350h88l16 70H100z" fill="${F.schaum}" stroke="${T}" stroke-width="5"/><path d="M178 353h24l14 64h-34z" fill="${F.schaumD}"/><path d="M118 360h84" stroke="${F.rot}" stroke-width="5"/>
<path d="M78 298C88 282 108 278 120 288L114 368 74 362z" fill="${F.schaum}" stroke="${T}" stroke-width="5"/>
<g clip-path="url(#${ct})" stroke="${F.rot}" stroke-width="7" opacity=".9"><path d="M92 280L86 370M108 280L102 370M70 306h54M70 326h54M70 346h54" fill="none"/></g>
<path d="M78 298C88 282 108 278 120 288L114 368 74 362z" fill="none" stroke="${T}" stroke-width="5"/>

<g class="kopf">
<path d="M92 196C74 172 74 142 88 120 66 88 78 40 116 22 142 6 186 5 210 24c36 20 46 66 26 96 12 24 10 54-8 76z" fill="${F.haar}"/>
<g clip-path="url(#${ch})"><path d="M196 10c30 40 22 80-6 110l40 80 30-60V20z" fill="${F.haarD}"/><path d="M84 200c-10-30-8-54 8-76l14 20v56z" fill="${F.haarD}"/>
<path d="M96 66C108 34 140 20 178 24 150 32 122 48 112 84z" fill="${F.haarL}"/>
<path d="M92 104C98 66 130 44 176 46M112 100c10-26 38-40 70-38M222 104c2-34-12-60-44-72" fill="none" stroke="${F.haarD}" stroke-width="5" stroke-linecap="round"/></g>
<path d="M92 196C74 172 74 142 88 120 66 88 78 40 116 22 142 6 186 5 210 24c36 20 46 66 26 96 12 24 10 54-8 76z" fill="none" stroke="${T}" stroke-width="6"/>
<g transform="rotate(-38 226 76)"><path d="M196 69h62l14 7-14 7h-62z" fill="${F.bier}" stroke="${T}" stroke-width="4.500"/><path d="M200 79h56" stroke="${F.bierD}" stroke-width="5"/><path d="M258 70l12 6-12 6z" fill="${F.hautL}"/><path d="M266 73.500l7 2.500-7 2.500z" fill="${T}"/></g>

<g fill="${F.haut}" stroke="${T}" stroke-width="5"><path d="M108 166c-14-6-18 26 4 30z"/><path d="M212 166c14-6 18 26-4 30z"/></g>
<path d="${GESICHT}" fill="${F.haut}"/>
<g clip-path="url(#${cg})"><path d="M216 130c-6 40-16 76-50 114h60V130z" fill="${F.hautD}"/><path d="${PONY}" transform="translate(0 11)" fill="${F.hautD}"/>
<ellipse cx="124" cy="194" rx="14" ry="9" fill="#e4604f" opacity=".5"/><ellipse cx="196" cy="194" rx="13" ry="9" fill="#c94a3f" opacity=".55"/><path d="M114 182c5-6 12-8 20-7" fill="none" stroke="${F.hautL}" stroke-width="0"/></g>
<path d="${GESICHT}" fill="none" stroke="${T}" stroke-width="5"/>
<path d="M161 168c0 10-8 17-6 23 2 5 10 5 13 1" fill="none" stroke="#a9553a" stroke-width="4.500" stroke-linecap="round"/>
<path d="M158 170c0 8-3 12-4 16" fill="none" stroke="${F.hautL}" stroke-width="4" stroke-linecap="round"/>
<circle cx="125" cy="208" r="3.200" fill="${T}"/>

<path d="${PONY}" fill="${F.haar}" stroke="${T}" stroke-width="5"/>
<path d="M112 126c10-18 30-26 54-24-20 4-36 12-44 26z" fill="${F.haarL}"/><path d="M190 124c10-4 16-12 16-14 8 12 12 26 13 44-6-14-15-23-29-30z" fill="${F.haarD}"/><path d="M186 122c-14 10-40 14-58 8" fill="none" stroke="${F.haarD}" stroke-width="4.500" stroke-linecap="round"/>
<path d="M86 122C100 76 220 72 238 120l-8 4C204 90 120 92 96 128z" fill="${F.rot}" stroke="${T}" stroke-width="5"/>
<path d="M200 94c16 5 28 14 33 25l-4 1c-8-10-18-17-30-21z" fill="${F.rotD}"/>
<g fill="${F.schaum}"><circle cx="150" cy="93" r="3.500"/><circle cx="172" cy="92" r="3.500"/><circle cx="194" cy="97" r="3.500"/><circle cx="214" cy="107" r="3.500"/></g>
<path d="M112 94C92 60 70 66 74 86c2 12 20 14 38 8zM118 92c-4-34 22-44 30-28 5 11-10 24-30 28z" fill="${F.rot}" stroke="${T}" stroke-width="5"/><path d="M80 82c8-2 18 2 26 8M124 86c4-10 10-16 16-18" stroke="${F.rotD}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="115" cy="94" r="9" fill="${F.rot}" stroke="${T}" stroke-width="5"/>

<g fill="none"><circle cx="97" cy="216" r="18" stroke="${T}" stroke-width="12"/><circle cx="97" cy="216" r="18" stroke="${F.gold}" stroke-width="6"/><path d="M84 229a18 18 0 0 0 28-3" stroke="${F.goldD}" stroke-width="6"/><circle cx="223" cy="216" r="18" stroke="${T}" stroke-width="12"/><circle cx="223" cy="216" r="18" stroke="${F.gold}" stroke-width="6"/><path d="M210 229a18 18 0 0 0 28-3" stroke="${F.goldD}" stroke-width="6"/></g>

<g class="g g-normal">${braue('M118 153c7-9 20-10 30-4')}${braue('M172 149c10-8 23-7 30 2')}
${auge(136, 168, -1, { halb: 1, blick: 3 })}${auge(184, 168, 1, { halb: 1, blick: 3 })}
<path d="M137 211c8-7 16-9 23-5 7-4 16-4 27-2-8 15-18 19-27 19-10 0-18-4-23-12z" fill="${F.lippe}" stroke="${T}" stroke-width="3.500"/><path d="M138 211c14 4 32 3 48-6" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/><path d="M187 205c4-1 6-4 6-8" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/><path d="M152 217c6 1 11 0 15-1" stroke="#f0808a" stroke-width="3.500" stroke-linecap="round" fill="none"/></g>

<g class="g g-froh">${braue('M116 148c8-10 21-11 31-4')}${braue('M173 144c10-7 23-6 31 4')}
${zu(136, 168, -1, true)}${zu(184, 168, 1, true)}
<path d="${M_FROH}" fill="${mundInnen}"/><g clip-path="url(#${cM1})"><path d="M126 192h68v18c-20 5-48 5-68 0z" fill="#fffdf6"/><ellipse cx="160" cy="236" rx="20" ry="13" fill="#e8636f"/></g>
<path d="${M_FROH}" fill="none" stroke="${T}" stroke-width="10"/><path d="${M_FROH}" fill="none" stroke="${F.lippe}" stroke-width="5.500"/><path d="M124 192c-2 3-2 7-1 10M196 192c2 3 2 7 1 10" stroke="#a9553a" stroke-width="4" fill="none" stroke-linecap="round"/></g>

<g class="g g-frech">${braue('M117 160c10-6 21-5 31 1')}${braue('M171 143c9-13 25-13 33 0')}
${zu(136, 170, -1, false)}${auge(184, 167, 1, { blick: -4 })}
<path d="${M_FRECH}" fill="${mundInnen}"/><g clip-path="url(#${cM2})"><path d="M130 206c22 10 46 2 68-20l2 14c-18 20-44 28-66 20z" fill="#fffdf6"/><path d="M172 206l9-6 3 10-9 5z" fill="${F.gold}" stroke="${T}" stroke-width="1.500"/></g>
<path d="${M_FRECH}" fill="none" stroke="${T}" stroke-width="9.500"/><path d="${M_FRECH}" fill="none" stroke="${F.lippe}" stroke-width="5"/><path d="M197 186c4 2 6 6 5 10" stroke="${T}" stroke-width="4" fill="none" stroke-linecap="round"/></g>

<g class="g g-schock">${braue('M115 142c7-12 21-15 32-8')}${braue('M173 134c11-7 25-4 32 8')}
${auge(136, 169, -1, { weit: 1 })}${auge(184, 169, 1, { weit: 1 })}
<ellipse cx="160" cy="216" rx="12" ry="15" fill="${mundInnen}" stroke="${T}" stroke-width="11"/><ellipse cx="160" cy="216" rx="12" ry="15" fill="none" stroke="${F.lippe}" stroke-width="6"/><path d="M152 224c4-5 12-5 16 0-2 5-14 5-16 0z" fill="#e8636f"/>
<path d="M250 132c8 12 11 17 11 22a11 11 0 0 1-22 0c0-5 3-10 11-22z" fill="#a9dcec" stroke="${T}" stroke-width="4"/></g>
</g>

<g class="prost">
<path d="M264 262h-10q-14 0-14 14v14q0 14 14 14h10" fill="none" stroke="${T}" stroke-width="19"/><path d="M264 262h-10q-14 0-14 14v14q0 14 14 14h10" fill="none" stroke="${F.bierL}" stroke-width="9"/>
<path d="M262 246h50v66q0 8-8 8h-34q-8 0-8-8z" fill="${F.bier}"/>
<g clip-path="url(#${cb})"><path d="M294 240h22v84h-22z" fill="${F.bierD}"/><path d="M271 262v44" stroke="${F.bierL}" stroke-width="7" stroke-linecap="round"/><path d="M286 268v38" stroke="${F.bierD}" stroke-width="4" stroke-linecap="round"/></g>
<path d="M262 246h50v66q0 8-8 8h-34q-8 0-8-8z" fill="none" stroke="${T}" stroke-width="5"/>
<path d="M258 256c-12-4-10-22 4-22 2-14 20-18 27-8 10-6 22 0 21 10 11 3 10 20-2 20-2 14-14 12-14 0-8 6-24 6-36 0z" fill="${F.schaum}" stroke="${T}" stroke-width="5"/><path d="M296 252c8 0 16-2 17-9M268 238c2-6 8-9 14-7" fill="none" stroke="${F.schaumD}" stroke-width="5" stroke-linecap="round"/>
<g fill="none" stroke-linecap="round"><path d="M252 296L286 404" stroke="${T}" stroke-width="37"/><path d="M252 296L286 404" stroke="${F.haut}" stroke-width="27"/><path d="M263 310L294.500 404" stroke="${F.hautD}" stroke-width="9"/></g>
<path d="M230 268c0-9 8-12 15-10l15 3c8 2 8 11 1 12 8 1 8 11 1 12 6 2 6 10-1 11 4 3 2 9-4 9-14 2-27-8-27-37z" fill="${F.haut}" stroke="${T}" stroke-width="5"/><path d="M261 273l-15-1M262 285l-15-1M260 296l-13-1" stroke="${T}" stroke-width="3.500" stroke-linecap="round"/><path d="M257 262l5 1M258 274.500l5 .5M258 286.500l4 .5" stroke="${F.rot}" stroke-width="6" stroke-linecap="round"/>
</g>

<path d="M4 384h312v40H4z" fill="${F.holz}" stroke="${T}" stroke-width="5"/><path d="M7 387h306v8H7z" fill="${F.holzL}"/><path d="M7 408h306v13H7z" fill="${F.holz2}"/>
</svg>`;
  }

  /* ---------- Kneipe ---------- */
  function flasche(x, y, h, w, f, fd, etikett) {     // y = Standflaeche
    const s = h * 0.62, k = w * 0.17, m = x + w / 2;
    return `<path d="M${x} ${y}V${y - s + 14}C${x} ${y - s - 8} ${m - k} ${y - s - 4} ${m - k} ${y - s - 24}V${y - h}H${m + k}V${y - s - 24}C${m + k} ${y - s - 4} ${x + w} ${y - s - 8} ${x + w} ${y - s + 14}V${y}z" fill="${f}" stroke="#1d070c" stroke-width="5"/>
<path d="M${x + w * .68} ${y - 3}V${y - s + 12}H${x + w - 3}V${y - 3}z" fill="${fd}"/><path d="M${x + w * .2} ${y - 12}V${y - s + 18}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".22"/>
<rect x="${m - k - 3}" y="${y - h - 6}" width="${k * 2 + 6}" height="13" rx="3" fill="#a8741f" stroke="#1d070c" stroke-width="4"/>
${etikett ? `<rect x="${x + 3}" y="${y - s * .7}" width="${w - 6}" height="${s * .36}" fill="${etikett}"/>` : ''}`;
  }
  function kruke(x, y, f, fd) {
    return `<path d="M${x + 50} ${y - 60}h14q12 0 12 12v14q0 12-12 12h-14" fill="none" stroke="#1d070c" stroke-width="16"/><path d="M${x + 50} ${y - 60}h14q12 0 12 12v14q0 12-12 12h-14" fill="none" stroke="${f}" stroke-width="7"/>
<path d="M${x} ${y}l5-78h44l5 78z" fill="${f}" stroke="#1d070c" stroke-width="5"/><path d="M${x + 36} ${y - 76}h11l5 74h-14z" fill="${fd}"/><path d="M${x + 3} ${y - 54}h48M${x + 2} ${y - 18}h50" stroke="${fd}" stroke-width="5"/><path d="M${x + 1} ${y - 78}q26-26 52 0z" fill="#8b8172" stroke="#1d070c" stroke-width="5"/><circle cx="${x + 27}" cy="${y - 96}" r="5" fill="#b7ac98" stroke="#1d070c" stroke-width="4"/>`;
  }
  function brett(x, y, w) {
    return `<path d="M${x + 34} ${y + 18}v34q0 8 10 0l22-34zM${x + w - 34} ${y + 18}v34q0 8-10 0l-22-34z" fill="${F.holz2}" stroke="#1d070c" stroke-width="5"/><rect x="${x}" y="${y}" width="${w}" height="20" rx="3" fill="#6a3a1e" stroke="#1d070c" stroke-width="5"/><path d="M${x + 5} ${y + 5}h${w - 10}" stroke="#a5683a" stroke-width="5"/><path d="M${x + 6} ${y + 26}h${w - 12}v12H${x + 6}z" fill="#1d070c" opacity=".35"/>`;
  }
  function kneipe() {
    const wd = neu(), kg = neu(), vg = neu(), st = neu(), hg = neu();
    let tafel = '';
    for (let i = 0; i < 9; i++) {
      const x = -20 + i * 184;
      tafel += `<path d="M${x + 22} 640h140v196H${x + 22}z" fill="#3f2112" stroke="#22100a" stroke-width="6"/><path d="M${x + 27} 831V645h130" fill="none" stroke="#22100a" stroke-width="8" opacity=".55"/><path d="M${x + 30} 832h129V648" fill="none" stroke="#84502b" stroke-width="5" opacity=".8"/>`;
    }
    let dart = '';
    const cx = 1392, cy = 262;
    for (let i = 0; i < 20; i++) {
      const a = (i * 18 - 9) * Math.PI / 180, b = (i * 18 + 9) * Math.PI / 180, p = (r, w) => `${(cx + r * Math.sin(w)).toFixed(1)} ${(cy - r * Math.cos(w)).toFixed(1)}`;
      dart += `<path d="M${cx} ${cy}L${p(98, a)}A98 98 0 0 1 ${p(98, b)}z" fill="${i % 2 ? '#d9c79d' : '#271014'}"/>`;
      dart += `<path d="M${p(98, a)}A98 98 0 0 1 ${p(98, b)}L${p(88, b)}A88 88 0 0 0 ${p(88, a)}zM${p(60, a)}A60 60 0 0 1 ${p(60, b)}L${p(50, b)}A50 50 0 0 0 ${p(50, a)}z" fill="${i % 2 ? '#1c6a50' : '#b81f2b'}"/>`;
    }
    return `<svg class="kneipe" preserveAspectRatio="xMidYMax slice" viewBox="0 0 1600 900" aria-hidden="true" stroke-linejoin="round">
<defs><linearGradient id="${wd}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a1a2c"/><stop offset="1" stop-color="#470e1c"/></linearGradient>
<linearGradient id="${kg}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${F.bier}" stop-opacity=".3"/><stop offset=".4" stop-color="${F.bier}" stop-opacity=".08"/><stop offset="1" stop-color="${F.bier}" stop-opacity="0"/></linearGradient>
<radialGradient id="${vg}" cx=".5" cy=".42" r=".72"><stop offset=".45" stop-color="#1c0409" stop-opacity="0"/><stop offset="1" stop-color="#1c0409" stop-opacity=".62"/></radialGradient>
<radialGradient id="${hg}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${F.bierL}" stop-opacity=".6"/><stop offset="1" stop-color="${F.bier}" stop-opacity="0"/></radialGradient>
<pattern id="${st}" width="92" height="120" patternUnits="userSpaceOnUse"><path d="M0 0h46v120H0z" fill="${F.wand2}" opacity=".34"/><path d="M69 34c9 12 9 22 0 34-9-12-9-22 0-34z" fill="${F.wand2}" opacity=".4"/></pattern></defs>
<path d="M0 0h1600v900H0z" fill="url(#${wd})"/><path d="M0 0h1600v600H0z" fill="url(#${st})"/>

${brett(60, 250, 430)}${flasche(84, 250, 168, 50, '#1b6a50', '#0e4434', F.deckel)}${flasche(146, 250, 140, 56, '#8b4a1b', '#5c2d0e', '#c9b07a')}${flasche(214, 250, 176, 44, '#8e1c2b', '#5f0f1b', F.deckel)}${kruke(282, 250, '#8fa0a6', '#5f7178')}${flasche(376, 250, 156, 52, '#c58a22', '#8a5b10', F.deckel)}${flasche(438, 250, 128, 38, '#1b6a50', '#0e4434', '')}
${brett(60, 456, 430)}${kruke(88, 456, '#c9b48a', '#94805a')}${kruke(182, 456, '#8fa0a6', '#5f7178')}${flasche(280, 456, 150, 52, '#8e1c2b', '#5f0f1b', '#c9b07a')}${flasche(344, 456, 132, 60, '#1b6a50', '#0e4434', F.deckel)}${flasche(420, 456, 146, 46, '#8b4a1b', '#5c2d0e', F.deckel)}

<circle cx="${cx + 4}" cy="${cy + 16}" r="135" fill="#1c0409" opacity=".4"/><circle cx="${cx}" cy="${cy}" r="132" fill="#4d2a17" stroke="#1d070c" stroke-width="6"/><path d="M${cx - 112} ${cy - 62}a128 128 0 0 1 224 0" fill="none" stroke="#a5683a" stroke-width="6" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="104" fill="#1a090c"/>${dart}<circle cx="${cx}" cy="${cy}" r="15" fill="#1c6a50"/><circle cx="${cx}" cy="${cy}" r="7" fill="#b81f2b"/>
<g transform="rotate(28 ${cx + 26} ${cy + 24})"><path d="M${cx + 26} ${cy + 24}h34" stroke="#cfc7b4" stroke-width="5"/><path d="M${cx + 58} ${cy + 18}h34v12h-34z" fill="#c47a12" stroke="#1d070c" stroke-width="4"/><path d="M${cx + 90} ${cy + 24}l14-15h24l-10 15 10 15h-24z" fill="${F.rot}" stroke="#1d070c" stroke-width="4"/></g>
${brett(1232, 500, 316)}${kruke(1258, 500, '#c9b48a', '#94805a')}${flasche(1360, 500, 88, 44, '#c58a22', '#8a5b10', F.deckel)}${kruke(1428, 500, '#8fa0a6', '#5f7178')}

<path d="M0 596h1600v304H0z" fill="#52301b"/><path d="M0 596h1600v18H0z" fill="#8b5730"/><path d="M0 614h1600v12H0z" fill="#22100a"/>${tafel}<path d="M0 852h1600v48H0z" fill="#38200f"/><path d="M0 852h1600v7H0z" fill="#7d4c29"/>
<path d="M0 0h1600v44H0z" fill="#38200f"/><path d="M0 40h1600v9H0z" fill="#1d0a08"/>

<path d="M718 178h164l390 722H328z" fill="url(#${kg})"/>
<path d="M0 0h1600v900H0z" fill="url(#${vg})"/><path d="M520 90h560v640H520z" fill="#2a0710" opacity="0"/>
<circle cx="800" cy="176" r="170" fill="url(#${hg})"/>
<path d="M800 40v66" stroke="#1d070c" stroke-width="8"/><circle cx="800" cy="178" r="25" fill="${F.bierL}"/><path d="M782 100h36l5 20c44 6 72 28 80 58H697c8-30 36-52 80-58z" fill="${F.fl}" stroke="#1d070c" stroke-width="6"/><path d="M834 126c34 8 54 24 62 47h-34c-4-20-14-36-28-47z" fill="${F.flD}"/><path d="M718 164c10-18 30-29 54-34" fill="none" stroke="${F.flL}" stroke-width="7" stroke-linecap="round"/><path d="M694 178h212" stroke="${F.bier}" stroke-width="8" stroke-linecap="round"/>
</svg>`;
  }

  /* ---------- Icons ---------- */
  const A = 'var(--akzent,var(--bier,#ffc531))';
  const L = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 5}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const V = d => `<path d="${d}" fill="currentColor"/>`;
  const G = (d, w) => `<path d="${d}" fill="${A}" stroke="currentColor" stroke-width="${w || 4.500}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const zack = (() => { let d = ''; for (let i = 0; i < 36; i++) { const r = i % 2 ? 24 : 29, a = i * Math.PI / 18; d += (i ? 'L' : 'M') + (32 + r * Math.sin(a)).toFixed(1) + ' ' + (32 - r * Math.cos(a)).toFixed(1); } return d + 'z'; })();
  const ICON = {
    rennen: L('M28 22h-5q-6 0-6 6v5q0 6 6 6h5', 5) + G('M28 14h26l-3 32H28z') + V('M25 17c-3-9 6-12 10-8 4-6 12-5 13 0 7-1 11 5 7 10-3 3-8 0-9-1-5 3-16 4-21-1z') + L('M34 48l-9 10h-6M46 48l4 9 7-3', 5) + L('M3 20h7M2 32h7M4 44h12', 4.500),
    bombe: `<circle cx="27" cy="39" r="21" fill="currentColor"/><path d="M34 13l12 9-6 8-12-9z" fill="currentColor"/>` + L('M42 17c3-8 9-8 11-3', 4.500) + `<path d="M14 36c1-7 6-11 12-12" fill="none" stroke="${A}" stroke-width="5" stroke-linecap="round"/><path d="M54 3l2 7 7-1-5 6 4 6-7-2-4 6-1-8-7-2 7-4z" fill="${A}"/>`,
    duell: `<g transform="rotate(45 32 32)"><path d="M28 6l4-7 4 7v38h-8z" fill="${A}" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>${L('M20 45h24', 6)}${L('M32 46v14', 7)}</g><g transform="rotate(-45 32 32)"><path d="M28 6l4-7 4 7v38h-8z" fill="${A}" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>${L('M20 45h24', 6)}${L('M32 46v14', 7)}</g>`,
    zapfen: V('M6 16h30q12 0 12 12v4H36v-3q0-2-2-2H6z') + V('M20 6h12v12H20z') + V('M14 3h24v6H14z') + G('M32 41h20l-3 20H35z') + `<path d="M42 33v7" stroke="${A}" stroke-width="5" stroke-linecap="round"/>` + V('M3 11h6v21H3z'),
    huetchen: `<circle cx="16" cy="51" r="8.500" fill="${A}" stroke="currentColor" stroke-width="4"/><g transform="rotate(24 40 36)"><path d="M27 12h22l8 40H19z" fill="currentColor"/><path d="M24 34h28" stroke="${A}" stroke-width="5"/><path d="M15 52h46" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></g>`,
    wurf: `<path d="M8 40C12 16 34 8 45 26" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="1 9"/><circle cx="9" cy="48" r="7.500" fill="${A}" stroke="currentColor" stroke-width="4"/>` + V('M31 32h30l-5 29H36z') + `<path d="M35 42h22" stroke="${A}" stroke-width="5"/>`,
    rad: `<circle cx="32" cy="36" r="24" fill="${A}" stroke="currentColor" stroke-width="5"/>` + V('M32 36V13a23 23 0 0 1 16 7zM32 36h23a23 23 0 0 1-7 16zM32 36v23a23 23 0 0 1-16-7zM32 36H9a23 23 0 0 1 7-16z') + V('M23 1h18l-9 16z') + `<circle cx="32" cy="36" r="5" fill="${A}" stroke="currentColor" stroke-width="3"/>`,
    hoeher: `<rect x="5" y="9" width="32" height="46" rx="5" fill="${A}" stroke="currentColor" stroke-width="5"/><g transform="translate(12.500 23.500) scale(.53)"><path d="${FP.pik}" fill="currentColor"/></g>` + V('M52 7l10 15h-6v8h-8v-8h-6zM52 57l10-15h-6v-8h-8v8h-6z'),
    zeig: G('M4 26h11v28H4z', 4.500) + V('M18 27c8-1 12-7 13-15 1-6 10-6 10 1 0 5-1 8-2 11h18c7 0 7 9 0 9H45c5 1 5 8 0 8 4 1 4 8-1 8 3 1 3 7-2 7H28c-5 0-7-3-10-3z'),
    nie: `<ellipse cx="32" cy="9" rx="17" ry="5.500" fill="none" stroke="${A}" stroke-width="5"/><circle cx="32" cy="39" r="21" fill="currentColor"/><path d="M19 37c2-4 7-4 9 0M36 37c2-4 7-4 9 0M23 46c5 6 13 6 18 0" fill="none" stroke="${A}" stroke-width="4" stroke-linecap="round"/>`,
    wahrheit: V('M12 5h40q8 0 8 8v26q0 8-8 8H32L17 61V47h-5q-8 0-8-8V13q0-8 8-8z') + `<path d="M24 20c1-10 17-9 16 1 0 6-8 6-8 12" fill="none" stroke="${A}" stroke-width="5.500" stroke-linecap="round"/><circle cx="32" cy="40.500" r="3.300" fill="${A}"/>`,
    auftrag: `<rect x="9" y="10" width="46" height="50" rx="5" fill="currentColor"/><path d="M22 4h20v12H22z" fill="${A}" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M20 38l9 10 16-21" fill="none" stroke="${A}" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"/>`,
    blitz: G('M37 3L11 36h16l-6 25 31-36H34z', 5),
    duo: `<g transform="rotate(14 20 38)">${L('M10 30H7q-4 0-4 4v8q0 4 4 4h3', 4.500)}${G('M10 24h20v32H10z')}${V('M8 27c-3-8 5-10 8-6 3-5 10-4 10 0 7-1 8 7 4 8z')}</g><g transform="rotate(-14 44 38)">${L('M54 30h3q4 0 4 4v8q0 4-4 4h-3', 4.500)}${G('M34 24h20v32H34z')}${V('M56 27c3-8-5-10-8-6-3-5-10-4-10 0-7-1-8 7-4 8z')}</g>` + L('M32 3v8M21 5l3 6M43 5l-3 6', 4),
    regel: `<circle cx="32" cy="32" r="28" fill="currentColor"/><g fill="none" stroke="${A}" stroke-width="5.500" stroke-linecap="round"><path id="" d="M40 19c-2-7-16-7-16 1 0 8 17 8 17 17 0 4-3 6-6 6"/><path d="M24 45c2 7 16 7 16-1 0-8-17-8-17-17 0-4 3-6 6-6"/></g>`.replace(' id=""', ''),
    bus: V('M9 11h42q9 0 10 10l1 27H3V17q0-6 6-6z') + `<path d="M9 18h11v13H9zM24 18h11v13H24zM39 18h12q4 0 4.500 5l.5 8H39z" fill="${A}"/><path d="M3 38h59" stroke="${A}" stroke-width="3"/><circle cx="17" cy="49" r="8" fill="currentColor"/><circle cx="17" cy="49" r="3.500" fill="${A}"/><circle cx="47" cy="49" r="8" fill="currentColor"/><circle cx="47" cy="49" r="3.500" fill="${A}"/>`,
    wasser: `<path d="M16 34c5-4 10-4 16 0s11 4 16 0l-3 23H19z" fill="#6fc3e0"/>` + L('M12 21l6 38h28l6-38', 5) + `<path d="M32 2c6 8 8 11 8 15a8 8 0 0 1-16 0c0-4 2-7 8-15z" fill="#6fc3e0" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>`,
    kronkorken: `<path d="${zack}" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="32" r="19" fill="${A}"/>` + V('M32 18l4.200 9 9.800 1.200-7.200 6.800 1.900 9.700L32 40l-8.700 4.700 1.900-9.700-7.200-6.800 9.800-1.200z')
  };
  const icon = id => `<svg class="ki ki-${id}" viewBox="0 0 64 64" aria-hidden="true">${ICON[id] || ICON.kronkorken}</svg>`;

  /* ---------- Spielkarten ---------- */
  const PIPS = (() => {
    const l = 37, m = 50, r = 63;
    return {
      2: [[m, 36], [m, 104]], 3: [[m, 34], [m, 70], [m, 106]], 4: [[l, 38], [r, 38], [l, 102], [r, 102]],
      5: [[l, 38], [r, 38], [m, 70], [l, 102], [r, 102]], 6: [[l, 36], [r, 36], [l, 70], [r, 70], [l, 104], [r, 104]],
      7: [[l, 36], [r, 36], [m, 53], [l, 70], [r, 70], [l, 104], [r, 104]],
      8: [[l, 36], [r, 36], [m, 53], [l, 70], [r, 70], [m, 87], [l, 104], [r, 104]],
      9: [[l, 32], [r, 32], [l, 57], [r, 57], [m, 70], [l, 83], [r, 83], [l, 108], [r, 108]],
      10: [[l, 32], [r, 32], [m, 45], [l, 57], [r, 57], [l, 83], [r, 83], [m, 95], [l, 108], [r, 108]]
    };
  })();
  const pip = (f, x, y, g) => `<path d="${fp(f)}" fill="currentColor" transform="translate(${x} ${y})${y > 72 ? ' rotate(180)' : ''} scale(${g / 32}) translate(-16 -16)"/>`;
  const FIGUR = {
    // Bube: Schirmmuetze und Schnauzer, Dame: Rosis Turmfrisur, Koenig: Krone und Bart
    11: `<path d="M31 64h38v16c0 16-9 24-19 24s-19-8-19-24z" fill="${F.haut}" stroke="${T}" stroke-width="3.500"/><path d="M26 58c0-22 48-26 50-2l2 8H26z" fill="currentColor" stroke="${T}" stroke-width="3.500"/><path d="M24 63c14-5 42-5 58 3-16 5-44 5-58-3z" fill="${T}"/><circle cx="42" cy="75" r="2.600" fill="${T}"/><circle cx="58" cy="75" r="2.600" fill="${T}"/><path d="M36 89c4-8 11-7 14-3 3-4 10-5 14 3-6 3-11 2-14-1-3 3-8 4-14 1z" fill="${F.haarD}"/><path d="M45 96h10" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`,
    12: `<path d="M29 88c-8-12-4-22 0-26-6-22 8-34 21-34s27 12 21 34c4 4 8 14 0 26z" fill="${F.haar}" stroke="${T}" stroke-width="3.500"/><path d="M34 66h32v14c0 16-8 24-16 24s-16-8-16-24z" fill="${F.haut}" stroke="${T}" stroke-width="3.500"/><path d="M32 74c0-14 8-18 18-18s18 4 18 18c-4-6-8-9-12-10-6 5-16 5-20 2-2 2-3 4-4 8z" fill="${F.haar}" stroke="${T}" stroke-width="3"/><path d="M28 60c8-12 36-12 44 0l-3 3c-8-8-30-8-38 0z" fill="currentColor" stroke="${T}" stroke-width="3"/><path d="M39 79c2-3 6-3 8 0M53 79c2-3 6-3 8 0" stroke="${T}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M43 91c5-4 9-4 14 0-4 6-10 6-14 0z" fill="${F.lippe}" stroke="${T}" stroke-width="2"/><g fill="none" stroke="${F.goldD}" stroke-width="3.500"><circle cx="29" cy="95" r="6"/><circle cx="71" cy="95" r="6"/></g>`,
    13: `<path d="M30 66h40v18c0 18-10 26-20 26s-20-8-20-26z" fill="${F.haut}" stroke="${T}" stroke-width="3.500"/><path d="M30 78c6 8 12 6 20 3 8 3 14 5 20-3v8c0 20-10 30-20 30s-20-10-20-30z" fill="${F.haarD}" stroke="${T}" stroke-width="3.500"/><path d="M43 91c5 3 9 3 14 0-3 6-11 6-14 0z" fill="${F.schaum}"/><path d="M27 66l-5-32 15 13 13-20 13 20 15-13-5 32z" fill="${F.bier}" stroke="${T}" stroke-width="3.500"/><path d="M28 58h44" stroke="currentColor" stroke-width="6"/><circle cx="50" cy="27" r="4" fill="currentColor" stroke="${T}" stroke-width="2.500"/><circle cx="42" cy="75" r="2.600" fill="${T}"/><circle cx="58" cy="75" r="2.600" fill="${T}"/>`
  };
  const NAME = { 11: 'B', 12: 'D', 13: 'K', 14: 'A' }, LANG = { 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass' };
  function spielkarte(k) {
    if (!k) {
      const p = neu();
      return `<div class="sk zu" role="img" aria-label="Verdeckte Karte"><svg viewBox="0 0 100 140" stroke-linejoin="round"><defs><pattern id="${p}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45 50 70)"><path d="M0 0h14v14H0z" fill="#a3182a"/><path d="M0 0h7v7H0zM7 7h7v7H7z" fill="#7d1020"/></pattern></defs><path d="M0 0h100v140H0z" fill="${F.deckel}"/><rect x="7" y="7" width="86" height="126" rx="5" fill="url(#${p})" stroke="${T}" stroke-width="2.500"/><circle cx="50" cy="70" r="28" fill="${F.deckel}" stroke="${T}" stroke-width="3"/><circle cx="50" cy="70" r="23" fill="none" stroke="#a3182a" stroke-width="2"/><path d="M60 63h4q5 0 5 5v6q0 5-5 5h-4" fill="none" stroke="${T}" stroke-width="4"/><path d="M39 60h21v27H39z" fill="${F.bier}" stroke="${T}" stroke-width="3"/><path d="M46 68v13M53 68v13" stroke="${F.bierD}" stroke-width="3" stroke-linecap="round"/><path d="M38 64c-5-2-4-10 2-9 1-7 10-7 12-3 5-2 10 2 9 6 3 3 0 7-4 6-5 2-14 3-19 0z" fill="${F.schaum}" stroke="${T}" stroke-width="3"/></svg></div>`;
    }
    const w = Math.max(2, Math.min(14, k.w | 0)), f = FP[k.f] ? k.f : 'herz', rot = f === 'herz' || f === 'karo';
    const n = NAME[w] || String(w);
    const ecke = `<text x="${w === 10 ? 14.500 : 13}" y="25" font-size="27" text-anchor="middle"${w === 10 ? ' textLength="21" lengthAdjust="spacingAndGlyphs"' : ''}>${n}</text><path d="${fp(f)}" fill="currentColor" transform="translate(5.500 30) scale(.48)"/>`;
    let mitte;
    if (w === 14) mitte = pip(f, 50, 70, 58);
    else if (w > 10) mitte = `<g transform="translate(50 70) scale(${w === 13 ? .92 : 1.08}) translate(-50 ${w === 11 ? -74 : w === 12 ? -67 : -70})">${FIGUR[w]}</g>`;
    else mitte = PIPS[w].map(q => pip(f, q[0], q[1], w > 8 ? 18 : w > 3 ? 21 : 28)).join('');
    return `<div class="sk ${rot ? 'rot' : 'schwarz'}" role="img" aria-label="${f[0].toUpperCase() + f.slice(1)} ${LANG[w] || w}"><svg viewBox="0 0 100 140" stroke-linejoin="round">${mitte}${ecke}<g transform="rotate(180 50 70)">${ecke}</g></svg></div>`;
  }

  /* ---------- Krug-Figur ---------- */
  const KF = {
    herz: ['#d8232f', '#9d1420', '#f26a6a', '#c8152a'], karo: ['#ffc531', '#dc8d1a', '#ffe79f', '#c8152a'],
    pik: ['#3f6f94', '#27485f', '#86b3d1', T], kreuz: ['#1f7d5c', '#125039', '#5bb491', T]
  };
  function krug(f) {
    if (!KF[f]) f = 'herz';
    const [g, d, l, s] = KF[f], c = neu();
    const bein = k => `<g class="${k}"><path d="M50 88v17" fill="none" stroke="${T}" stroke-width="13" stroke-linecap="round"/><path d="M50 88v17" fill="none" stroke="${F.schaumD}" stroke-width="5.500" stroke-linecap="round"/><path d="M44 102h13q10 1 10 13H44z" fill="${F.schaum}" stroke="${T}" stroke-width="4"/></g>`;
    return `<svg class="krugfigur krug-${f}" viewBox="0 0 100 120" aria-hidden="true" stroke-linejoin="round"><defs><clipPath id="${c}"><path d="M26 32h52l-4 60q0 4-5 4H35q-5 0-5-4z"/></clipPath></defs>
<g transform="translate(-9 0)">${bein('bein1')}</g><g transform="translate(9 0)">${bein('bein2')}</g>
<g class="leib"><path d="M28 46h-8q-10 0-10 10v10q0 10 10 10h10" fill="none" stroke="${T}" stroke-width="14"/><path d="M28 46h-8q-10 0-10 10v10q0 10 10 10h10" fill="none" stroke="${g}" stroke-width="6"/>
<path d="M26 32h52l-4 60q0 4-5 4H35q-5 0-5-4z" fill="${g}"/><g clip-path="url(#${c})"><path d="M66 26h16l-6 74H62z" fill="${d}"/><path d="M34 42l3 44" stroke="${l}" stroke-width="5" stroke-linecap="round"/></g>
<path d="M26 32h52l-4 60q0 4-5 4H35q-5 0-5-4z" fill="none" stroke="${T}" stroke-width="4.500"/>
<path d="M24 38c-11-3-9-19 3-18 1-14 19-18 26-8 9-7 23-1 22 9 11 0 13 15 2 17-2 9-11 8-12 0-12 5-29 5-41 0z" fill="${F.schaum}" stroke="${T}" stroke-width="4.500"/><path d="M68 34c8 1 13-2 14-7M33 22c2-6 8-8 13-6" fill="none" stroke="${F.schaumD}" stroke-width="4" stroke-linecap="round"/>
<g><ellipse cx="50" cy="49" rx="6.500" ry="7.500" fill="#fffdf6" stroke="${T}" stroke-width="2.500"/><ellipse cx="66" cy="49" rx="6.500" ry="7.500" fill="#fffdf6" stroke="${T}" stroke-width="2.500"/><circle cx="52.500" cy="50" r="3.200" fill="${T}"/><circle cx="68.500" cy="50" r="3.200" fill="${T}"/><path d="M50 60c5 5 13 5 17-1" fill="none" stroke="${T}" stroke-width="3.500" stroke-linecap="round"/></g>
<circle cx="53" cy="79" r="12.500" fill="${F.deckel}" stroke="${T}" stroke-width="3"/><path d="${fp(f)}" fill="${s}" transform="translate(44.200 70.500) scale(.55)"/></g></svg>`;
  }

  /* ---------- Bombe ---------- */
  function bombe() {
    const c = neu(), leib = 'M52 62h96c22 30 22 88 0 122H52c-22-34-22-92 0-122z';
    return `<svg class="bombe" viewBox="0 0 200 200" aria-hidden="true" stroke-linejoin="round"><defs><clipPath id="${c}"><path d="${leib}"/></clipPath></defs>
<path d="M104 60C98 26 124 12 138 26c10 10 14 12 24 4" fill="none" stroke="${T}" stroke-width="13" stroke-linecap="round"/><path d="M104 60C98 26 124 12 138 26c10 10 14 12 24 4" fill="none" stroke="${F.deckel}" stroke-width="6" stroke-linecap="round" stroke-dasharray="9 5"/>
<path d="${leib}" fill="${F.holz}"/><g clip-path="url(#${c})"><path d="M132 56c24 34 24 96 0 132h50V56z" fill="${F.holz2}"/><path d="M70 60c-14 40-14 84 0 126M100 60v126M130 60c14 40 14 84 0 126" fill="none" stroke="${F.holz2}" stroke-width="5"/><path d="M54 82c-6 20-7 40-4 62" fill="none" stroke="${F.holzL}" stroke-width="8" stroke-linecap="round"/>
<path d="M30 76h140v17H30zM30 154h140v17H30z" fill="#8c8f8c" stroke="${T}" stroke-width="5"/><path d="M42 81h70M42 159h70" stroke="#d5d6cd" stroke-width="5" stroke-linecap="round"/><path d="M140 79h34v11h-34zM140 157h34v11h-34z" fill="#5c605f"/></g>
<path d="${leib}" fill="none" stroke="${T}" stroke-width="7"/><path d="M88 50h28v14H88z" fill="#8c8f8c" stroke="${T}" stroke-width="5"/>
<circle cx="78" cy="117" r="14" fill="#fffdf6" stroke="${T}" stroke-width="4.500"/><circle cx="122" cy="117" r="14" fill="#fffdf6" stroke="${T}" stroke-width="4.500"/><circle cx="83" cy="115" r="6" fill="${T}"/><circle cx="127" cy="113" r="6" fill="${T}"/>
<path d="M58 98l32 11M142 98l-32 11" stroke="${T}" stroke-width="9" stroke-linecap="round"/><path d="M76 136h48q5 0 4 5-2 9-10 9H82q-8 0-10-9 0-5 4-5z" fill="#fffdf6" stroke="${T}" stroke-width="4.500"/><path d="M88 137v12M100 137v12M112 137v12" stroke="${T}" stroke-width="3"/>
<g class="funke"><path d="M162 2l6 16 16-8-7 16 17 6-17 6 7 16-16-8-6 16-6-16-16 8 7-16-17-6 17-6-7-16 16 8z" fill="${F.rot}" stroke="${T}" stroke-width="4"/><path d="M162 16l4 10 10 4-10 5-4 10-4-10-10-5 10-4z" fill="${F.bier}"/><circle cx="162" cy="30" r="4" fill="#fff"/></g></svg>`;
  }

  return { rosi, kneipe, icon, farbe, spielkarte, krug, bombe, ICONS: Object.keys(ICON) };
})();
