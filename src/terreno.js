// Grade de ocupação do chão (células de 0,5 m): serve para colisão e para achar lote vazio.
import { deCarro } from './rotas.js';

export const RUA = 1, AGUA = 2, VERDE = 4, SOLIDO = 8, CALCADA = 16;
const CEL = 0.5;
export const PASSEIO = 2.2;

export class Terreno {
  constructor(raio) {
    this.raio = raio;
    this.n = Math.ceil(raio * 2 / CEL);
    this.cel = new Uint8Array(this.n * this.n);
  }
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

export function criarTerreno(mapa, raio) {
  const t = new Terreno(raio);
  for (const v of mapa.verde) t.poligono(v.p, VERDE);
  for (const a of mapa.agua) t.poligono(a, AGUA);
  for (const r of mapa.ruas) {
    if (deCarro(r)) t.linha(r.p, r.l / 2 + PASSEIO, CALCADA);
    t.linha(r.p, r.l / 2, RUA);
  }
  for (const p of mapa.predios) if (!(p.b > 2) && p.t !== 'roof') t.poligono(p.p, SOLIDO);
  return t;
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
          if (!livre(terreno, canto, s, frente, fundo) && !livre(terreno, canto, s, frente, fundo = 6)) { s += 2; continue; }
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

// Casas reais gravadas no mapa: os dois primeiros cantos são a frente.
export function casasDoMapa(mapa, terreno) {
  return mapa.casas.map(({ p, h, r, j }) => {
    const porta = [(p[0] + p[2]) / 2, (p[1] + p[3]) / 2], x = porta[0] - (p[4] + p[6]) / 2, z = porta[1] - (p[5] + p[7]) / 2, l = Math.hypot(x, z) || 1;
    terreno.poligono(p, SOLIDO);
    return { p, h, loja: !!j, porta, fora: [x / l, z / l], rua: mapa.ruas[r] };
  });
}

function livre(terreno, canto, s, frente, fundo) {
  const na = Math.ceil(frente / 0.4), nd = Math.ceil(fundo / 0.4); // passo menor que a célula, incluindo as bordas
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nd; j++) if (terreno.em(...canto(s + frente * i / na, fundo * j / nd))) return false;
  return true;
}
