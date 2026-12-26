// Grade de ocupação do chão (células de 0,5 m): serve para colisão e para achar lote vazio.
import { deCarro } from './rotas.js';

export const RUA = 1, AGUA = 2, VERDE = 4, SOLIDO = 8, CALCADA = 16, PATIO = 32;
const CEL = 0.5;
export const PASSEIO = 2.2;

export class Terreno {
  constructor(raio) {
    this.raio = raio;
    this.n = Math.ceil(raio * 2 / CEL);
    this.cel = new Uint8Array(this.n * this.n);
  }
  chaoEm(x, z) { const { lado, linhas } = this.chao; return linhas[Math.floor((z + this.raio) / lado)]?.[Math.floor((x + this.raio) / lado)] ?? '0'; }
  // Há planta neste quintal? Sem foto não se sabe, e o jogo pode inventar.
  temVerde(x, z) { const { lado } = this.chao; return !this.verde || this.verde[Math.floor((z + this.raio) / lado)]?.[Math.floor((x + this.raio) / lado)] === '1'; }
  em(x, z) {
    const i = Math.floor((x + this.raio) / CEL), j = Math.floor((z + this.raio) / CEL);
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? SOLIDO : this.cel[j * this.n + i];
  }
  // Ponte é rua por cima da água: dá para passar.
  barrado(x, z) {
    const v = this.em(x, z);
    return (v & SOLIDO) !== 0 || (v & (AGUA | RUA)) === AGUA;
  }
  poligono(p, bit) {
    const { n, raio } = this;
    let z0 = Infinity, z1 = -Infinity;
    for (let i = 1; i < p.length; i += 2) { z0 = Math.min(z0, p[i]); z1 = Math.max(z1, p[i]); }
    const j1 = Math.min(n - 1, Math.floor((z1 + raio) / CEL));
    for (let j = Math.max(0, Math.floor((z0 + raio) / CEL)); j <= j1; j++) {
      const z = (j + 0.5) * CEL - raio, cruza = [];
      for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) {
        if ((p[i + 1] > z) !== (p[k + 1] > z)) cruza.push(p[i] + (z - p[i + 1]) / (p[k + 1] - p[i + 1]) * (p[k] - p[i]));
      }
      cruza.sort((a, b) => a - b);
      for (let c = 0; c + 1 < cruza.length; c += 2) {
        const i1 = Math.min(n - 1, Math.floor((cruza[c + 1] + raio) / CEL - 0.5));
        for (let i = Math.max(0, Math.ceil((cruza[c] + raio) / CEL - 0.5)); i <= i1; i++) this.cel[j * n + i] |= bit;
      }
    }
  }
  linha(p, meia, bit) {
    const { n, raio } = this, lim = v => Math.max(0, Math.min(n - 1, Math.floor((v + raio) / CEL)));
    for (let k = 2; k < p.length; k += 2) {
      const [ax, az, bx, bz] = p.slice(k - 2, k + 2), dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const i1 = lim(Math.max(ax, bx) + meia), j1 = lim(Math.max(az, bz) + meia);
      for (let j = lim(Math.min(az, bz) - meia); j <= j1; j++) for (let i = lim(Math.min(ax, bx) - meia); i <= i1; i++) {
        const x = (i + 0.5) * CEL - raio, z = (j + 0.5) * CEL - raio;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        if ((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 <= meia * meia) this.cel[j * n + i] |= bit;
      }
    }
  }
}

// Cabe um círculo aqui, sem tocar em prédio nem em água?
export function livre(terreno, x, z, raio) {
  for (let i = 0; i < 8; i++) if (terreno.barrado(x + Math.cos(i * 0.785) * raio, z + Math.sin(i * 0.785) * raio)) return false;
  return true;
}

export function criarTerreno(mapa, raio) {
  const t = new Terreno(raio);
  t.chao = chaoAberto(mapa, raio);
  t.verde = mapa.foto?.verde;
  // Praia é a areia de cidade que tem mar; campo de areia longe da água não conta
  const praias = mapa.mar ? mapa.verde.filter(v => v.t === 'areia').map(v => v.p) : [];
  t.naPraia = (x, z) => praias.some(p => dentro(p, x, z));
  for (const p of mapa.patios ?? []) if (p.t === 'vagas') t.poligono(p.p, PATIO);
  for (const v of mapa.verde) t.poligono(v.p, VERDE);
  for (const a of [...mapa.agua, ...mapa.canais ?? [], ...mapa.mar ?? []]) t.poligono(a, AGUA);
  for (const r of mapa.ruas) {
    if (deCarro(r) && !r.e) t.linha(r.p, r.l / 2 + PASSEIO, CALCADA);
    t.linha(r.p, r.l / 2, RUA);
  }
  for (const p of prediosDe(mapa)) if (!(p.b > 2) && p.t !== 'roof') t.poligono(p.p, SOLIDO);
  for (const m of mapa.muros ?? []) t.linha(m.p, 0.4, SOLIDO);
  return t;
}

