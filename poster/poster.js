// Verified metrics extracted from jupyter-book/data/unified/{m1_final_corpus,m2_unified_summary,m3_unified_summary}.json
const DATA = {
  coverage: [
    { label: 'Ref 4-Field Metadata', pct: 99.77, detail: '465,709 / 466,763 refs', color: '#059669' },
    { label: 'Parsed Versions (M2)', pct: 92.84, detail: '37,967 / 40,896 versions', color: '#0054a6' },
    { label: 'Parsed Papers (M2)', pct: 91.84, detail: '22,961 / 25,000 papers', color: '#0095d4' },
    { label: 'Multi-Version Papers', pct: 42.64, detail: '10,659 / 25,000 papers', color: '#6d28d9' },
  ],
  featuresTop12: [
    { name: 'gap_to_best', grp: 'group', coef: -3.3166, dirAuc: 0.99895 },
    { name: 'id_exact', grp: 'id', coef: 3.2443, dirAuc: 0.60838 },
    { name: 'n_candidates', grp: 'group', coef: -1.9573, dirAuc: 0.68664 },
    { name: 'jaccard', grp: 'title', coef: 1.8816, dirAuc: 0.99637 },
    { name: 'token_set_ratio', grp: 'title', coef: -1.6262, dirAuc: 0.99504 },
    { name: 'tfidf_char_cos', grp: 'title', coef: 1.5148, dirAuc: 0.99569 },
    { name: 'contain_e_in_r', grp: 'title', coef: -1.5120, dirAuc: 0.99541 },
    { name: 'id_conflict', grp: 'id', coef: -1.4527, dirAuc: 0.60377 },
    { name: 'z_in_entry', grp: 'group', coef: 1.1667, dirAuc: 0.99562 },
    { name: 'title_rank_in_entry', grp: 'group', coef: 1.0600, dirAuc: 0.99779 },
    { name: 'title_exact', grp: 'title', coef: 1.0095, dirAuc: 0.97154 },
    { name: 'len_ratio', grp: 'title', coef: 0.8848, dirAuc: 0.92067 },
  ],
  groupColors: {
    group: '#6d28d9',
    id: '#dc2626',
    title: '#0054a6',
    author: '#059669',
    year: '#d97706',
  },
  mrrCompare: [
    { label: 'Valid (Manual)', base: 0.974138, model: 1.000000 },
    { label: 'Valid (All)', base: 0.977984, model: 1.000000 },
    { label: 'Test (Manual)', base: 0.997680, model: 1.000000 },
    { label: 'Test (All)', base: 0.998106, model: 1.000000 },
    { label: 'Overall (35.4k)', base: 0.984780, model: 0.999901 },
  ],
  ablation: [
    { label: 'Full Model', normal: 0.999898, masked: 0.997018 },
    { label: '-year', normal: 0.999898, masked: 0.996345 },
    { label: '-group', normal: 0.999854, masked: 0.998843 },
    { label: '-title', normal: 0.999192, masked: 0.997188 },
    { label: '-id', normal: 0.998706, masked: 0.998706 },
    { label: '-author', normal: 0.999883, masked: 0.996048 },
  ],
};

