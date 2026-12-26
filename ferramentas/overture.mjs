// Construções reais da Overture Maps (ODbL): contornos do OpenStreetMap, do Google Open Buildings e da Microsoft.
// Só o gerador usa isto. O jogo lê o resultado pronto em mapa.json.
import { criarTerreno, RUA, CALCADA, AGUA, SOLIDO } from '../src/terreno.js';
import { deCarro } from '../src/rotas.js';
import { sorteio } from '../src/entrega.js';

// shortcut: versão fixa; a Overture apaga as antigas, então trocar a data quando parar de abrir
const CONSTRUCOES = 'https://overturemaps-extras-us-west-2.s3.amazonaws.com/tiles/2026-12-16.0/buildings.pmtiles';

const bloco = ([lat, lon], z) => { const n = 2 ** z, r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n]; };
const lugar = (x, y, z) => { const n = 2 ** z; return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI, x / n * 360 - 180]; };
const cantos = ([lat, lon], raio) => { const a = raio / 110574, o = raio / (111320 * Math.cos(lat * Math.PI / 180)); return [[lat + a, lon - o], [lat - a, lon + o]]; };

// ---- Leitura do arquivo de construções (PMTiles com blocos vetoriais MVT) ----
class Bytes {
  constructor(b) { this.b = b; this.i = 0; }
  num() { let v = 0, m = 1, c; do { c = this.b[this.i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; }
  fatia() { const n = this.num(); return new Bytes(this.b.subarray(this.i, this.i += n)); }
  get fim() { return this.i >= this.b.length; }
  *campos() { while (!this.fim) { const k = this.num(), t = k & 7; if (t === 2) yield [k >> 3, this.fatia()]; else if (t === 0) yield [k >> 3, this.num()]; else { const n = t === 1 ? 8 : 4, d = new DataView(this.b.buffer, this.b.byteOffset + this.i, n); this.i += n; yield [k >> 3, n === 8 ? d.getFloat64(0, true) : d.getFloat32(0, true)]; } } }
  todos() { const l = []; while (!this.fim) l.push(this.num()); return l; }
}
const texto = b => new TextDecoder().decode(b.b);
const parte = async (de, n) => { const r = await fetch(CONSTRUCOES, { headers: { Range: `bytes=${de}-${de + n - 1}` } }); if (r.status !== 206) throw new Error(`construções: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
const abrir = async (b, c) => c === 2 ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b;

function numeroDoBloco(z, x, y) { // posição na curva de Hilbert
  let d = (4 ** z - 1) / 3;
  for (let s = 2 ** (z - 1); s >= 1; s /= 2) {
    const rx = x & s ? 1 : 0, ry = y & s ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (!ry) { if (rx) { x = s - 1 - (x & (s - 1)); y = s - 1 - (y & (s - 1)); } [x, y] = [y, x]; }
  }
  return d;
}
function indice(b) {
  const r = new Bytes(b), n = r.num(), l = Array.from({ length: n }, () => ({}));
  let id = 0;
  for (const e of l) e.id = id += r.num();
  for (const e of l) e.vezes = r.num();
  for (const e of l) e.n = r.num();
  l.forEach((e, i) => { const v = r.num(); e.de = v ? v - 1 : l[i - 1].de + l[i - 1].n; });
  return l;
}

async function construcoes(centro, raio, projetar) {
  const c = await parte(0, 127), d = new DataView(c.buffer), u = i => Number(d.getBigUint64(i, true)), z = c[101];
  const raiz = indice(await abrir(await parte(u(8), u(16)), c[97]));
  const [a, b] = cantos(centro, raio).map(p => bloco(p, z).map(Math.floor)), pedidos = [];
  for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) pedidos.push([x, y]);
  const saida = [];
  await Promise.all(pedidos.map(async ([bx, by]) => {
    const id = numeroDoBloco(z, bx, by);
    let l = raiz, e;
    for (;;) { e = l.findLast(q => q.id <= id); if (!e || e.vezes) break; l = indice(await abrir(await parte(u(40) + e.de, e.n), c[97])); }
    if (!e || id >= e.id + e.vezes) return;
    for (const [k, camada] of new Bytes(await abrir(await parte(u(56) + e.de, e.n), c[98])).campos()) if (k === 3) {
      let nome, lado = 4096; const chaves = [], valores = [], pecas = [];
      for (const [f, v] of camada.campos()) {
        if (f === 1) nome = texto(v); else if (f === 5) lado = v; else if (f === 2) pecas.push(v); else if (f === 3) chaves.push(texto(v));
        else if (f === 4) for (const [t, w] of v.campos()) valores.push(t === 1 ? texto(w) : w);
      }
      if (nome !== 'building') continue;
      for (const p of pecas) {
        const dados = {}; let geo = [];
        for (const [f, v] of p.campos()) { if (f === 2) { const t = v.todos(); for (let i = 0; i < t.length; i += 2) dados[chaves[t[i]]] = valores[t[i + 1]]; } else if (f === 4) geo = v.todos(); }
        let x = 0, y = 0, anel = [];
        const zig = v => v % 2 ? -(v + 1) / 2 : v / 2;
        for (let i = 0; i < geo.length;) {
          const op = geo[i] & 7, n = geo[i++] >> 3;
          if (op === 7) {
            let s = 0; anel.forEach((q, j) => { const w = anel[(j + 1) % anel.length]; s += q[0] * w[1] - w[0] * q[1]; });
            const mx = anel.reduce((t, q) => t + q[0], 0) / anel.length, my = anel.reduce((t, q) => t + q[1], 0) / anel.length;
            // Anel de fora, e só no bloco dono do centro: os blocos repetem o que passa da beirada
            if (s > 0 && mx >= 0 && my >= 0 && mx < lado && my < lado) saida.push({ osm: dados['@geometry_source'] === 'OpenStreetMap', v: anel.map(q => projetar(lugar(bx + q[0] / lado, by + q[1] / lado, z))), h: dados.height, andares: dados.num_floors });
            anel = []; continue;
          }
          for (let j = 0; j < n; j++) { x += zig(geo[i++]); y += zig(geo[i++]); anel.push([x, y]); }
        }
      }
    }
  }));
  return saida;
}

const area = v => Math.abs(v.reduce((s, q, i) => { const w = v[(i + 1) % v.length]; return s + q[0] * w[1] - w[0] * q[1]; }, 0)) / 2;

// Menor retângulo em volta do contorno
function caixa(v) {
  let melhor;
  v.forEach((a, i) => {
    const b = v[(i + 1) % v.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1) return;
    const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, s = v.map(q => q[0] * ux + q[1] * uz), t = v.map(q => -q[0] * uz + q[1] * ux);
    const s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t), A = (s1 - s0) * (t1 - t0);
    if (!melhor || A < melhor.A) melhor = { A, c: [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([p, q]) => [p * ux - q * uz, p * uz + q * ux]) };
  });
  return melhor;
}

// Põe em `mapa` as construções que o OpenStreetMap não tem: casa retangular com a frente para a rua, o resto com o contorno certo.
export async function acrescentar(mapa, centro, raio, projetar) {
  const recebidas = (await construcoes(centro, raio, projetar)).filter(p => !p.osm), terreno = criarTerreno(mapa, raio), sorte = sorteio(7);
  mapa.casas = [];
  // Trechos de rua por quadrado de 60 m, para não olhar a cidade toda a cada pergunta
  const LADO = 60, grade = new Map(), casa = (x, z) => `${Math.floor(x / LADO)},${Math.floor(z / LADO)}`;
  mapa.ruas.forEach((rua, r) => {
    if (!deCarro(rua)) return;
    for (let i = 2; i < rua.p.length; i += 2) {
      const [ax, az, bx, bz] = rua.p.slice(i - 2, i + 2), s = { r, ax, az, dx: bx - ax, dz: bz - az }, n = Math.ceil(Math.hypot(s.dx, s.dz) / 20) || 1, vistos = new Set();
      for (let k = 0; k <= n; k++) { const c = casa(ax + s.dx * k / n, az + s.dz * k / n); if (vistos.has(c)) continue; vistos.add(c); if (!grade.has(c)) grade.set(c, []); grade.get(c).push(s); }
    }
  });
  const daRua = (x, z) => { // rua mais perto e a direção que se afasta dela
    let m = { d: Infinity };
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grade.get(casa(x + i * LADO, z + j * LADO)) ?? []) {
      const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / (s.dx * s.dx + s.dz * s.dz || 1))), px = x - s.ax - s.dx * t, pz = z - s.az - s.dz * t, d = Math.hypot(px, pz);
      if (d < m.d) m = { d, r: s.r, n: [px / (d || 1), pz / (d || 1)] };
    }
    return m;
  };
  const beirada = v => v.flatMap((a, i) => { const b = v[(i + 1) % v.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  const arred = v => v.flat().map(q => Math.round(q * 10) / 10);
  for (const p of recebidas.sort((a, b) => area(b.v) - area(a.v))) {
    let v = p.v; const A = area(v), cx = v.reduce((s, q) => s + q[0], 0) / v.length, cz = v.reduce((s, q) => s + q[1], 0) / v.length;
    if (A < 18 || v.some(q => Math.max(Math.abs(q[0]), Math.abs(q[1])) > raio - 3)) continue;
    const pontos = [[cx, cz], ...beirada(v).map(q => [(q[0] + cx) / 2, (q[1] + cz) / 2])];
    if (pontos.filter(q => terreno.em(...q) & (SOLIDO | AGUA)).length > pontos.length * 0.3) continue;
    const r = caixa(v), reta = v.length === 4 || A / r.A > 0.82 && A < 420;
    if (reta) v = r.c;
    // Os contornos e as ruas não batem no metro: empurra para trás do passeio o que caiu em cima da rua
    for (let k = 0; k < 12; k++) {
      const q = beirada(v).filter(q => terreno.em(...q) & (RUA | CALCADA)); if (!q.length) break;
      let nx = 0, nz = 0; for (const w of q) { const m = daRua(...w); nx += (cx - w[0]) * 0.02 + (m.n?.[0] ?? 0); nz += (cz - w[1]) * 0.02 + (m.n?.[1] ?? 0); }
      const l = Math.hypot(nx, nz) || 1; v = v.map(w => [w[0] + nx / l * 0.5, w[1] + nz / l * 0.5]);
    }
    if (beirada(v).some(q => terreno.em(...q) & RUA) || v.flat().some(q => Math.abs(q) > raio)) continue; // o empurrão pode passar da borda
    const h = Math.round((p.h > 2 ? p.h : p.andares ? p.andares * 3.2 + 0.2 : A > 420 ? 6 : (sorte() < 0.22 ? 2 : 1) * 3.2 + 0.2) * 10) / 10;
    const lados = v.map((a, i) => { const b = v[(i + 1) % v.length]; return { i, ...daRua((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) }; }), f = lados.reduce((a, b) => b.d < a.d ? b : a);
    terreno.poligono(v.flat(), SOLIDO);
    if (!reta || h > 11 || f.r === undefined) { mapa.predios.push({ t: 'yes', p: arred(v), h }); continue; }
    const loja = ['primary', 'secondary', 'tertiary', 'trunk'].includes(mapa.ruas[f.r].c) && f.d < mapa.ruas[f.r].l / 2 + 6 && sorte() < 0.75;
    mapa.casas.push({ p: arred([0, 1, 2, 3].map(k => v[(f.i + k) % 4])), h, r: f.r, j: loja ? 1 : undefined }); // os dois primeiros cantos são a frente
  }
}