// Canteiro central: a faixa entre duas pistas de mão única em sentidos opostos. Cada pista faz a metade do seu lado, em pedaços de 4 m.
export function canteiros(mapa, terreno, max = 12) {
  const vias = mapa.ruas.filter(r => r.m && !r.r && ['primary', 'secondary', 'tertiary', 'trunk'].includes(r.c)), l = [];
  const trechos = vias.flatMap(r => Array.from({ length: r.p.length / 2 - 1 }, (_, i) => { const [ax, az, bx, bz] = r.p.slice(i * 2, i * 2 + 4), d = Math.hypot(bx - ax, bz - az) || 1; return { ax, az, d, ux: (bx - ax) / d, uz: (bz - az) / d, meia: r.l / 2 }; }));
  for (const t of trechos) {
    const opostos = trechos.filter(o => t.ux * o.ux + t.uz * o.uz < -0.9 && Math.hypot(o.ax + o.ux * o.d / 2 - t.ax - t.ux * t.d / 2, o.az + o.uz * o.d / 2 - t.az - t.uz * t.d / 2) < (t.d + o.d) / 2 + max + 16);
    if (!opostos.length) continue;
    // Vão à esquerda de quem dirige, da borda desta pista até a borda da outra
    const vao = s => {
      const x = t.ax + t.ux * s, z = t.az + t.uz * s;
      return Math.min(...opostos.map(o => { // onde a reta que sai para a esquerda, [uz, -ux], encontra o eixo da outra pista
        const n = t.uz * o.uz + t.ux * o.ux, ex = o.ax - x, ez = o.az - z, k = (ex * o.uz - ez * o.ux) / n, q = (ex * -t.ux - ez * t.uz) / n;
        return q >= -0.5 && q <= o.d + 0.5 && k > 0 ? k - t.meia - o.meia : Infinity;
      }));
    };
    const partes = Math.ceil(t.d / 4);
    for (let i = 0; i < partes; i++) {
      const [a, b] = [i, i + 1].map(k => t.d * k / partes), [ga, gb] = [vao(a), vao(b)];
      if (![ga, gb].every(g => g > 0.8 && g < max)) continue;
      const em = (s, f) => [t.ax + t.ux * s + t.uz * f, t.az + t.uz * s - t.ux * f], c = [em(a, t.meia), em(b, t.meia), em(b, t.meia + gb / 2 + 0.05), em(a, t.meia + ga / 2 + 0.05)], meio = em((a + b) / 2, t.meia + (ga + gb) / 4);
      if ([...c, meio].some(p => terreno.em(...p) & AGUA) || terreno.em(...meio) & (RUA | SOLIDO)) continue;
      l.push(c);
    }
  }
  return l;
}

// Na beira do açude, o piso é contínuo entre a ciclovia, o calçadão e a água; o mapa só traz a linha do meio de cada um.
// Devolve os quadriláteros desse vão. Longe da água, o que há entre a ciclovia e o caminho não se sabe, e fica como está.
export function pisoDaBeira(mapa, max = 10, beira = 60) {
  const trechos = p => { const l = []; for (let i = 0; i + 3 < p.length; i += 2) l.push(p.slice(i, i + 4)); return l; };
  const perto = (x, z, [ax, az, bx, bz]) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); return [ax + t * (bx - ax), az + t * (bz - az)]; };
  const margem = mapa.agua.flatMap(a => trechos([...a, a[0], a[1]]));
  const aPe = mapa.ruas.filter(r => ['footway', 'path', 'pedestrian'].includes(r.c)).flatMap(r => trechos(r.p));
  const faixas = [];
  for (const r of mapa.ruas) if (r.c === 'cycleway') {
    let antes = {};
    for (const [ax, az, bx, bz] of trechos(r.p)) {
      const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.ceil(l / 3);
      const vizinho = s => { const [qx, qz] = perto((ax + bx) / 2, (az + bz) / 2, s); return Math.hypot(qx - (ax + bx) / 2, qz - (az + bz) / 2) < beira + l / 2; };
      const margens = margem.filter(vizinho), paralelos = margens.length ? aPe.filter(s => vizinho(s) && Math.abs((s[2] - s[0]) * ux + (s[3] - s[1]) * uz) > 0.9 * Math.hypot(s[2] - s[0], s[3] - s[1])) : [];
      for (let k = 0; k <= n && l; k++) {
        const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, agora = {};
        const daAgua = margens.map(s => perto(x, z, s)).filter(([qx, qz]) => Math.hypot(qx - x, qz - z) < beira);
        const aoLado = daAgua.length ? paralelos.map(s => perto(x, z, s)) : [];
        for (const [qx, qz] of [...daAgua, ...aoLado]) {
          const dx = qx - x, dz = qz - z, d = Math.hypot(dx, dz), lado = Math.sign(ux * dz - uz * dx);
          if (d <= max && Math.abs(dx * ux + dz * uz) < 2 && !(agora[lado]?.d > d)) agora[lado] = { d, q: [qx, qz] };
        }
        for (const lado of [-1, 1]) if (agora[lado] && antes[lado]) faixas.push([antes.c, [x, z], agora[lado].q, antes[lado].q]);
        antes = { ...agora, c: [x, z] };
      }
    }
  }
  return faixas;
}

