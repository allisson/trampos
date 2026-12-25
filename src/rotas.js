// Malha de ruas: por onde se anda e qual o caminho até um destino.
const PASSO = 20;
const SO_A_PE = new Set(['footway', 'path', 'cycleway', 'pedestrian']);
export const deCarro = rua => !SO_A_PE.has(rua.c);

export function criarMalha(ruas) {
  const nos = [], porChave = new Map();
  const no = (x, z) => {
    const k = `${x.toFixed(1)},${z.toFixed(1)}`;
    if (!porChave.has(k)) { porChave.set(k, nos.length); nos.push({ x, z, viz: [] }); }
    return porChave.get(k);
  };
  for (const rua of ruas) {
    if (!deCarro(rua)) continue;
    for (let i = 2; i < rua.p.length; i += 2) {
      const [x0, z0, x1, z1] = rua.p.slice(i - 2, i + 2);
      const partes = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / PASSO));
      let a = no(x0, z0);
      for (let k = 1; k <= partes; k++) {
        const b = no(x0 + (x1 - x0) * k / partes, z0 + (z1 - z0) * k / partes);
        if (a === b) continue;
        const d = Math.hypot(nos[a].x - nos[b].x, nos[a].z - nos[b].z);
        nos[a].viz.push({ no: b, d, rua, livre: true });
        nos[b].viz.push({ no: a, d, rua, livre: !rua.m });
        a = b;
      }
    }
  }
  return maiorParte(nos);
}

// Descarta pedaços de rua que não se ligam ao resto do mapa.
function maiorParte(nos) {
  const grupo = new Int32Array(nos.length).fill(-1);
  let melhor = -1, tamanho = 0;
  nos.forEach((_, i) => {
    if (grupo[i] >= 0) return;
    const fila = [i];
    grupo[i] = i;
    for (const a of fila) for (const v of nos[a].viz) if (grupo[v.no] < 0) { grupo[v.no] = i; fila.push(v.no); }
    if (fila.length > tamanho) { tamanho = fila.length; melhor = i; }
  });
  const novo = new Map();
  const fica = nos.filter((_, i) => grupo[i] === melhor && novo.set(i, novo.size));
  for (const n of fica) for (const v of n.viz) v.no = novo.get(v.no);
  return fica;
}

export function noMaisPerto(nos, x, z) {
  let melhor = 0, d2 = Infinity;
  for (let i = 0; i < nos.length; i++) {
    const d = (nos[i].x - x) ** 2 + (nos[i].z - z) ** 2;
    if (d < d2) { d2 = d; melhor = i; }
  }
  return melhor;
}

// Dá para ir por esta ligação? Com `volta`, a pergunta é sobre o sentido contrário dela.
const passa = (v, volta) => volta ? !(v.rua.m && v.livre) : v.livre;
const CONTRAMAO = 1e6; // só entra na conta quando não há outro jeito, como na saída de uma rua que acaba na borda do mapa

// Do destino para trás: de qualquer nó, `prox` diz o passo seguinte, sempre na mão das ruas.
export const caminhosAte = (nos, destino) => percorrer(nos, destino, true);
// A pé a mão das ruas não vale.
export const caminhosAPe = (nos, destino) => ({ ...percorrer(nos, destino, true, true), aPe: true });
export const caminhosDe = (nos, origem, limite) => percorrer(nos, origem, false, false, limite);

// Dijkstra. `dist` são os metros do caminho; `custo` é o que decide, com a contramão pesando mais que qualquer volta.
// Além de `limite` metros ele para de procurar.
function percorrer(nos, inicio, volta, aPe, limite = Infinity) {
  const custo = new Float64Array(nos.length).fill(Infinity), dist = new Float64Array(nos.length).fill(Infinity), prox = new Int32Array(nos.length).fill(-1);
  const heap = [[0, inicio]];
  custo[inicio] = dist[inicio] = 0;
  while (heap.length) {
    const [d, a] = heap[0], fim = heap.pop();
    if (heap.length) {
      let i = 0;
      for (let f; (f = 2 * i + 1) < heap.length; i = f) {
        if (f + 1 < heap.length && heap[f + 1][0] < heap[f][0]) f++;
        if (heap[f][0] >= fim[0]) break;
        heap[i] = heap[f];
      }
      heap[i] = fim;
    }
    if (d > limite) break;
    if (d > custo[a]) continue;
    for (const v of nos[a].viz) {
      const nd = d + v.d + (aPe || passa(v, volta) ? 0 : CONTRAMAO);
      if (nd >= custo[v.no]) continue;
      custo[v.no] = nd;
      dist[v.no] = dist[a] + v.d;
      prox[v.no] = a;
      let i = heap.length;
      for (let p; i > 0 && heap[p = (i - 1) >> 1][0] > nd; i = p) heap[i] = heap[p];
      heap[i] = [nd, v.no];
    }
  }
  return { dist, custo, prox };
}

