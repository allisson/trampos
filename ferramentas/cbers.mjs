// Foto do satélite CBERS-4A, câmera WPM, do INPE (CC BY 4.0): cinza com 2 m por ponto e cor com 8 m.
// Só o gerador usa isto. O jogo recebe classes prontas em mapa.json, nunca a foto.
import { inflateSync } from 'node:zlib';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarTerreno, casasDoMapa, dentro, RUA, AGUA, SOLIDO, CALCADA } from '../src/terreno.js';

const TAMANHO = { 3: 2, 4: 4, 12: 8 };
const FOLGA = 80; // metros além da cidade: a foto chega deslocada

// Latitude e longitude → metros na grade UTM da foto (elipsoide WGS84, hemisfério sul).
export function utm(lat, lon, zona) {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), n = f / (2 - f), r = Math.PI / 180, A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64);
  const L = (lon - (zona * 6 - 183)) * r, s = Math.sin(lat * r), t = Math.sinh(Math.atanh(s) - Math.sqrt(e2) * Math.atanh(Math.sqrt(e2) * s));
  const x = Math.atan2(t, Math.cos(L)), y = Math.atanh(Math.sin(L) / Math.sqrt(1 + t * t)), alfa = [n / 2 - 2 / 3 * n * n + 5 / 16 * n ** 3, 13 / 48 * n * n - 3 / 5 * n ** 3, 61 / 240 * n ** 3];
  let E = y, N = x;
  alfa.forEach((k, i) => { const j = 2 * (i + 1); E += k * Math.cos(j * x) * Math.sinh(j * y); N += k * Math.sin(j * x) * Math.cosh(j * y); });
  return [500000 + 0.9996 * A * E, 10000000 + 0.9996 * A * N];
}

// O servidor do INPE é lento e às vezes derruba a conexão.
async function pedir(url, de, n) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { Range: `bytes=${de}-${de + n - 1}` }, signal: AbortSignal.timeout(120000) });
      if (r.status !== 206) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (i === 4) throw new Error(`foto do CBERS: ${e.message}`); }
  }
}

// Recorte de uma faixa em volta do centro: { v, larg, alt, passo, leste, norte }, com `leste` e `norte` do canto noroeste.
async function recorte(url, raio, centro, zona) {
  const copia = join(tmpdir(), 'trampos-cbers', `${url.split('/').at(-1)}-${centro.join('_')}-${raio}.json`);
  try { const { dados, ...r } = JSON.parse(await readFile(copia)); const b = Buffer.from(dados, 'base64'); return { ...r, v: new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }; } catch { /* ainda não baixada */ }
  const ifd = (await pedir(url, 0, 8)).readUInt32LE(4), topo = await pedir(url, ifd, 4096), campos = new Map();
  for (let i = 0; i < topo.readUInt16LE(0); i++) { const e = 2 + i * 12; campos.set(topo.readUInt16LE(e), e); }
  const campo = async (t, de = 0, ate = Infinity) => {
    const e = campos.get(t); if (e === undefined) return [];
    const tipo = topo.readUInt16LE(e + 2), T = TAMANHO[tipo], n = Math.min(topo.readUInt32LE(e + 4), ate) - de, b = n * T <= 4 ? topo.subarray(e + 8) : await pedir(url, topo.readUInt32LE(e + 8) + de * T, n * T);
    return Array.from({ length: n }, (_, i) => tipo === 3 ? b.readUInt16LE(i * 2) : tipo === 4 ? b.readUInt32LE(i * 4) : b.readDoubleLE(i * 8));
  };
  const [[largura], [altura], [bits], [compressao], [porFaixa], [previsao = 1], [passo], canto] = await Promise.all([256, 257, 258, 259, 278, 317, 33550, 33922].map(t => campo(t)));
  if (bits !== 16 || compressao !== 8 || porFaixa !== 1 || previsao > 2) throw new Error('foto do CBERS: formato desconhecido');
  const [E, N] = utm(...centro, zona), r = raio + FOLGA, c0 = Math.floor((E - r - canto[3]) / passo), l0 = Math.floor((canto[4] - N - r) / passo), lado = Math.ceil(2 * r / passo);
  if (c0 < 0 || l0 < 0 || c0 + lado > largura || l0 + lado > altura) throw new Error('foto do CBERS: a cidade passa da borda da foto');
  const [de, tam] = await Promise.all([campo(273, l0, l0 + lado), campo(279, l0, l0 + lado)]), v = new Uint16Array(lado * lado), partes = [];
  for (let i = 0; i < lado; i += 50) partes.push(i);
  let feitas = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let i; (i = partes.shift()) !== undefined;) {
      const f = Math.min(lado, i + 50), b = await pedir(url, de[i], de[f - 1] + tam[f - 1] - de[i]);
      for (let l = i; l < f; l++) {
        const linha = inflateSync(b.subarray(de[l] - de[i], de[l] - de[i] + tam[l]));
        for (let c = 0, soma = 0; c < c0 + lado; c++) { const q = linha.readUInt16LE(c * 2); soma = previsao === 2 ? soma + q & 65535 : q; if (c >= c0) v[l * lado + c - c0] = soma; }
      }
      console.error(`${url.split('_').at(-1)}: ${feitas += f - i}/${lado} linhas`);
    }
  }));
  const saida = { larg: lado, alt: lado, passo, leste: canto[3] + c0 * passo, norte: canto[4] - l0 * passo };
  await mkdir(join(tmpdir(), 'trampos-cbers'), { recursive: true });
  await writeFile(copia, JSON.stringify({ ...saida, dados: Buffer.from(v.buffer).toString('base64') }));
  return { ...saida, v };
}