// O que há no chão aberto, em quadrados de `lado` metros: '0' quintal, '1' mato, '2' mata, '3' cimento, '4' terra.
// A foto do INPE é mais fina e mais nova que a cobertura da ESA; só não distingue mata de mato.
// O satélite manda onde vê mato; onde ele vê construção, vale o uso que o OpenStreetMap dá ao lugar.
export function chaoAberto({ chao, foto, patios = [] }, raio) {
  const lado = chao?.lado ?? foto?.lado ?? 10, n = Math.round(raio * 2 / lado), l = chao ? chao.linhas.map(q => [...q]) : Array.from({ length: n }, () => Array(n).fill('0'));
  foto?.chao.forEach((q, j) => [...q].forEach((c, i) => { if (c !== '0' && !(c === '1' && l[j][i] === '2')) l[j][i] = c; }));
  for (const { t, p } of patios) {
    if (t === 'vagas') continue;
    const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2), de = v => Math.max(0, Math.floor((Math.min(...v) + raio) / lado)), ate = v => Math.min(n - 1, Math.floor((Math.max(...v) + raio) / lado));
    for (let j = de(zs); j <= ate(zs); j++) for (let i = de(xs); i <= ate(xs); i++) if (dentro(p, (i + 0.5) * lado - raio, (j + 0.5) * lado - raio)) { if (t === 'terra') l[j][i] = '4'; else if (l[j][i] === '0') l[j][i] = '3'; }
  }
  return { lado, linhas: l };
}
export function dentro(p, x, z) {
  let sim = false;
  for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if ((p[i + 1] > z) !== (p[k + 1] > z) && x < p[i] + (z - p[i + 1]) / (p[k + 1] - p[i + 1]) * (p[k] - p[i])) sim = !sim;
  return sim;
}

// Inventa casas e lojas nos lotes vazios de frente para a rua, onde o OpenStreetMap não tem prédio.
export function preencherLotes(mapa, terreno, sorte) {
  const casas = [];
  for (const rua of mapa.ruas) {
    if (!deCarro(rua) || rua.c === 'service' || rua.c === 'motorway') continue;
    const comercio = ['primary', 'secondary', 'tertiary', 'trunk'].includes(rua.c);
    for (let k = 2; k < rua.p.length; k += 2) {
      const [ax, az, bx, bz] = rua.p.slice(k - 2, k + 2), comp = Math.hypot(bx - ax, bz - az);
      const ux = (bx - ax) / comp, uz = (bz - az) / comp;
      for (const lado of [1, -1]) {
        const nx = -uz * lado, nz = ux * lado;
        for (let s = 0; s + 6 < comp;) {
          const frente = 6 + sorte() * 5;
          let fundo = 9 + sorte() * 6;
          if (s + frente > comp) break;
          const recuo = rua.l / 2 + PASSEIO + 0.3 + (comercio ? 0 : sorte() * 1.2);
          const canto = (a, d) => [ax + ux * a + nx * (recuo + d), az + uz * a + nz * (recuo + d)];
          if (!vago(terreno, canto, s, frente, fundo) && !vago(terreno, canto, s, frente, fundo = 6)) { s += 2; continue; }
          const p = [canto(s, 0), canto(s + frente - 0.1, 0), canto(s + frente - 0.1, fundo), canto(s, fundo)].flat();
          terreno.poligono(p, SOLIDO);
          const andares = sorte() < (comercio ? 0.55 : 0.3) ? 2 : sorte() < 0.06 ? 3 : 1;
          casas.push({ p, h: andares * 3.2 + 0.2, loja: comercio && sorte() < 0.75, porta: canto(s + frente / 2, 0), fora: [-nx, -nz], rua });
          s += frente;
        }
      }
    }
  }
  return casas;
}