// Nós de onde se vai a qualquer outro do grupo e se volta, sem contramão. Fora dele ficam as ruas que acabam na borda do mapa.
export function idaEVolta(nos) {
  const alcance = (i, volta) => { const l = new Set([i]); for (const a of l) for (const v of nos[a].viz) if (passa(v, volta)) l.add(v.no); return l; };
  const visto = new Set();
  let melhor = new Set();
  for (let i = 0; i < nos.length && melhor.size * 2 < nos.length; i++) {
    if (visto.has(i)) continue;
    const volta = alcance(i, true), grupo = new Set([...alcance(i, false)].filter(k => volta.has(k)));
    for (const k of grupo) visto.add(k);
    if (grupo.size > melhor.size) melhor = grupo;
  }
  return melhor;
}

// De latitude e longitude para metros a partir do centro da cidade.
export const projecao = ([lat, lon]) => ([a, o]) => [(o - lon) * 111320 * Math.cos(lat * Math.PI / 180), -(a - lat) * 110574];

// Onde o jogo começa: o nó mais perto do ponto pedido, já virado para a mão da rua.
export function partida(nos, circula, px, pz) {
  const longe = i => Math.hypot(nos[i].x - px, nos[i].z - pz), { x, z, viz } = nos[[...circula].reduce((a, b) => longe(b) < longe(a) ? b : a)];
  const b = nos[(viz.find(v => v.livre) ?? viz[0]).no];
  return { x, z, h: Math.atan2(b.x - x, b.z - z) };
}

// Ligações da rua em que o ponto está, só nos sentidos permitidos: a que distância, e em que lugar delas.
export function ruaEm(nos, x, z, aPe) {
  for (const raio of [30, 120, Infinity]) {
    const l = [];
    let menor = Infinity;
    for (const n of nos) {
      if (Math.abs(n.x - x) > raio || Math.abs(n.z - z) > raio) continue;
      for (const v of n.viz) {
        if (!v.livre && !aPe) continue;
        const b = nos[v.no], ux = (b.x - n.x) / v.d, uz = (b.z - n.z) / v.d, t = Math.max(0, Math.min(v.d, (x - n.x) * ux + (z - n.z) * uz)), px = n.x + ux * t, pz = n.z + uz * t, d = Math.hypot(px - x, pz - z);
        if (d < menor) menor = d;
        l.push({ v, d, t, px, pz, ux, uz });
      }
    }
    if (l.length) return l.filter(q => q.d < menor + 4).sort((a, b) => a.d - b.d); // a pista do outro lado do canteiro não conta
  }
  return [];
}

export function trajeto(nos, campo, x, z) {
  let inicio, melhor = Infinity;
  for (const q of ruaEm(nos, x, z, campo.aPe)) {
    const c = q.d * 1.2 + q.v.d - q.t + campo.custo[q.v.no];
    if (c < melhor) { melhor = c; inicio = q; }
  }
  if (!inicio) return [];
  const pts = [[inicio.px, inicio.pz]];
  for (let i = inicio.v.no; i >= 0; i = campo.prox[i]) pts.push([nos[i].x, nos[i].z]);
  return pts;
}

// O caminho pelas ruas acaba no nó mais perto; este corta a sobra e vai até a porta do lugar.
export function ateAPorta(rota, { x, z }) {
  let melhor = null;
  for (let i = Math.max(1, rota.length - 3); i < rota.length; i++) {
    const [ax, az] = rota[i - 1], dx = rota[i][0] - ax, dz = rota[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), p = [ax + dx * t, az + dz * t], d = Math.hypot(p[0] - x, p[1] - z);
    if (!melhor || d < melhor.d - 0.01) melhor = { i, p, d };
  }
  return melhor ? [...rota.slice(0, melhor.i), melhor.p, [x, z]] : [...rota, [x, z]];
}

// Quem anda na contramão recebe o rumo certo da rua; os outros, null.
export function rumoCerto(nos, x, z, h) {
  const [q] = ruaEm(nos, x, z);
  return q && q.v.rua.m && q.d < q.v.rua.l / 2 + 1 && q.ux * Math.sin(h) + q.uz * Math.cos(h) < -0.5 ? Math.atan2(q.ux, q.uz) : null;
}

// Faixas da rua. `mao` é o meio de cada uma no sentido em que a rua corre, em metros à direita do eixo.
// Rua de mão única larga deixa a faixa da esquerda para os carros estacionados.
export function pistas(rua) {
  const n = rua.m ? Math.max(2, Math.round(rua.l / 3.4)) : 2 * Math.max(1, Math.floor(rua.l / 6.4)), larg = rua.l / n;
  return { n, larg, mao: Array.from({ length: n }, (_, k) => larg * (k + 0.5) - rua.l / 2).filter((o, k) => rua.m ? k > 0 : o > 0) };
}