function renderPipeline() {
  const el = document.getElementById('chart-pipeline');
  el.innerHTML = `
  <svg viewBox="0 0 908 148" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="gM1" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f0f7ff"/>
        <stop offset="100%" stop-color="#e0eefc"/>
      </linearGradient>
      <linearGradient id="gM2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e6f4fc"/>
        <stop offset="100%" stop-color="#d2ecfb"/>
      </linearGradient>
      <linearGradient id="gM3" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#003b73"/>
        <stop offset="100%" stop-color="#0054a6"/>
      </linearGradient>
      <marker id="arrowBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0095d4"/>
      </marker>
    </defs>

    <!-- Stage 1: M1 Crawling -->
    <g transform="translate(2, 6)">
      <rect x="0" y="0" width="276" height="136" rx="10" fill="url(#gM1)" stroke="#9fc4e8" stroke-width="1.3"/>
      <rect x="0" y="0" width="276" height="28" rx="10" fill="#003b73"/>
      <rect x="0" y="18" width="276" height="10" fill="#003b73"/>
      <text x="12" y="19" fill="#7dd3fc" font-size="11" font-weight="800" font-family="JetBrains Mono, monospace">M1 · DATA CRAWLING</text>
      <text x="264" y="19" text-anchor="end" fill="#ffffff" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">82.6 MiB</text>
      <!-- Mini isometric stacked sheets icon -->
      <g transform="translate(226, 38)">
        <polygon points="18,0 36,9 18,18 0,9" fill="#0095d4" opacity="0.35"/>
        <polygon points="18,6 36,15 18,24 0,15" fill="#0054a6" opacity="0.6"/>
        <polygon points="18,12 36,21 18,30 0,21" fill="#003b73"/>
      </g>
      <text x="12" y="48" fill="#0f172a" font-size="11.5" font-weight="700">OAI-PMH · TeX Source · S2 Refs</text>
      <text x="12" y="66" fill="#334155" font-size="11">• <tspan font-weight="700">25,000</tspan> papers (40,896 versions)</text>
      <text x="12" y="82" fill="#334155" font-size="11">• <tspan font-weight="700">466,763</tspan> distinct arXiv references</text>
      <text x="12" y="98" fill="#334155" font-size="11">• Binary assets filtered pre-storage</text>
      <rect x="12" y="109" width="84" height="19" rx="5" fill="#ffffff" stroke="#8fb7de"/>
      <text x="54" y="122" text-anchor="middle" fill="#003b73" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">papers</text>
      <rect x="102" y="109" width="102" height="19" rx="5" fill="#ffffff" stroke="#8fb7de"/>
      <text x="153" y="122" text-anchor="middle" fill="#003b73" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">references</text>
    </g>

    <!-- Connector 1 -> 2 -->
    <line x1="282" y1="74" x2="310" y2="74" stroke="#0095d4" stroke-width="2.5" marker-end="url(#arrowBlue)"/>

    <!-- Stage 2: M2 Parsing -->
    <g transform="translate(316, 6)">
      <rect x="0" y="0" width="286" height="136" rx="10" fill="url(#gM2)" stroke="#7cc4ec" stroke-width="1.3"/>
      <rect x="0" y="0" width="286" height="28" rx="10" fill="#0054a6"/>
      <rect x="0" y="18" width="286" height="10" fill="#0054a6"/>
      <text x="12" y="19" fill="#e0f2fe" font-size="11" font-weight="800" font-family="JetBrains Mono, monospace">M2 · HIERARCHY &amp; BIBTEX</text>
      <text x="274" y="19" text-anchor="end" fill="#ffffff" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">1,117 MiB</text>
      <!-- Mini isometric tree nodes icon -->
      <g transform="translate(238, 36)" stroke="#0054a6" stroke-width="1.5">
        <line x1="18" y1="6" x2="6" y2="20"/>
        <line x1="18" y1="6" x2="30" y2="20"/>
        <line x1="6" y1="20" x2="18" y2="30"/>
        <circle cx="18" cy="6" r="4.5" fill="#003b73"/>
        <circle cx="6" cy="20" r="3.8" fill="#0095d4"/>
        <circle cx="30" cy="20" r="3.8" fill="#0095d4"/>
        <circle cx="18" cy="30" r="3.2" fill="#38bdf8"/>
      </g>
      <text x="12" y="48" fill="#0f172a" font-size="11.5" font-weight="700">LaTeX Unify · Math Norm · Dedup</text>
      <text x="12" y="66" fill="#334155" font-size="11">• <tspan font-weight="700">11.10M</tspan> unique elements (<tspan font-weight="700" fill="#047857">-31.59%</tspan>)</text>
      <text x="12" y="82" fill="#334155" font-size="11">• <tspan font-weight="700">16.19M</tspan> parent-child tree edges</text>
      <text x="12" y="98" fill="#334155" font-size="11">• <tspan font-weight="700">975,674</tspan> unified BibTeX entries</text>
      <rect x="12" y="109" width="84" height="19" rx="5" fill="#ffffff" stroke="#7cc4ec"/>
      <text x="54" y="122" text-anchor="middle" fill="#003b73" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">elements</text>
      <rect x="102" y="109" width="90" height="19" rx="5" fill="#ffffff" stroke="#7cc4ec"/>
      <text x="147" y="122" text-anchor="middle" fill="#003b73" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">hierarchy</text>
      <rect x="198" y="109" width="74" height="19" rx="5" fill="#ffffff" stroke="#7cc4ec"/>
      <text x="235" y="122" text-anchor="middle" fill="#003b73" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">bibtex</text>
    </g>

    <!-- Connector 2 -> 3 -->
    <line x1="606" y1="74" x2="634" y2="74" stroke="#0095d4" stroke-width="2.5" marker-end="url(#arrowBlue)"/>

    <!-- Stage 3: M3 Matching -->
    <g transform="translate(640, 6)">
      <rect x="0" y="0" width="266" height="136" rx="10" fill="url(#gM3)" stroke="#38bdf8" stroke-width="1.4"/>
      <text x="12" y="20" fill="#7dd3fc" font-size="11" font-weight="800" font-family="JetBrains Mono, monospace">M3 · CITATION RANKING</text>
      <text x="254" y="20" text-anchor="end" fill="#a7f3d0" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">CPU-ONLY</text>
      <line x1="12" y1="28" x2="254" y2="28" stroke="#38bdf8" stroke-opacity="0.35"/>
      <!-- Mini Top-5 Rank Bars Icon -->
      <g transform="translate(216, 36)">
        <rect x="0" y="18" width="8" height="14" rx="2" fill="#7dd3fc" opacity="0.45"/>
        <rect x="11" y="12" width="8" height="20" rx="2" fill="#7dd3fc" opacity="0.7"/>
        <rect x="22" y="2" width="9" height="30" rx="2" fill="#34d399"/>
        <rect x="34" y="15" width="7" height="17" rx="2" fill="#7dd3fc" opacity="0.4"/>
      </g>
      <text x="12" y="48" fill="#ffffff" font-size="11.5" font-weight="700">Zero External Knowledge ML</text>
      <text x="12" y="66" fill="#dbeafe" font-size="11">• <tspan font-weight="700" fill="#ffffff">24</tspan> features on <tspan font-weight="700" fill="#ffffff">m × n</tspan> pairs</text>
      <text x="12" y="82" fill="#dbeafe" font-size="11">• <tspan font-weight="700" fill="#ffffff">35,373</tspan> matched evaluation queries</text>
      <text x="12" y="98" fill="#a7f3d0" font-size="11" font-weight="700">• Top-5 MRR@5 = 0.999901</text>
      <rect x="12" y="109" width="118" height="19" rx="5" fill="#00264d" stroke="#38bdf8"/>
      <text x="71" y="122" text-anchor="middle" fill="#e0f2fe" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">predictions</text>
      <rect x="136" y="109" width="118" height="19" rx="5" fill="#059669"/>
      <text x="195" y="122" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800" font-family="JetBrains Mono, monospace">Hits@1: 99.98%</text>
    </g>
  </svg>`;
}

