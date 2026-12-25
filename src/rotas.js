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

// Dijkstra a partir do destino: de qualquer nó, `prox` diz o passo seguinte. Ignora mão única para não confundir.
export function caminhosAte(nos, destino) {
  const dist = new Float64Array(nos.length).fill(Infinity), prox = new Int32Array(nos.length).fill(-1);
  const heap = [[0, destino]];
  dist[destino] = 0;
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
    if (d > dist[a]) continue;
    for (const v of nos[a].viz) {
      const nd = d + v.d;
      if (nd >= dist[v.no]) continue;
      dist[v.no] = nd;
      prox[v.no] = a;
      let i = heap.length;
      for (let p; i > 0 && heap[p = (i - 1) >> 1][0] > nd; i = p) heap[i] = heap[p];
      heap[i] = [nd, v.no];
    }
  }
  return { dist, prox };
}

export function trajeto(nos, campo, x, z) {
  let i = -1, melhor = Infinity;
  for (let k = 0; k < nos.length; k++) {
    const d = Math.hypot(nos[k].x - x, nos[k].z - z);
    if (d < 30 && d * 1.2 + campo.dist[k] < melhor) { melhor = d * 1.2 + campo.dist[k]; i = k; }
  }
  if (i < 0) i = noMaisPerto(nos, x, z);
  const pts = [];
  for (; i >= 0; i = campo.prox[i]) pts.push([nos[i].x, nos[i].z]);
  return pts;
}