// Cor do telhado visto na foto: cerâmica, cinza, claro ou escuro. Sem ela, o jogo inventa.
export const TELHADOS = { 1: '#a5512f', 2: '#a3a39d', 3: '#dedcd4', 4: '#74716b' };

// Os prédios dos mapas e os que só a foto mostra, com a cor do telhado visto nela quando o mapa não a informa.
// A sombra na foto mostra torres que o mapa traz baixas ou sem altura; a altura do mapa só cai se a da foto for bem maior.
export const prediosDe = ({ predios, casas, foto }) => [...predios.map((p, i) => { const h = foto?.alturas?.predios[i]; return { ...p, h: h > (p.h ?? 0) * 1.5 ? h : p.h, topo: p.topo ?? TELHADOS[foto?.predios[i]] }; }),
  ...Object.entries(foto?.alturas?.casas ?? {}).map(([i, h]) => ({ p: casas[i].p, h, topo: TELHADOS[foto.casas[i]] })), ...(foto?.achados ?? []).map(({ c, ...p }) => ({ ...p, topo: TELHADOS[c] }))];

// Casas reais gravadas no mapa: os dois primeiros cantos são a frente.
export function casasDoMapa(mapa, terreno) {
  return mapa.casas.flatMap(({ p, h, r, j }, i) => {
    if (mapa.foto?.alturas?.casas[i]) return []; // é torre: vai com os prédios
    const porta = [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2], x = porta[0] - (p[4] + p[6]) / 2, z = porta[1] - (p[5] + p[7]) / 2, l = Math.hypot(x, z) || 1;
    terreno.poligono(p, SOLIDO);
    return { p, h, loja: !!j, porta, fora: [x / l, z / l], rua: mapa.ruas[r], topo: TELHADOS[mapa.foto?.casas[i]] };
  });
}

// Construção sem id não tem como entrar em `substitui` pelo número: o marco aponta um lugar [lat, lon] dentro dela.
export const semMarco = (casas, marcos, projetar) => casas.filter(c => !marcos.some(m => m.substitui?.some(s => Array.isArray(s) && dentro(c.p, ...projetar(s)))));

function vago(terreno, canto, s, frente, fundo) {
  const na = Math.ceil(frente / 0.4), nd = Math.ceil(fundo / 0.4); // passo menor que a célula, incluindo as bordas
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nd; j++) if (terreno.em(...canto(s + frente * i / na, fundo * j / nd))) return false;
  return true;
}

// Vagas pintadas nas beiradas dos estacionamentos e dos dois lados dos corredores: { x, z, h, l, c }, com a frente para a saída.
export function criarVagas(mapa, terreno) {
  const L = 2.6, C = 4.8, linhas = [], saida = [];
  // Cada linha de vagas: por onde ela corre, para onde os carros saem e a que distância fica o fundo
  const linha = (a, b, lado, fundo) => { const comp = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / comp, (b[1] - a[1]) / comp]; linhas.push({ a, u, n: [-u[1] * lado, u[0] * lado], comp, fundo }); };
  for (const r of mapa.ruas) if (r.e) for (let i = 2; i < r.p.length; i += 2) for (const lado of [1, -1]) linha(r.p.slice(i - 2, i), r.p.slice(i, i + 2), lado, -r.l / 2 - C - 0.1);
  for (const { t, p } of mapa.patios ?? []) if (t === 'vagas') {
    const v = p.flatMap((x, i) => i % 2 ? [] : [[x, p[i + 1]]]), giro = Math.sign(v.reduce((s, a, i) => { const b = v[(i + 1) % v.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0));
    v.forEach((a, i) => linha(a, v[(i + 1) % v.length], giro, 0.3));
  }
  linhas.forEach(({ a, u, n, comp, fundo }, i) => {
    const quantas = Math.floor((comp - 0.6) / L);
    for (let k = 0; k < quantas; k++) {
      const s = (comp - quantas * L) / 2 + (k + 0.5) * L, em = (d, f) => [a[0] + u[0] * (s + d) + n[0] * (fundo + f), a[1] + u[1] * (s + d) + n[1] * (fundo + f)], [x, z] = em(0, C / 2);
      // A vaga fica toda no estacionamento, e na frente dela sobra chão para o carro sair
      if (![-L / 2 + 0.2, 0, L / 2 - 0.2].every(d => [0.3, C / 2, C - 0.4].every(f => terreno.em(...em(d, f)) === PATIO) && (terreno.em(...em(d, C + 2.5)) & ~RUA) === PATIO)) continue;
      if (saida.some(o => o.i !== i && Math.hypot(o.x - x, o.z - z) < C)) continue;
      saida.push({ i, x, z, h: Math.atan2(n[0], n[1]), l: L, c: C });
    }
  });
  return saida;
}