function renderCoverageAndDedup() {
  const covEl = document.getElementById('chart-coverage');
  const rows = DATA.coverage.map((item, idx) => {
    const y = 18 + idx * 38;
    const barW = 240;
    const fillW = (item.pct / 100) * barW;
    return `
      <g transform="translate(0, ${y})">
        <text x="0" y="10" fill="#0f172a" font-size="11" font-weight="700">${item.label}</text>
        <text x="455" y="10" text-anchor="end" fill="#475569" font-size="10.2" font-family="JetBrains Mono, monospace">${item.detail}</text>
        <rect x="0" y="16" width="${barW + 150}" height="12" rx="6" fill="#e2e8f0"/>
        <rect x="0" y="16" width="${(item.pct / 100) * (barW + 150)}" height="12" rx="6" fill="${item.color}"/>
        <text x="455" y="25.5" text-anchor="end" fill="${item.color}" font-size="10.5" font-weight="800" font-family="JetBrains Mono, monospace">${item.pct.toFixed(2)}%</text>
      </g>`;
  }).join('');

  covEl.innerHTML = `
    <svg viewBox="0 0 460 172" width="100%" height="168" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="11" fill="#003b73" font-size="11" font-weight="800" letter-spacing="0.04em">PIPELINE COMPLETION &amp; METADATA RATES</text>
      ${rows}
    </svg>`;

  const dedupEl = document.getElementById('chart-dedup');
  dedupEl.innerHTML = `
    <svg viewBox="0 0 416 172" width="100%" height="168" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="11" fill="#003b73" font-size="11" font-weight="800" letter-spacing="0.04em">MULTI-VERSION DEDUPLICATION IMPACT (M2)</text>
      <rect x="0" y="22" width="414" height="144" rx="10" fill="#f8fafc" stroke="#dce5f0"/>

      <!-- Raw vs Deduplicated horizontal stacked comparison -->
      <text x="14" y="44" fill="#334155" font-size="11" font-weight="700">Raw Element Occurrences (Across Versions)</text>
      <rect x="14" y="51" width="386" height="22" rx="5" fill="#475569"/>
      <text x="24" y="66" fill="#ffffff" font-size="11" font-weight="800" font-family="JetBrains Mono, monospace">16,223,222 raw occurrences (100%)</text>

      <text x="14" y="93" fill="#003b73" font-size="11" font-weight="700">Unique Elements Retained + Removed Redundancy</text>
      <rect x="14" y="100" width="264" height="24" rx="5" fill="#0054a6"/>
      <text x="24" y="116" fill="#ffffff" font-size="10.8" font-weight="800" font-family="JetBrains Mono, monospace">11,098,189 unique (68.4%)</text>
      <rect x="281" y="100" width="119" height="24" rx="5" fill="#d1fae5" stroke="#059669" stroke-dasharray="3,2"/>
      <text x="340.5" y="116" text-anchor="middle" fill="#047857" font-size="10.5" font-weight="800" font-family="JetBrains Mono, monospace">-5.13M (-31.59%)</text>

      <text x="14" y="148" fill="#475569" font-size="10.5">
        Version-level content hashing removes repeated paragraphs/math while
      </text>
      <text x="14" y="160" fill="#475569" font-size="10.5">
        preserving <tspan font-weight="700" fill="#003b73">16,185,255</tspan> hierarchy edges across <tspan font-weight="700" fill="#003b73">37,967</tspan> parsed versions.
      </text>
    </svg>`;
}

