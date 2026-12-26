// Gera cidades/<id>/mapa.json com dados do OpenStreetMap.
// Uso: npm run cidade -- <id> [respostas-overpass.json ...]
import { readFile, writeFile } from 'node:fs/promises';
import { acrescentar } from './overture.mjs';
import { cobertura } from './worldcover.mjs';
import { olhar } from './cbers.mjs';
import { dentro as noContorno } from '../src/terreno.js';
import { abrir, especieDe, faixa, fileira } from './plantas-e-muros.mjs';

const [id, ...arquivos] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(id ?? '')) {
  console.error('Uso: npm run cidade -- <id-da-cidade>   (a pasta cidades/<id>/cidade.json precisa existir)');
  process.exit(1);
}
const pasta = new URL(`../cidades/${id}/`, import.meta.url);
const { centro: [LAT, LON], raio: R, construcoes, cobertura: solo, foto, fotoEncaixe, fotoErros = [], fotoNuvens = [] } = JSON.parse(await readFile(new URL('cidade.json', pasta)));
const M_LAT = 110574, M_LON = 111320 * Math.cos(LAT * Math.PI / 180);
const LONGE = R + 1400; // o mar e a praia seguem além da borda, até onde o jogo desenha o chão
const arred = v => Math.round(v * 10) / 10;
const metros = g => [(g.lon - LON) * M_LON, -(g.lat - LAT) * M_LAT];

async function baixar() {
  const a = R / M_LAT, b = R / M_LON;
  const em = k => `(${LAT - a * k},${LON - b * k},${LAT + a * k},${LON + b * k})`, caixa = em(1);
  const chaves = ['highway', 'building', 'natural', 'leisure', 'landuse', 'amenity', 'shop', 'waterway', 'barrier'];
  const consulta = `[out:json][timeout:60];(${chaves.map(k => `nwr[${k}]${caixa};`).join('')}relation[type=restriction]${caixa};way[natural=coastline]${em(LONGE / R)};);out geom;`;
  const servidores = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(servidores[i % 2], {
        method: 'POST', body: new URLSearchParams({ data: consulta }),
        headers: { 'User-Agent': 'trampos-gerador/1.0' }, signal: AbortSignal.timeout(70000),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j.remark) throw new Error(j.remark);
      return [j];
    } catch (e) {
      console.error(`tentativa ${i + 1} falhou: ${e.message}`);
      await new Promise(ok => setTimeout(ok, 5000));
    }
  }
  throw new Error('O Overpass não respondeu. Tente de novo mais tarde.');
}

const respostas = arquivos.length
  ? await Promise.all(arquivos.map(async f => JSON.parse(await readFile(f))))
  : await baixar();
const elementos = new Map(respostas.flatMap(r => r.elements).map(e => [e.type + e.id, e]));

const dentro = ([x, z]) => Math.abs(x) <= R && Math.abs(z) <= R;
const plano = pts => pts.flatMap(p => p.map(arred));