// As cinco faixas (cinza, azul, verde, vermelho e infravermelho) da foto `id`, como CBERS_4A_WPM_20250418_193_122_L2.
async function faixas(id, raio, centro) {
  const r = await fetch(`https://data.inpe.br/bdc/stac/v1/collections/CB4A-WPM-L2-DN-1/items/${id}`);
  if (!r.ok) throw new Error(`foto do CBERS: ${r.status}`);
  const { assets } = await r.json(), zona = Math.floor((centro[1] + 180) / 6) + 1, saida = [];
  for (const b of [1, 2, 3, 4, 0]) saida[b] = await recorte(assets[`BAND${b}`].href, raio, centro, zona);
  return { zona, bandas: saida };
}

const meios = p => { const l = []; for (let i = 2; i < p.length; i += 2) l.push([(p[i - 2] + p[i]) / 2, (p[i - 1] + p[i + 1]) / 2]); return l; };
const centroDe = p => [0, 1].map(k => { let s = 0; for (let i = k; i < p.length; i += 2) s += p[i]; return s / (p.length / 2); });

// A foto já no lugar do mapa: `ver(x, z)` dá [cinza, azul, verde, vermelho, infravermelho], sem a névoa.
// Ela chega dezenas de metros fora: o lugar certo é o que põe mais vermelho nas casas e menos nas ruas.
// `encaixe` é esse lugar já conferido: sem ele, um prédio novo no mapa move a foto 1 m e muda os achados que uma pessoa olhou.
async function fotografar(id, raio, centro, coordenada, mapa, encaixe) {
  const { zona, bandas } = await faixas(id, raio, centro), o = utm(...coordenada(0, 0), zona);
  const [ex, ez] = [[1000, 0], [0, 1000]].map(q => utm(...coordenada(...q), zona).map((v, i) => (v - o[i]) / 1000));
  const nevoa = bandas.map(b => Float64Array.from(b.v).sort()[Math.floor(b.v.length * 0.001)]);
  const banda = (k, x, z) => {
    const b = bandas[k], c = (o[0] + ex[0] * x + ez[0] * z - b.leste) / b.passo - 0.5, l = (b.norte - o[1] - ex[1] * x - ez[1] * z) / b.passo - 0.5, i = Math.floor(c), j = Math.floor(l), u = c - i, w = l - j, q = j * b.larg + i;
    return Math.max(1, (b.v[q] * (1 - u) + b.v[q + 1] * u) * (1 - w) + (b.v[q + b.larg] * (1 - u) + b.v[q + b.larg + 1] * u) * w - nevoa[k]);
  };
  const ver = ([dx, dz]) => ({ desvio: [dx, dz], ver: (x, z) => [0, 1, 2, 3, 4].map(k => banda(k, x + dx, z + dz)) });
  if (encaixe) return ver(encaixe);
  const casas = [...mapa.predios, ...mapa.casas ?? []].filter((_, i) => i % 3 === 0).map(c => centroDe(c.p)), ruas = mapa.ruas.filter(r => r.l >= 7).flatMap(r => meios(r.p));
  const vermelho = (l, dx, dz) => l.reduce((s, [x, z]) => s + banda(3, x + dx, z + dz) / banda(1, x + dx, z + dz), 0) / l.length;
  let melhor = { s: -Infinity, x: 0, z: 0 };
  for (const [r, passo] of [[60, 5], [5, 1]]) { const { x: x0, z: z0 } = melhor; for (let x = x0 - r; x <= x0 + r; x += passo) for (let z = z0 - r; z <= z0 + r; z += passo) { const s = vermelho(casas, x, z) - vermelho(ruas, x, z); if (s > melhor.s) melhor = { s, x, z }; } }
  if (!(melhor.s > 0.05) || Math.max(Math.abs(melhor.x), Math.abs(melhor.z)) > 60) throw new Error('foto do CBERS: não deu para encaixar a foto no mapa');
  return ver([melhor.x, melhor.z]);
}

