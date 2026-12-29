/* La rose « je t'aime » : une rose dessinée uniquement avec des mots d'amour
   dans des dizaines de langues, posés le long de courbes SVG. */
(function () {
  'use strict';

  const LOVE = [
    ['Français', "Je t'aime"], ['Anglais', 'I love you'], ['Espagnol', 'Te quiero'], ['Italien', 'Ti amo'],
    ['Portugais', 'Eu te amo'], ['Allemand', 'Ich liebe dich'], ['Néerlandais', 'Ik hou van jou'],
    ['Suédois', 'Jag älskar dig'], ['Norvégien', 'Jeg elsker deg'], ['Danois', 'Jeg elsker dig'],
    ['Finnois', 'Minä rakastan sinua'], ['Islandais', 'Ég elska þig'], ['Polonais', 'Kocham cię'],
    ['Tchèque', 'Miluji tě'], ['Slovaque', 'Ľúbim ťa'], ['Hongrois', 'Szeretlek'], ['Roumain', 'Te iubesc'],
    ['Grec', "Σ' αγαπώ"], ['Russe', 'Я тебя люблю'], ['Ukrainien', 'Я тебе кохаю'], ['Bulgare', 'Обичам те'],
    ['Serbe', 'Волим те'], ['Croate', 'Volim te'], ['Slovène', 'Ljubim te'], ['Albanais', 'Të dua'],
    ['Lituanien', 'Aš tave myliu'], ['Letton', 'Es tevi mīlu'], ['Estonien', 'Ma armastan sind'],
    ['Turc', 'Seni seviyorum'], ['Arabe', 'أحبك', 1], ['Hébreu', 'אני אוהב אותך', 1], ['Persan', 'دوستت دارم', 1],
    ['Hindi', 'मैं तुमसे प्यार करता हूँ'], ['Bengali', 'আমি তোমাকে ভালোবাসি'], ['Tamoul', 'நான் உன்னை காதலிக்கிறேன்'],
    ['Chinois', '我爱你'], ['Japonais', '愛してる'], ['Coréen', '사랑해'], ['Vietnamien', 'Anh yêu em'],
    ['Thaï', 'ฉันรักคุณ'], ['Indonésien', 'Aku cinta kamu'], ['Malais', 'Saya cintakan awak'],
    ['Tagalog', 'Mahal kita'], ['Swahili', 'Nakupenda'], ['Zoulou', 'Ngiyakuthanda'],
    ['Afrikaans', 'Ek is lief vir jou'], ['Amharique', 'እወድሃለሁ'], ['Yoruba', 'Mo nífẹ̀ẹ́ rẹ'],
    ['Lingala', 'Nalingi yo'], ['Wolof', 'Dama la nob'], ['Malgache', 'Tiako ianao'], ['Haoussa', 'Ina son ka'],
    ['Créole haïtien', 'Mwen renmen ou'], ['Basque', 'Maite zaitut'], ['Catalan', "T'estimo"],
    ['Galicien', 'Ámote'], ['Breton', 'Da garout a ran'], ['Corse', 'Ti tengu caru'], ['Occitan', "T'aimi"],
    ['Gallois', "Rwy'n dy garu di"], ['Irlandais', 'Tá grá agam duit'], ['Gaélique écossais', 'Tha gaol agam ort'],
    ['Latin', 'Te amo'], ['Espéranto', 'Mi amas vin'], ['Hawaïen', 'Aloha au iā ʻoe'], ['Maori', 'Aroha ahau ki a koe'],
    ['Géorgien', 'მიყვარხარ'], ['Arménien', 'Սիրում եմ քեզ'], ['Kazakh', 'Мен сені сүйемін'],
    ['Mongol', 'Би чамд хайртай'], ['Népalais', 'म तिमीलाई माया गर्छु'], ['Khmer', 'ខ្ញុំស្រលាញ់អ្នក'],
    ['Cantonais', '我愛你'], ['Luxembourgeois', 'Ech hunn dech gär'], ['Maltais', 'Inħobbok'],
    ['Kinyarwanda', 'Ndagukunda'], ['Somali', 'Waan ku jeclahay'], ['Quechua', 'Munakuyki'],
    ['Guarani', 'Rohayhu'], ['Samoan', "Ou te alofa ia te oe"], ['Tahitien', 'Ua here au ia oe'],
    ['Sicilien', 'Ti amu'], ['Napolitain', 'Te voglio bene'], ['Bambara', "N b'i fɛ"], ['Twi', 'Me dɔ wo'],
  ];
  const LTR = LOVE.filter((l) => !l[2]);

  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;

  function svgEl(name, attrs) {
    const el = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    return el;
  }

  // Suite de « je t'aime » mélangés, assez longue pour couvrir `chars` caractères
  function phrases(chars, offset) {
    let out = '';
    let i = offset % LTR.length;
    while (out.length < chars) {
      out += LTR[i][1] + ' · ';
      i = (i + 7) % LTR.length; // saute pour bien mélanger les écritures
    }
    return out;
  }

  function pathFromPoints(pts) {
    return 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
  }

  // Ajoute du texte le long d'un chemin, en remplissant exactement sa longueur
  function wordsOn(svg, group, d, opts) {
    const id = 'rp' + uid++;
    const path = svgEl('path', { id, d, fill: 'none' });
    svg.querySelector('defs').appendChild(path);
    const len = path.getTotalLength();
    const fs = opts.size;
    const text = svgEl('text', { 'font-size': fs, fill: opts.color, class: 'rose-words' });
    const tp = svgEl('textPath', { href: '#' + id });
    tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id);
    const content = phrases(Math.max(8, Math.round(len / (fs * 0.5))), opts.offset || 0);
    tp.textContent = content;
    text.appendChild(tp);
    group.appendChild(text);
    // Ajuste l'espacement pour coller pile à la courbe
    try {
      const natural = text.getComputedTextLength();
      if (natural > 0) {
        text.setAttribute('textLength', (len * 0.985).toFixed(1));
        text.setAttribute('lengthAdjust', 'spacing');
      }
    } catch (e) { /* navigateur sans mesure : tant pis */ }
    return text;
  }

  function build(container, options) {
    const opt = Object.assign({ interactive: true, compact: false }, options);
    container.innerHTML = '';
    const svg = svgEl('svg', { viewBox: '0 0 600 800', class: 'rose-svg', role: 'img',
      'aria-label': "Une rose écrite avec « je t'aime » dans toutes les langues" });
    svg.appendChild(svgEl('defs'));
    container.appendChild(svg);

    const cx = 300, cy = 255, squash = 0.86;
    const bloom = svgEl('g', { class: 'rose-bloom' });
    const greenery = svgEl('g', { class: 'rose-green' });
    svg.appendChild(greenery);
    svg.appendChild(bloom);

    // --- Tige et feuilles
    const stemParts = [
      ['M300 424 C 312 495, 268 575, 291 660 S 302 752, 286 798', 12],
      ['M309 428 C 322 497, 279 577, 301 662 S 312 754, 296 798', 10],
    ];
    stemParts.forEach(([d, s], i) => {
      const g = svgEl('g', { class: 'rose-part', style: `--d:${1.6 + i * 0.15}s` });
      greenery.appendChild(g);
      wordsOn(svg, g, d, { size: s, color: i ? '#4e9a5c' : '#6dbb72', offset: 3 + i * 11 });
    });
    const leaves = [
      // feuille gauche : bord haut, bord bas, nervure
      ['M288 600 C 248 555, 188 535, 138 543', 'M288 605 C 248 615, 188 590, 138 543', 'M288 603 C 238 580, 188 560, 150 547'],
      ['M300 684 C 340 641, 400 626, 458 634', 'M300 689 C 345 706, 405 681, 458 634', 'M300 687 C 350 666, 400 648, 446 637'],
    ];
    leaves.forEach((parts, li) => {
      parts.forEach((d, pi) => {
        const g = svgEl('g', { class: 'rose-part', style: `--d:${1.9 + li * 0.25 + pi * 0.08}s` });
        greenery.appendChild(g);
        wordsOn(svg, g, d, { size: pi === 2 ? 9 : 11, color: pi === 2 ? '#a8dca4' : '#76c57b', offset: 20 + li * 9 + pi * 4 });
      });
    });
    // Sépales sous la fleur
    ['M300 412 C 268 420, 236 410, 208 384', 'M304 412 C 337 422, 369 410, 396 382', 'M302 415 C 300 425, 300 430, 302 436'].forEach((d, i) => {
      const g = svgEl('g', { class: 'rose-part', style: `--d:${1.4 + i * 0.1}s` });
      greenery.appendChild(g);
      wordsOn(svg, g, d, { size: 10, color: '#5fae67', offset: 40 + i * 5 });
    });

    // --- Pétales extérieurs (deux couronnes), lisibles à l'endroit
    function petal(center, half, rIn, rOut, bulge) {
      const pts = [];
      const a0 = center - half, a1 = center + half;
      const bottom = Math.sin(center) > 0.15; // en bas de la fleur : on inverse le sens de lecture
      const steps = 46;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = bottom ? a1 - (a1 - a0) * t : a0 + (a1 - a0) * t;
        const r = rIn + (rOut - rIn) * Math.sin(Math.PI * t) + bulge * Math.sin(2 * Math.PI * t) * 0.15;
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a) * squash]);
      }
      return pathFromPoints(pts);
    }
    const ring2 = [];
    for (let k = 0; k < 7; k++) ring2.push([Math.PI * (0.1 + k * 0.29), 0.6, 160, 205]);
    const ring1 = [];
    for (let k = 0; k < 6; k++) ring1.push([Math.PI * (k / 3) - Math.PI / 2 + 0.3, 0.68, 136, 172]);
    const ring0 = [];
    for (let k = 0; k < 5; k++) ring0.push([Math.PI * (k * 0.4) + 0.9, 0.7, 118, 142]);
    ring2.forEach(([c, hlf, ri, ro], i) => {
      const g = svgEl('g', { class: 'rose-part', style: `--d:${1.0 + i * 0.06}s` });
      bloom.appendChild(g);
      wordsOn(svg, g, petal(c, hlf, ri, ro, 10), { size: 14, color: `hsl(${346 + i * 2} 80% ${52 + (i % 2) * 7}%)`, offset: i * 13 });
    });
    ring1.forEach(([c, hlf, ri, ro], i) => {
      const g = svgEl('g', { class: 'rose-part', style: `--d:${0.85 + i * 0.06}s` });
      bloom.appendChild(g);
      wordsOn(svg, g, petal(c, hlf, ri, ro, 8), { size: 13, color: `hsl(${350 - i * 2} 85% ${62 + (i % 2) * 5}%)`, offset: 50 + i * 9 });
    });
    ring0.forEach(([c, hlf, ri, ro], i) => {
      const g = svgEl('g', { class: 'rose-part', style: `--d:${0.75 + i * 0.05}s` });
      bloom.appendChild(g);
      wordsOn(svg, g, petal(c, hlf, ri, ro, 6), { size: 12, color: `hsl(${352 - i} 90% ${68 + (i % 2) * 4}%)`, offset: 70 + i * 7 });
    });

    // --- Cœur de la rose : une spirale ondulée, du centre vers l'extérieur
    const turns = 7.2;
    const segs = Math.round(turns * 2);
    for (let s = 0; s < segs; s++) {
      const t0 = 0.35 + (s / segs) * turns, t1 = 0.35 + ((s + 1) / segs) * turns + 0.02;
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const t = t0 + (t1 - t0) * (i / 60);
        const th = t * 2 * Math.PI;
        const r = (5 + 15 * t) * (1 + 0.08 * Math.sin(3 * th + t * 1.7));
        pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th) * squash]);
      }
      const f = s / segs;
      const g = svgEl('g', { class: 'rose-part', style: `--d:${0.15 + f * 0.75}s` });
      bloom.appendChild(g);
      wordsOn(svg, g, pathFromPoints(pts), {
        size: (5 + 8.5 * f).toFixed(1),
        color: `hsl(${342 + f * 10} ${88 - f * 4}% ${42 + f * 30}%)`,
        offset: s * 5,
      });
    }

    // Halo doux derrière la fleur
    const halo = svgEl('circle', { cx, cy, r: 230, class: 'rose-halo' });
    svg.insertBefore(halo, greenery);

    if (opt.interactive) {
      svg.addEventListener('click', (e) => {
        const [lang, phrase] = LOVE[Math.floor(Math.random() * LOVE.length)];
        showBubble(container, `${phrase}`, `« je t'aime » en ${lang.toLowerCase()}`, e);
        MAT.hearts(10, { x: e.clientX, y: e.clientY });
      });
    }
    requestAnimationFrame(() => svg.classList.add('in'));
    return svg;
  }

  function showBubble(container, big, small, e) {
    container.querySelectorAll('.rose-bubble').forEach((b) => b.remove());
    const rect = container.getBoundingClientRect();
    const b = MAT.h('div.rose-bubble', {}, [MAT.h('strong', { text: big }), MAT.h('span', { text: small })]);
    b.style.left = Math.min(Math.max(e.clientX - rect.left, 90), rect.width - 90) + 'px';
    b.style.top = Math.max(e.clientY - rect.top - 20, 30) + 'px';
    container.appendChild(b);
    setTimeout(() => b.classList.add('out'), 2400);
    setTimeout(() => b.remove(), 3000);
  }

  // Petit bandeau qui fait défiler les traductions une par une
  function ticker(el) {
    let i = 0;
    const show = () => {
      const [lang, phrase] = LOVE[i % LOVE.length];
      el.classList.remove('show');
      setTimeout(() => {
        el.innerHTML = '';
        el.appendChild(MAT.h('span.tk-phrase', { text: phrase, dir: 'auto' }));
        el.appendChild(MAT.h('span.tk-lang', { text: lang }));
        el.classList.add('show');
      }, 350);
      i += 1;
    };
    show();
    return setInterval(show, 2600);
  }

  window.LoveRose = { build, ticker, LOVE, count: LOVE.length };
})();