// Corta um segmento no quadrado da cidade (Liang–Barsky).
function cortar([x0, z0], [x1, z1], R) {
  let a = 0, b = 1;
  const dx = x1 - x0, dz = z1 - z0;
  for (const [p, q] of [[-dx, x0 + R], [dx, R - x0], [-dz, z0 + R], [dz, R - z0]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    if (p < 0) a = Math.max(a, q / p); else b = Math.min(b, q / p);
  }
  return a < b ? [[x0 + dx * a, z0 + dz * a], [x0 + dx * b, z0 + dz * b]] : null;
}
function cortarLinha(pts, lado = R) {
  const partes = [];
  let atual = null;
  for (let i = 1; i < pts.length; i++) {
    const s = cortar(pts[i - 1], pts[i], lado);
    if (!s) { atual = null; continue; }
    if (!atual) partes.push(atual = [s[0]]);
    atual.push(s[1]);
    if (Math.max(...pts[i].map(Math.abs)) > lado) atual = null;
  }
  return partes;
}
// Corta um polígono no quadrado da cidade (Sutherland–Hodgman).
function cortarPoligono(pts, R) {
  for (const [eixo, sinal] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
    const ok = p => p[eixo] * sinal <= R, saida = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      if (ok(p)) saida.push(p);
      if (ok(p) !== ok(q)) {
        const t = (R * sinal - p[eixo]) / (q[eixo] - p[eixo]);
        saida.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    pts = saida;
  }
  return pts;
}

// O mar, a partir da linha da costa: no OpenStreetMap ela corre com a água à direita. Junta os trechos, corta no quadrado e fecha pela beira dele.
// shortcut: ignora ilha e trecho que não chega à beira; tratar quando uma cidade precisar.
function marDe(trechos, L) {
  const linhas = [], igual = (a, b) => a[0] === b[0] && a[1] === b[1];
  for (let l of trechos) {
    for (let i; (i = linhas.findIndex(o => igual(o[0], l.at(-1)) || igual(o.at(-1), l[0]))) >= 0;) { const [o] = linhas.splice(i, 1); l = igual(o[0], l.at(-1)) ? [...l, ...o.slice(1)] : [...o, ...l.slice(1)]; }
    linhas.push(l);
  }
  // Posição na beira do quadrado, no sentido horário a partir do canto noroeste
  const volta = ([x, z]) => Math.abs(z + L) < 0.01 ? x + L : Math.abs(x - L) < 0.01 ? 3 * L + z : Math.abs(z - L) < 0.01 ? 5 * L - x : Math.abs(x + L) < 0.01 ? 7 * L - z : NaN;
  const quinas = [[L, -L], [L, L], [-L, L], [-L, -L]], sobra = linhas.flatMap(l => cortarLinha(l, L)).filter(l => { const ok = !Number.isNaN(volta(l[0]) + volta(l.at(-1))); if (!ok) console.error('trecho da costa ignorado: não chega à beira'); return ok; }), mares = [];
  while (sobra.length) {
    const mar = sobra.pop(), inicio = mar[0];
    for (;;) {
      const s = volta(mar.at(-1)), falta = p => (volta(p) - s + 8 * L) % (8 * L), prox = [inicio, ...sobra.map(l => l[0])].reduce((a, b) => falta(b) < falta(a) ? b : a);
      mar.push(...quinas.map((q, i) => [q, (2 * L * (i + 1) - s + 8 * L) % (8 * L)]).filter(q => q[1] < falta(prox)).sort((a, b) => a[1] - b[1]).map(q => q[0]));
      if (prox === inicio) break;
      mar.push(...sobra.splice(sobra.findIndex(l => l[0] === prox), 1)[0]);
    }
    mares.push(plano(mar));
  }
  return mares;
}

// Contornos externos em metros. shortcut: ignora furos (ilhas, pátios), tratar quando uma cidade precisar.
function contornos(e) {
  const igual = (a, b) => a.lat === b.lat && a.lon === b.lon;
  let linhas = e.type === 'way' ? [e.geometry]
    : (e.members ?? []).filter(m => m.role === 'outer' && m.geometry).map(m => m.geometry);
  linhas = linhas.map(l => l.filter(Boolean));
  const aneis = [];
  while (linhas.length) {
    let anel = linhas.pop();
    for (let achou = true; achou && !igual(anel[0], anel.at(-1));) {
      achou = false;
      for (const [i, l] of linhas.entries()) {
        const l2 = igual(l[0], anel.at(-1)) ? l : igual(l.at(-1), anel.at(-1)) ? [...l].reverse() : null;
        if (l2) { anel = anel.concat(l2.slice(1)); linhas.splice(i, 1); achou = true; break; }
      }
    }
    if (anel.length > 3 && igual(anel[0], anel.at(-1))) aneis.push(anel.slice(0, -1).map(metros));
  }
  return aneis;
}

const LARGURA = {
  motorway: 12, trunk: 11, primary: 10, secondary: 9, tertiary: 8, residential: 7, unclassified: 6.5,
  living_street: 6, service: 4.5, pedestrian: 5, footway: 2.4, cycleway: 2.4, path: 1.8,
};
const COMIDA = new Set(['restaurant', 'cafe', 'fast_food', 'ice_cream', 'food_court']);
const VERDE = new Set(['park', 'garden', 'grass', 'grassland', 'wood', 'forest', 'recreation_ground', 'village_green', 'meadow', 'scrub', 'dog_park', 'cemetery', 'flowerbed']);
const SINAL = { traffic_signals: 'semaforo', stop: 'pare', give_way: 'preferencia' };
// O que não é asfalto nem concreto. Piso fora desta lista, ou não informado, fica sem o campo.
const PISO = { sett: 'pedra', cobblestone: 'pedra', unhewn_cobblestone: 'pedra', paving_stones: 'bloco', unpaved: 'terra', dirt: 'terra', earth: 'terra', ground: 'terra', gravel: 'terra', compacted: 'terra', sand: 'terra' };
// Áreas abertas com uso conhecido. Estacionamento é asfalto com vagas; as outras têm piso de cimento, menos a obra.
const PATIO_DE = { parking: 'vagas', construction: 'terra', ...Object.fromEntries(['school', 'college', 'university', 'hospital', 'bus_station', 'fuel', 'marketplace', 'place_of_worship', 'courthouse', 'police', 'prison', 'fire_station', 'sports_centre', 'stadium', 'industrial', 'commercial', 'retail', 'hotel'].map(k => [k, 'cimento'])) };
// Nome de cor vira tinta de parede de verdade: o vermelho puro do computador não existe em prédio
const TINTA = { white: '#f2f0ea', black: '#3b3c40', grey: '#9a9c9d', gray: '#9a9c9d', red: '#b0453a', brown: '#94694a', blue: '#3f6fa3', yellow: '#e3bf4d', orange: '#d08542', green: '#6f9a68', beige: '#e4d6b8', pink: '#e0a9ad' };
const COBERTURA = { roof_tiles: '#a5512f', eternit: '#a3a39d', metal_sheet: '#aab1b5', metal: '#aab1b5' };
const cor = v => TINTA[v] ?? (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v.toLowerCase() : undefined);
const numero = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return n > 0 ? n : 0; };

const mapa = { fonte: '© OpenStreetMap contributors, ODbL 1.0', data: respostas[0].osm3s?.timestamp_osm_base?.slice(0, 10),
  ruas: [], predios: [], agua: [], canais: [], verde: [], patios: [], arvores: [], especies: '', muros: [], faixas: [], comidas: [], sinais: [], proibidas: [], onibus: [] };

// Conversão proibida: o ponto de onde se vem, o cruzamento e o ponto para onde não se vai (`so`: o único para onde se vai).
// shortcut: só as que passam por um ponto; tratar as que passam por uma via quando uma cidade precisar.
function proibir(e, t) {
  const um = papel => (e.members ?? []).find(m => m.role === papel), [de, via, para] = ['from', 'via', 'to'].map(um);
  if (!t.restriction || via?.type !== 'node' || !de?.geometry || !para?.geometry || !dentro(metros(via))) return;
  const vizinho = g => { const i = g.findIndex(q => q && q.lat === via.lat && q.lon === via.lon); return i < 0 ? null : g[i + 1] ?? g[i - 1]; };
  const pontos = [vizinho(de.geometry), via, vizinho(para.geometry)];
  if (pontos.every(Boolean)) mapa.proibidas.push({ so: t.restriction.startsWith('only') ? 1 : undefined, p: plano(pontos.map(metros)) });
}

const MURO = { wall: 'muro', fence: 'grade' }, costa = [], muros = [], portoes = [], fileiras = [], correntes = [];
const AGUA_CORRENTE = { river: 10, stream: 3, canal: 3, drain: 3 }; // largura, em metros, quando o OpenStreetMap só traz a linha
for (const e of elementos.values()) {
  const t = e.tags ?? {};
  if (e.type === 'node') {
    const p = metros(e);
    if (!dentro(p)) continue;
    if (['gate', 'lift_gate', 'swing_gate', 'entrance'].includes(t.barrier)) portoes.push([...p, 2.5]);
    if (t.natural === 'tree') { mapa.arvores.push(...plano([p])); mapa.especies += especieDe(t); }
    else if (SINAL[t.highway]) mapa.sinais.push({ t: SINAL[t.highway], p: plano([p]) });
    else if (t.highway === 'bus_stop') mapa.onibus.push(...plano([p]));
    else if (t.highway === 'crossing') mapa.faixas.push(...plano([p]));
    else if (COMIDA.has(t.amenity) || t.shop === 'bakery') mapa.comidas.push(...plano([p]));
    continue;
  }
  if (t.natural === 'coastline' && e.type === 'way') costa.push(e.geometry.map(metros)); // o mesmo contorno pode ser também muro ou praia
  if (t.type === 'restriction') { proibir(e, t); continue; }
  if (MURO[t.barrier] && e.type === 'way') muros.push({ t: MURO[t.barrier], h: numero(t.height) || undefined, v: e.geometry.map(metros) }); // o mesmo contorno pode ser também escola ou parque
  if (AGUA_CORRENTE[t.waterway] && e.type === 'way' && !t.tunnel && t.covered !== 'yes') { for (const l of cortarLinha(e.geometry.map(metros))) correntes.push([l, numero(t.width) || AGUA_CORRENTE[t.waterway]]); continue; }
  if (t.natural === 'tree_row' && e.type === 'way') { fileiras.push([e.geometry.map(metros), especieDe(t)]); continue; }
  if (t.highway && e.type === 'way') {
    const c = t.highway.replace(/_link$/, '');
    if (!LARGURA[c] || t.tunnel === 'yes' || t.area === 'yes') continue;
    const faixas = numero(t.lanes);
    const l = faixas && LARGURA[c] > 6 ? Math.max(6, Math.min(16, faixas * 3.4)) : LARGURA[c];
    const pts = e.geometry.map(metros);
    if (t.oneway === '-1') pts.reverse();
    const m = t.oneway === 'yes' || t.oneway === '-1' || t.junction === 'roundabout' ? 1 : 0;
    for (const p of cortarLinha(pts)) mapa.ruas.push({ c, n: t.name, l, m, v: numero(t.maxspeed) || undefined, f: faixas || undefined, s: PISO[t.surface], r: t.junction === 'roundabout' ? 1 : undefined, e: t.service === 'parking_aisle' ? 1 : undefined, p: plano(p) });
    continue;
  }
  const verde = [t.leisure, t.landuse, t.natural].find(v => VERDE.has(v));
  const praia = t.natural === 'beach' || t.natural === 'sand', agua = t.natural === 'water' || t.landuse === 'reservoir' || t.waterway === 'riverbank';
  const comida = COMIDA.has(t.amenity) || t.shop === 'bakery';
  const patio = ['multi-storey', 'underground', 'street_side', 'lane'].includes(t.parking) ? undefined : [t.amenity, t.landuse, t.leisure, t.tourism].map(v => PATIO_DE[v]).find(Boolean);
  if (!t.building && !verde && !praia && !agua && !comida && !patio && t.leisure !== 'pitch') continue;
  for (const anel of contornos(e)) {
    const meio = [0, 1].map(k => anel.reduce((s, p) => s + p[k], 0) / anel.length);
    if (comida && dentro(meio)) mapa.comidas.push(...plano([meio]));
    if (t.building && t.building !== 'no') {
      const p = plano(cortarPoligono(anel, R));
      if (p.length < 6) continue;
      mapa.predios.push({ id: e.id, t: t.building, p,
        h: numero(t.height) || numero(t['building:levels']) * 3.1 || undefined, b: numero(t.min_height) || undefined, cor: cor(t['building:colour']), topo: cor(t['roof:colour']) ?? COBERTURA[t['roof:material']] });
    } else if (agua || verde || praia || patio || t.leisure === 'pitch') {
      const p = plano(cortarPoligono(anel, praia ? LONGE : R));
      if (p.length < 6) continue;
      if (agua) mapa.agua.push(p); else if (patio) mapa.patios.push({ t: patio, p }); else mapa.verde.push({ t: praia || t.surface === 'sand' || t.sport === 'beachvolleyball' ? 'areia' : verde ? 'grama' : 'quadra', p });
    }
  }
}

if (costa.length) mapa.mar = marDe(costa, LONGE);
// O rio largo costuma ter a linha do meio e também o contorno: fica o contorno
for (const [l, largura] of correntes) if (!l.every(q => mapa.agua.some(a => noContorno(a, ...q)))) mapa.canais.push(plano(faixa(l, largura)));
for (const { t, h, v } of muros) for (const linha of cortarLinha(v)) for (const p of abrir(linha, portoes, mapa.ruas)) mapa.muros.push({ t, h, p: plano(p) });
// Fileira desenhada como linha: só onde ninguém marcou as árvores uma a uma
const soltas = mapa.arvores.flatMap((x, i) => i % 2 ? [] : [[x, mapa.arvores[i + 1]]]);
for (const [linha, especie] of fileiras) for (const p of fileira(linha)) if (dentro(p) && !soltas.some(a => Math.hypot(a[0] - p[0], a[1] - p[1]) < 5)) { mapa.arvores.push(...plano([p])); mapa.especies += especie; }

if (construcoes === 'overture') {
  await acrescentar(mapa, [LAT, LON], R, ([lat, lon]) => metros({ lat, lon }));
  mapa.fonte = '© OpenStreetMap contributors, Overture Maps Foundation (Google, Microsoft), ODbL 1.0';
}
// O satélite fica puro, numa camada só dele: a licença (CC BY) é outra. O jogo o mistura com os pátios ao abrir.
const coordenada = (x, z) => [LAT - z / M_LAT, LON + x / M_LON];
if (solo === 'worldcover') {
  mapa.chao = { lado: 10, linhas: await cobertura(R, 10, coordenada) };
  mapa.fonte += '; chao: © ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, CC BY 4.0';
}

// O mesmo vale para o que se leu na foto do INPE: um algarismo por prédio, por casa e por quadrado de chão.
if (foto) {
  const r = await olhar(foto, mapa, R, [LAT, LON], coordenada, 10, fotoErros.map(([lat, lon]) => metros({ lat, lon })), fotoEncaixe, fotoNuvens.map(([lat, lon, r]) => [...metros({ lat, lon }), r])), conta = l => [...'01234'].map(k => [...l].filter(q => q === k).length).join('/');
  mapa.foto = r.foto;
  mapa.fonte += `; foto: CBERS-4A/WPM ${foto.replace(/.*_(\d{4})(\d\d)(\d\d)_.*/, '$3/$2/$1')}, © INPE, CC BY 4.0`;
  console.log(`foto deslocada ${r.desvio.join(' m, ')} m, cores × ${r.ganho.join(' ')}; não sei/cerâmica/cinza/claro/escuro: prédios ${conta(r.foto.predios)}, casas ${conta(r.foto.casas)}; não sei/mato/mata/cimento/terra: ${conta(r.foto.chao.join(''))}; ${r.foto.achados.length} construções só na foto; ${Object.keys(r.foto.alturas.predios).length + Object.keys(r.foto.alturas.casas).length} torres pela sombra`);
}

const listas = Object.entries(mapa).map(([k, v]) => `${JSON.stringify(k)}:${Array.isArray(v) && typeof v[0] === 'object'
  ? `[\n${v.map(i => JSON.stringify(i)).join(',\n')}\n]` : JSON.stringify(v)}`);
await writeFile(new URL('mapa.json', pasta), `{${listas.join(',\n')}}\n`);
console.log(`${id}: ${mapa.ruas.length} vias, ${mapa.predios.length} prédios, ${mapa.casas?.length ?? 0} casas, ${mapa.arvores.length / 2} árvores (${[...mapa.especies].filter(e => e !== '0').length} com espécie), ${mapa.muros.length} muros e grades, ${mapa.faixas.length / 2} faixas de pedestre, ${mapa.comidas.length / 2} lugares de comida, ${mapa.agua.length} águas, ${mapa.mar ? 'mar, ' : ''}${mapa.verde.filter(v => v.t === 'areia').length} praias, ${mapa.canais.length} canais, ${mapa.sinais.length} sinais, ${mapa.proibidas.length} conversões proibidas, ${mapa.onibus.length / 2} pontos de ônibus, ${mapa.patios.length} pátios, ${mapa.predios.filter(p => p.cor).length} prédios com cor`);