const verdura = v => (v[4] - v[3]) / (v[4] + v[3]), rubor = v => v[3] / v[1];

// Os limites saíram dos telhados que o OpenStreetMap descreve em Campina Grande: quase toda cerâmica passa de 1,9, e nenhum cinza chega lá.
// shortcut: limites medidos numa foto só; conferir de novo ao usar outra data ou outra cidade.
export function telhadoDe(v) { // '1' cerâmica, '2' cinza, '3' claro, '4' escuro; '0' quando a sombra, a copa de uma árvore ou a mistura não deixa saber
  if (v[0] < 90 || verdura(v) > 0.35) return '0';
  if (rubor(v) >= 1.9) return '1';
  return rubor(v) > 1.75 ? '0' : v[0] > 320 ? '3' : v[0] < 150 ? '4' : '2';
}
export function chaoDe(v) { // os algarismos de `chaoAberto`: '1' mato, '3' cimento, '4' terra; '0' sem certeza
  if (v[0] < 90) return '0';
  if (verdura(v) > 0.3) return '1';
  return verdura(v) > 0.22 ? '0' : rubor(v) < 1.6 ? '3' : rubor(v) > 1.7 && rubor(v) < 2.3 ? '4' : '0';
}

const mediana = l => [0, 1, 2, 3, 4].map(k => l.map(v => v[k]).sort((a, b) => a - b)[l.length >> 1]);

// O sol das 9h43 de 18/04 em Campina Grande: para onde a sombra cai e quantos metros de altura vale cada metro dela.
// shortcut: hora e lugar de uma foto só; calcular da data e da posição ao usar outra foto.
const SOMBRA = [-0.81, 0.58], ALTURA = 1.68, ESCURO = 115, BREU = 80; // asfalto passa de 80: só a sombra de prédio fica abaixo