function renderFeaturesChart() {
  const el = document.getElementById('chart-features');
  const W = 540;
  const H = 382;
  const labelX = 128;
  const xZero = 304;
  const maxAbs = 3.55;
  const scale = 126 / maxAbs;
  const rowH = 26.5;
  const yStart = 38;

  const legendItems = [
    { label: 'group (5)', color: DATA.groupColors.group },
    { label: 'id (3)', color: DATA.groupColors.id },
    { label: 'title (9)', color: DATA.groupColors.title },
    { label: 'author (4)', color: DATA.groupColors.author },
    { label: 'year (3)', color: DATA.groupColors.year },
  ];

  const legendSvg = legendItems
    .map((g, i) => {
      const lx = i * 102;
      return `<rect x="${lx}" y="4" width="10" height="10" rx="2.5" fill="${g.color}"/>
              <text x="${lx + 14}" y="13" fill="#334155" font-size="10.5" font-weight="700">${g.label}</text>`;
    })
    .join('');

  const gridVals = [-3, -2, -1, 0, 1, 2, 3];
  const gridSvg = gridVals
    .map((v) => {
      const gx = xZero + v * scale;
      const stroke = v === 0 ? '#0f172a' : '#e2e8f0';
      const sw = v === 0 ? 1.5 : 1;
      return `<line x1="${gx}" y1="${yStart - 6}" x2="${gx}" y2="${H - 24}" stroke="${stroke}" stroke-width="${sw}"/>
              <text x="${gx}" y="${H - 8}" text-anchor="middle" fill="#64748b" font-size="9.5" font-family="JetBrains Mono, monospace">${v > 0 ? '+' + v : v}</text>`;
    })
    .join('');

  const barsSvg = DATA.featuresTop12
    .map((f, idx) => {
      const y = yStart + idx * rowH;
      const bw = Math.abs(f.coef) * scale;
      const bx = f.coef >= 0 ? xZero : xZero - bw;
      const color = DATA.groupColors[f.grp];
      const coefText = (f.coef >= 0 ? '+' : '') + f.coef.toFixed(2);
      const valX = f.coef >= 0 ? xZero + bw + 5 : xZero - bw - 5;
      const anchor = f.coef >= 0 ? 'start' : 'end';
      const zebra = idx % 2 === 0 ? '<rect x="0" y="' + (y - 3) + '" width="' + W + '" height="' + (rowH - 2) + '" rx="4" fill="#f8fafc"/>' : '';

      return `
        ${zebra}
        <text x="${labelX}" y="${y + 13}" text-anchor="end" fill="#0f172a" font-size="10.6" font-weight="700" font-family="JetBrains Mono, monospace">${f.name}</text>
        <rect x="${bx}" y="${y + 2}" width="${bw}" height="15" rx="3.5" fill="${color}" opacity="0.9"/>
        <text x="${valX}" y="${y + 13}" text-anchor="${anchor}" fill="${color}" font-size="10" font-weight="800" font-family="JetBrains Mono, monospace">${coefText}</text>
        <rect x="468" y="${y + 1}" width="68" height="17" rx="4" fill="#eef2f6"/>
        <text x="502" y="${y + 13}" text-anchor="middle" fill="#334155" font-size="9.8" font-weight="700" font-family="JetBrains Mono, monospace">${f.dirAuc.toFixed(4)}</text>
      `;
    })
    .join('');

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(8, 2)">${legendSvg}</g>
      <text x="${labelX}" y="30" text-anchor="end" fill="#64748b" font-size="9.5" font-weight="700">TOP 12 BY |WEIGHT|</text>
      <text x="${xZero}" y="30" text-anchor="middle" fill="#003b73" font-size="9.5" font-weight="800">STANDARDIZED LR WEIGHT (C=0.1)</text>
      <text x="502" y="30" text-anchor="middle" fill="#64748b" font-size="9.5" font-weight="700">DIR. AUC</text>
      ${gridSvg}
      ${barsSvg}
    </svg>`;
}

function renderMrrChart() {
  const el = document.getElementById('chart-mrr');
  const W = 472;
  const H = 290;
  const padL = 46;
  const padR = 14;
  const padT = 34;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yMin = 0.960;
  const yMax = 1.0055;

  const yOf = (v) => padT + ((yMax - v) / (yMax - yMin)) * plotH;

  const yTicks = [0.96, 0.97, 0.98, 0.99, 1.0];
  const gridSvg = yTicks
    .map((t) => {
      const y = yOf(t);
      const isTop = t === 1.0;
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${isTop ? '#94a3b8' : '#e2e8f0'}" stroke-dasharray="${isTop ? '4,3' : 'none'}"/>
        <text x="${padL - 6}" y="${y + 3.5}" text-anchor="end" fill="#475569" font-size="9.8" font-family="JetBrains Mono, monospace">${t.toFixed(2)}</text>`;
    })
    .join('');

  const slotW = plotW / DATA.mrrCompare.length;
  const barW = 22;

  const barsSvg = DATA.mrrCompare
    .map((d, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const xBase = cx - barW - 3;
      const xModel = cx + 3;
      const yBase = yOf(d.base);
      const yModel = yOf(d.model);
      const hBase = yOf(yMin) - yBase;
      const hModel = yOf(yMin) - yModel;
      const modelTxt = d.model === 1 ? '1.0000' : d.model.toFixed(4);
      const baseLabelY = d.base > 0.995 ? yBase + 13 : yBase - 4;
      const baseLabelFill = d.base > 0.995 ? '#ffffff' : '#c2410c';

      return `
        <rect x="${xBase}" y="${yBase}" width="${barW}" height="${hBase}" rx="4" fill="#ea580c" opacity="0.9"/>
        <text x="${xBase + barW / 2}" y="${baseLabelY}" text-anchor="middle" fill="${baseLabelFill}" font-size="${d.base > 0.995 ? '7.6' : '8.8'}" font-weight="800" font-family="JetBrains Mono, monospace">${d.base.toFixed(d.base > 0.995 ? 3 : 4)}</text>

        <rect x="${xModel}" y="${yModel}" width="${barW}" height="${hModel}" rx="4" fill="#059669"/>
        <text x="${xModel + barW / 2 + 1}" y="${yModel - 4}" text-anchor="middle" fill="#047857" font-size="8.9" font-weight="800" font-family="JetBrains Mono, monospace">${modelTxt}</text>

        <text x="${cx}" y="${H - 22}" text-anchor="middle" fill="#0f172a" font-size="10" font-weight="700">${d.label.split(' ')[0]}</text>
        <text x="${cx}" y="${H - 10}" text-anchor="middle" fill="#64748b" font-size="9.3">${d.label.split(' ').slice(1).join(' ')}</text>
      `;
    })
    .join('');

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${W}" height="${H}" rx="9" fill="#f8fafc" stroke="#dce5f0"/>
      <g transform="translate(${padL}, 10)">
        <rect x="0" y="0" width="11" height="11" rx="2.5" fill="#ea580c"/>
        <text x="16" y="9.5" fill="#334155" font-size="10.5" font-weight="700">Baseline (token_set_ratio)</text>
        <rect x="176" y="0" width="11" height="11" rx="2.5" fill="#059669"/>
        <text x="192" y="9.5" fill="#047857" font-size="10.5" font-weight="800">LR Model (C=0.1, 24 Features)</text>
      </g>
      ${gridSvg}
      <line x1="${padL}" y1="${yOf(yMin)}" x2="${W - padR}" y2="${yOf(yMin)}" stroke="#94a3b8"/>
      ${barsSvg}
    </svg>`;
}

function renderAblationChart() {
  const el = document.getElementById('chart-ablation');
  const W = 500;
  const H = 165;
  const padL = 48;
  const padR = 12;
  const padT = 28;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const yMin = 0.994;
  const yMax = 1.0005;
  const yOf = (v) => padT + ((yMax - v) / (yMax - yMin)) * plotH;

  const ticks = [0.994, 0.996, 0.998, 1.0];
  const gridSvg = ticks
    .map((t) => {
      const y = yOf(t);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0"/>
        <text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="#64748b" font-size="9" font-family="JetBrains Mono, monospace">${t.toFixed(3)}</text>`;
    })
    .join('');

  const slotW = plotW / DATA.ablation.length;
  const bw = 20;

  const barsSvg = DATA.ablation
    .map((d, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const x1 = cx - bw - 1.5;
      const x2 = cx + 1.5;
      const y1 = yOf(d.normal);
      const y2 = yOf(d.masked);
      return `
        <rect x="${x1}" y="${y1}" width="${bw}" height="${yOf(yMin) - y1}" rx="3" fill="#0054a6"/>
        <rect x="${x2}" y="${y2}" width="${bw}" height="${yOf(yMin) - y2}" rx="3" fill="#0095d4"/>
        <text x="${x2 + bw / 2}" y="${y2 - 3.5}" text-anchor="middle" fill="#003b73" font-size="8.4" font-weight="700" font-family="JetBrains Mono, monospace">${d.masked.toFixed(4)}</text>
        <text x="${cx}" y="${H - 10}" text-anchor="middle" fill="#0f172a" font-size="9.8" font-weight="700" font-family="JetBrains Mono, monospace">${d.label}</text>
      `;
    })
    .join('');

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${W}" height="${H}" rx="9" fill="#f8fafc" stroke="#dce5f0"/>
      <g transform="translate(${padL}, 7)">
        <rect x="0" y="0" width="10" height="10" rx="2" fill="#0054a6"/>
        <text x="14" y="9" fill="#334155" font-size="10" font-weight="700">Normal Features</text>
        <rect x="130" y="0" width="10" height="10" rx="2" fill="#0095d4"/>
        <text x="144" y="9" fill="#003b73" font-size="10" font-weight="800">Masked-ID (Labels shown; -author hurts most)</text>
      </g>
      ${gridSvg}
      <line x1="${padL}" y1="${yOf(yMin)}" x2="${W - padR}" y2="${yOf(yMin)}" stroke="#94a3b8"/>
      ${barsSvg}
    </svg>`;
}

function renderHeroFallbackSVG() {
  const fallback = document.getElementById('hero-3d-fallback');
  fallback.innerHTML = `
  <svg viewBox="0 0 370 228" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="isoTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#0284c7" stop-opacity="0.28"/>
      </linearGradient>
      <linearGradient id="isoMid" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#0369a1" stop-opacity="0.18"/>
      </linearGradient>
    </defs>
    <!-- Layer 1 (Bottom): M1 Raw Corpus -->
    <polygon points="185,134 295,168 185,202 75,168" fill="#00264d" fill-opacity="0.7" stroke="#38bdf8" stroke-width="1.2"/>
    <!-- Layer 2 (Mid): M2 Tree Hierarchy -->
    <polygon points="185,84 295,118 185,152 75,118" fill="url(#isoMid)" stroke="#7dd3fc" stroke-width="1.4"/>
    <g stroke="#bae6fd" stroke-width="1.5">
      <line x1="185" y1="100" x2="145" y2="120"/>
      <line x1="185" y1="100" x2="225" y2="120"/>
      <line x1="145" y1="120" x2="128" y2="134"/>
      <line x1="145" y1="120" x2="162" y2="134"/>
      <line x1="225" y1="120" x2="242" y2="134"/>
    </g>
    <circle cx="185" cy="100" r="5" fill="#ffffff"/>
    <circle cx="145" cy="120" r="4" fill="#38bdf8"/>
    <circle cx="225" cy="120" r="4" fill="#38bdf8"/>
    <circle cx="128" cy="134" r="3" fill="#7dd3fc"/>
    <circle cx="162" cy="134" r="3" fill="#7dd3fc"/>
    <circle cx="242" cy="134" r="3" fill="#7dd3fc"/>
    <!-- Layer 3 (Top): M3 Ranked Winner -->
    <polygon points="185,34 295,68 185,102 75,68" fill="url(#isoTop)" stroke="#bae6fd" stroke-width="1.6"/>
    <!-- Winner Pillar -->
    <rect x="176" y="20" width="18" height="46" rx="3" fill="#34d399" stroke="#ffffff" stroke-width="1.2"/>
    <rect x="148" y="42" width="13" height="24" rx="2" fill="#7dd3fc" opacity="0.65"/>
    <rect x="208" y="46" width="13" height="20" rx="2" fill="#7dd3fc" opacity="0.5"/>
    <rect x="126" y="50" width="11" height="16" rx="2" fill="#7dd3fc" opacity="0.35"/>
    <rect x="232" y="52" width="11" height="14" rx="2" fill="#7dd3fc" opacity="0.3"/>
  </svg>`;
}

async function initHero3D() {
  renderHeroFallbackSVG();
  const canvas = document.getElementById('hero-3d-canvas');
  const fallback = document.getElementById('hero-3d-fallback');

  try {
    const THREE = await import('https://esm.sh/three@0.170.0');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 2, 3));
    renderer.setSize(370, 228, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 370 / 228, 0.1, 100);

    const ambient = new THREE.AmbientLight(0xdbeafe, 1.1);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 6, 20);
    rimLight.position.set(-4, 2, -4);
    scene.add(rimLight);

    const emeraldLight = new THREE.PointLight(0x34d399, 4, 15);
    emeraldLight.position.set(1.2, 2.8, 2.5);
    scene.add(emeraldLight);

    const stackGroup = new THREE.Group();
    scene.add(stackGroup);

    function makeLayerPlate(y, w, d, color, opacity, edgeColor) {
      const geo = new THREE.BoxGeometry(w, 0.12, d);
      const mat = new THREE.MeshPhysicalMaterial({
        color,
        transparent: true,
        opacity,
        roughness: 0.18,
        metalness: 0.15,
        clearcoat: 0.9,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = y;
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.85 })
      );
      mesh.add(edges);
      return mesh;
    }

    // Bottom Plate: M1 Corpus
    stackGroup.add(makeLayerPlate(-1.15, 2.75, 2.05, 0x00264d, 0.78, 0x38bdf8));
    // Stacked paper shards on M1
    for (let i = 0; i < 15; i++) {
      const shard = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.08 + (i % 3) * 0.05, 0.42),
        new THREE.MeshStandardMaterial({
          color: i % 4 === 0 ? 0x38bdf8 : 0xe0f2fe,
          roughness: 0.3,
          metalness: 0.2,
        })
      );
      const col = i % 5;
      const row = Math.floor(i / 5);
      shard.position.set(-0.92 + col * 0.46, -1.03, -0.58 + row * 0.56);
      stackGroup.add(shard);
    }

    // Middle Plate: M2 Tree & Dedup
    stackGroup.add(makeLayerPlate(0.0, 2.65, 1.95, 0x0369a1, 0.42, 0x7dd3fc));
    const nodePositions = [
      [0, 0.45, 0],
      [-0.75, 0.22, -0.35],
      [0.75, 0.22, 0.35],
      [-0.75, 0.22, 0.45],
      [0.75, 0.22, -0.42],
      [0, 0.18, -0.62],
    ];
    const nodeMeshes = nodePositions.map(([nx, ny, nz], idx) => {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(idx === 0 ? 0.12 : 0.075, 20, 20),
        new THREE.MeshStandardMaterial({
          color: idx === 0 ? 0xffffff : 0x38bdf8,
          emissive: idx === 0 ? 0x38bdf8 : 0x0284c7,
          emissiveIntensity: 0.55,
          roughness: 0.2,
        })
      );
      sp.position.set(nx, ny, nz);
      stackGroup.add(sp);
      return sp.position;
    });
    const linePts = [];
    for (let i = 1; i < nodeMeshes.length; i++) {
      linePts.push(nodeMeshes[0], nodeMeshes[i]);
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    stackGroup.add(
      new THREE.LineSegments(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 })
      )
    );

    // Top Plate: M3 Top-5 Ranking Pillars
    stackGroup.add(makeLayerPlate(1.05, 2.55, 1.85, 0x0054a6, 0.36, 0xbae6fd));
    const ranks = [
      { x: -0.78, z: 0.2, h: 0.32, c: 0x7dd3fc },
      { x: -0.38, z: -0.15, h: 0.48, c: 0x38bdf8 },
      { x: 0.02, z: 0.05, h: 0.96, c: 0x34d399, winner: true },
      { x: 0.44, z: -0.22, h: 0.38, c: 0x7dd3fc },
      { x: 0.82, z: 0.18, h: 0.24, c: 0x93c5fd },
    ];
    ranks.forEach((r) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, r.h, 0.24),
        new THREE.MeshStandardMaterial({
          color: r.c,
          emissive: r.winner ? 0x059669 : 0x0284c7,
          emissiveIntensity: r.winner ? 0.5 : 0.2,
          roughness: 0.22,
          metalness: 0.25,
        })
      );
      bar.position.set(r.x, 1.11 + r.h / 2, r.z);
      stackGroup.add(bar);
    });

    // Subtle vertical data beams connecting M1 -> M2 -> M3
    [
      [-1.05, -0.7],
      [1.05, 0.7],
      [-1.05, 0.7],
      [1.05, -0.7],
    ].forEach(([px, pz]) => {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 2.2, 8),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.45 })
      );
      beam.position.set(px, -0.05, pz);
      stackGroup.add(beam);
    });

    const state = { yaw: 28, pitch: 26, zoom: 104, light: 125 };

    function renderFrame() {
      const yawRad = (state.yaw * Math.PI) / 180;
      const pitchRad = (state.pitch * Math.PI) / 180;
      const dist = 7.2 / (state.zoom / 100);
      camera.position.set(
        Math.sin(yawRad) * Math.cos(pitchRad) * dist,
        Math.sin(pitchRad) * dist + 0.25,
        Math.cos(yawRad) * Math.cos(pitchRad) * dist
      );
      camera.lookAt(0, -0.18, 0);
      keyLight.intensity = 2.2 * (state.light / 125);
      renderer.render(scene, camera);
    }

    fallback.style.display = 'none';
    renderFrame();

    const bindSlider = (id, key) => {
      const input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('input', () => {
        state[key] = Number(input.value);
        renderFrame();
      });
    };
    bindSlider('ctrl-yaw', 'yaw');
    bindSlider('ctrl-pitch', 'pitch');
    bindSlider('ctrl-zoom', 'zoom');
    bindSlider('ctrl-light', 'light');
  } catch (err) {
    // Fallback isometric SVG remains cleanly visible
    console.warn('Three.js unavailable, using crisp isometric SVG fallback:', err);
  }
}

function initStudioControls() {
  const params = new URLSearchParams(window.location.search);
  const stage = document.getElementById('poster-stage');

  if (params.get('export') === '1') {
    document.body.classList.remove('studio-mode');
    document.body.classList.add('export-mode');
    return;
  }

  let autoFit = true;
  const applyScale = () => {
    if (!autoFit) {
      stage.style.transform = 'scale(1)';
      return;
    }
    const scale = Math.min((window.innerWidth - 48) / 1400, 0.92);
    stage.style.transform = `scale(${scale.toFixed(4)})`;
  };

  applyScale();
  window.addEventListener('resize', applyScale);

  document.getElementById('btn-fit')?.addEventListener('click', () => {
    autoFit = true;
    applyScale();
  });
  document.getElementById('btn-actual')?.addEventListener('click', () => {
    autoFit = false;
    applyScale();
  });
  document.getElementById('btn-export-preview')?.addEventListener('click', () => {
    const clean = document.body.classList.toggle('clean-preview');
    document.getElementById('poster-sheet').style.boxShadow = clean ? 'none' : '';
    if (clean) {
      window.open('?export=1', '_blank');
    }
  });
}

renderPipeline();
renderCoverageAndDedup();
renderFeaturesChart();
renderMrrChart();
renderAblationChart();
initStudioControls();
initHero3D();