// Construções que faltam nos mapas: manchas claras ou de cerâmica no chão livre que cabem num retângulo e fazem sombra.
// É a sombra que separa um telhado de um pátio claro. Telhado cinza da cor da rua não aparece aqui.
export function acharConstrucoes(ver, terreno, raio) {
  const n = raio * 2, em = o => [o % n + 0.5 - raio, Math.floor(o / n) + 0.5 - raio], cinza = new Float32Array(n * n), livre = new Uint8Array(n * n), ceramica = new Uint8Array(n * n), achados = [];
  for (let o = 0; o < n * n; o++) {
    const v = ver(...em(o)); cinza[o] = v[0];
    livre[o] = !(terreno.em(...em(o)) & (RUA | AGUA | SOLIDO | CALCADA)) && verdura(v) < 0.22 ? 1 : 0; ceramica[o] = telhadoDe(v) === '1' ? 1 : 0;
  }
  const tom = (x, z) => ver(Math.max(-raio, Math.min(raio, x)), Math.max(-raio, Math.min(raio, z)))[0];
  for (const corte of [0, 180, 220, 260, 300, 350, 420, 520]) {
    const serve = o => livre[o] && (corte ? cinza[o] > corte : ceramica[o]), visto = new Uint8Array(n * n);
    for (let s = 0; s < n * n; s++) {
      if (visto[s] || !serve(s)) continue;
      const mancha = [s]; visto[s] = 1;
      for (let q = 0; q < mancha.length; q++) { const o = mancha[q], c = o % n; for (const w of [c ? o - 1 : -1, c < n - 1 ? o + 1 : -1, o - n, o + n]) if (w >= 0 && w < n * n && !visto[w] && serve(w)) { visto[w] = 1; mancha.push(w); } }
      if (mancha.length < 150 || mancha.length > 12000) continue;
      // O menor retângulo girado, sem os 3% mais afastados de cada lado
      let r = null;
      for (let g = 0; g < 90; g += 3) {
        const c = Math.cos(g * Math.PI / 180), k = Math.sin(g * Math.PI / 180), us = new Float32Array(mancha.length), vs = us.slice(), fora = Math.floor(mancha.length * 0.03);
        mancha.forEach((o, i) => { const [x, z] = em(o); us[i] = x * c + z * k; vs[i] = z * c - x * k; }); us.sort(); vs.sort();
        const [u0, v0] = [us, vs].map(l => l[fora] - 0.5), [u1, v1] = [us, vs].map(l => l.at(-1 - fora) + 0.5), area = (u1 - u0) * (v1 - v0);
        if (!r || area < r.area) r = { area, u0, u1, v0, v1, c, k };
      }
      const { area, u0, u1, v0, v1, c, k } = r, P = (u, v) => [u * c - v * k, u * k + v * c];
      if (area < 150 || Math.min(u1 - u0, v1 - v0) < 8) continue;
      let cheio = 0, total = 0, preso = 0; const vistos = [];
      for (let u = u0 + 0.5; u < u1; u++) for (let v = v0 + 0.5; v < v1; v++) {
        const [x, z] = P(u, v), o = Math.floor(z + raio) * n + Math.floor(x + raio), t = terreno.em(x, z); total++;
        if (t & (RUA | AGUA | SOLIDO | CALCADA)) preso++;
        if (serve(o)) cheio++; vistos.push(ver(x, z));
      }
      if (cheio / total < 0.7 || preso / total > 0.07) continue;
      // Nos lados virados para a sombra, o chão logo adiante tem de estar escuro
      let lados = 0, escuros = 0; const compridas = [];
      for (const [nu, nv] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const [nx, nz] = P(nu, nv); if (nx * SOMBRA[0] + nz * SOMBRA[1] < 0.35) continue;
        const [de, ate] = nu ? [v0, v1] : [u0, u1], beira = nu ? (nu > 0 ? u1 : u0) : nv > 0 ? v1 : v0;
        for (let s = de + 1.5; s < ate - 1; s += 1.5) {
          const [x, z] = nu ? P(beira, s) : P(s, beira); lados++;
          if ([0.5, 1.25, 2, 2.75, 3.5, 4.25, 5].some(d => tom(x + nx * d, z + nz * d) < ESCURO)) escuros++;
          let fim = 0; for (let d = 1; d < 70 && d - fim < 4; d++) if (tom(x + SOMBRA[0] * d, z + SOMBRA[1] * d) < BREU) fim = d;
          compridas.push(fim);
        }
      }
      if (escuros / lados < 0.35) continue;
      const h = Math.round(compridas.sort((a, b) => a - b)[compridas.length >> 1] * ALTURA);
      achados.push({ nota: cheio / total * (0.5 + escuros / lados / 2) * Math.min(1.3, 0.7 + area / 2000), h, c: telhadoDe(mediana(vistos)), p: [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)].flat().map(q => Math.round(q * 10) / 10) });
    }
  }
  // A mesma construção sai em vários cortes: fica a de melhor nota
  const pontos = ({ p }) => Array.from({ length: 49 }, (_, i) => [0, 1].map(e => p[e] + (p[2 + e] - p[e]) * (i % 7) / 6 + (p[6 + e] - p[e]) * Math.floor(i / 7) / 6)), toca = (a, b) => pontos(a).some(q => dentro(b.p, ...q)), ficam = [];
  for (const a of achados.sort((x, y) => y.nota - x.nota)) if (!ficam.some(b => toca(a, b) || toca(b, a))) ficam.push(a);
  // Canto em cima da rua: o contorno recua de meio em meio metro até sair dela
  const recuar = p => {
    const lado = [2, 6].map(i => Math.hypot(p[i] - p[0], p[i + 1] - p[1])), em = (a, b) => [0, 1].map(e => p[e] + (p[2 + e] - p[e]) * a + (p[6 + e] - p[e]) * b);
    for (let f = 0; ; f += 0.5) {
      const [a, b] = lado.map(l => f / l), N = Math.ceil(Math.max(...lado) * 2.5), P = (i, k) => em(a + (1 - 2 * a) * i, b + (1 - 2 * b) * k);
      if (f > Math.min(...lado) / 4) return null;
      if (!Array.from({ length: (N + 1) ** 2 }, (_, i) => P(i % (N + 1) / N, Math.floor(i / (N + 1)) / N)).some(q => terreno.em(...q) & (RUA | AGUA))) return [P(0, 0), P(1, 0), P(1, 1), P(0, 1)].flat().map(q => Math.round(q * 10) / 10);
    }
  };
  return ficam.map(({ p, c, h }) => ({ p: recuar(p), c, h: h > 10 ? h : undefined })).filter(a => a.p); // sombra curta não diz a altura: o jogo a tira da área
}

// O que a foto conta de cada prédio, de cada casa e de cada quadrado de `lado` metros de chão aberto, e as construções que só ela mostra.
// `erros` são lugares, em metros, onde uma pessoa olhou o achado na foto e viu que não é construção.
export async function olhar(id, mapa, raio, centro, coordenada, lado, erros = [], encaixe) {
  const { ver, desvio } = await fotografar(id, raio, centro, coordenada, mapa, encaixe), terreno = criarTerreno(mapa, raio);
  if (mapa.casas) casasDoMapa(mapa, terreno);
  const telhado = ({ p }) => {
    const [xs, zs] = [0, 1].map(k => p.filter((_, i) => i % 2 === k)), l = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1.5) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1.5) if (dentro(p, x, z)) l.push(ver(x, z));
    return l.length ? telhadoDe(mediana(l)) : '0';
  };
  const achados = acharConstrucoes(ver, terreno, raio).filter(({ p }) => !erros.some(q => dentro(p, ...q)));
  for (const { p } of achados) terreno.poligono(p, SOLIDO);
  const n = Math.round(raio * 2 / lado), verde = Array.from({ length: n }, () => Array(n).fill('0')), chao = Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => {
    const l = [];
    for (let a = 1; a < 8; a += 2) for (let b = 1; b < 8; b += 2) { const x = (i + a / 8) * lado - raio, z = (j + b / 8) * lado - raio; if (!terreno.barrado(x, z) && !(terreno.em(x, z) & (RUA | CALCADA))) l.push(ver(x, z)); }
    if (l.length && verdura(mediana(l)) > 0.35) verde[j][i] = '1'; // há planta no quintal, mesmo que quase tudo seja casa
    return l.length < 8 ? '0' : chaoDe(mediana(l)); // metade do quadrado é casa ou rua: não dá para saber
  }).join(''));
  return { desvio, foto: { lado, chao, verde: verde.map(l => l.join('')), achados, predios: mapa.predios.map(telhado).join(''), casas: (mapa.casas ?? []).map(telhado).join('') } };
}
