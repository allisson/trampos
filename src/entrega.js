import { caminhosDe, noMaisPerto } from './rotas.js';
import { caminhoLivre } from './pessoa.js';
import { RUA, livre } from './terreno.js';

// Regras dos trabalhos. Não existe derrota: a nota vai de 1 a 3 estrelas.
const RITMO = 6.5; // metros por segundo de um passeio tranquilo, com curvas

// `parada`: segundos parado que o trabalho pede, como descer e andar até o cliente
export function estrelas(segundos, metros, parada) {
  const ideal = parada + metros / RITMO;
  return segundos <= ideal * 1.3 ? 3 : segundos <= ideal * 2.2 ? 2 : 1;
}

// Sorteia entre os lugares numa distância boa para criança; sem nenhum, usa o mais próximo dela.
export function escolherLugar(lugares, dist, aleatorio, min = 180, max = 520) {
  const bons = lugares.filter(l => dist[l.no] >= min && dist[l.no] <= max);
  if (bons.length) return bons[Math.floor(aleatorio() * bons.length)];
  const falta = l => Math.max(min - dist[l.no], dist[l.no] - max);
  return lugares.reduce((a, b) => falta(b) < falta(a) ? b : a);
}

// Lanchonetes, clientes e pontos de passageiro (`embarcar`), cada um em frente a uma porta ou numa barraca na calçada: { no, x, z, h }. Só onde se chega e de onde se sai sem contramão,
// longe da borda do mapa, e com passagem a pé da rua até a porta.
export function lugaresDe({ mapa, cidade, malha, circula, casas, terreno, sorte }) {
  const nosDaRua = new Map();
  malha.forEach((n, no) => { if (circula.has(no) && Math.max(Math.abs(n.x), Math.abs(n.z)) < cidade.raio - 40) for (const { rua } of n.viz) nosDaRua.set(rua, (nosDaRua.get(rua) ?? new Set()).add(no)); });
  const frente = ({ porta, fora, rua }) => {
    const x = porta[0] + fora[0] * 0.9, z = porta[1] + fora[1] * 0.9, longe = i => Math.hypot(malha[i].x - x, malha[i].z - z), nos = [...nosDaRua.get(rua) ?? []];
    if (!nos.length) return null;
    const no = nos.reduce((a, b) => longe(b) < longe(a) ? b : a), n = malha[no];
    let meio = n; // ponto da rua em frente à porta
    for (const v of n.viz) if (v.rua === rua) { const b = malha[v.no], t = Math.max(0, Math.min(1, ((x - n.x) * (b.x - n.x) + (z - n.z) * (b.z - n.z)) / v.d ** 2)), p = { x: n.x + (b.x - n.x) * t, z: n.z + (b.z - n.z) * t }; if (Math.hypot(p.x - x, p.z - z) < Math.hypot(meio.x - x, meio.z - z)) meio = p; }
    if (longe(no) > 25 || Math.hypot(meio.x - x, meio.z - z) > rua.l / 2 + 10 || terreno.em(x, z) & RUA || !livre(terreno, x, z, 0.35) || !caminhoLivre(terreno, meio, { x, z })) return null;
    // O Passageiro espera na calçada, entre a rua e a porta
    const D = Math.hypot(x - meio.x, z - meio.z) || 1, o = Math.min(1, (rua.l / 2 + 1.2) / D), c = { x: meio.x + (x - meio.x) * o, z: meio.z + (z - meio.z) * o };
    return { no, x, z, h: Math.atan2(...fora), calcada: !(terreno.em(c.x, c.z) & RUA) && livre(terreno, c.x, c.z, 0.35) ? c : { x, z } };
  };
  // Sem porta por perto, como na beira do açude, a barraca fica na calçada
  const naCalcada = no => {
    const n = malha[no];
    for (const v of n.viz) if (nosDaRua.get(v.rua)?.has(no)) for (const s of [1, -1]) {
      const b = malha[v.no], o = (v.rua.l / 2 + 1.5) * s, p = { x: n.x - (b.z - n.z) / v.d * o, z: n.z + (b.x - n.x) / v.d * o };
      if (!(terreno.em(p.x, p.z) & RUA) && livre(terreno, p.x, p.z, 0.35) && caminhoLivre(terreno, n, p)) return { no, ...p, h: Math.atan2(n.x - p.x, n.z - p.z) };
    }
    return null;
  };
  const portas = new Map(), frenteDe = c => { if (!portas.has(c)) portas.set(c, frente(c)); return portas.get(c); }; // só confere as portas que interessam
  const maisPerto = (x, z) => {
    const no = noMaisPerto(malha, x, z), ruas = new Set(malha[no].viz.map(v => v.rua)); // porta de outra rua mudaria o caminho até lá
    let melhor = null, menor = 40;
    for (const c of casas) { if (!ruas.has(c.rua)) continue; const d = Math.hypot(c.porta[0] - x, c.porta[1] - z); if (d < menor && frenteDe(c)) { menor = d; melhor = c; } }
    return melhor ? { ...frenteDe(melhor) } : naCalcada(no);
  };
  const lanches = [];
  for (let i = 0; i < mapa.comidas.length; i += 2) lanches.push(maisPerto(mapa.comidas[i], mapa.comidas[i + 1]));
  for (let i = 0; lanches.filter(Boolean).length < 8 && i < 200; i++) { const n = malha[Math.floor(sorte() * malha.length)]; lanches.push(maisPerto(n.x, n.z)); } // cidade com pouca comida mapeada
  const entregar = casas.flatMap((c, i) => { const f = i % 3 === 0 && frenteDe(c); return f ? [{ ...f, rua: c.rua.n }] : []; });
  const achados = [...new Map(lanches.filter(Boolean).map(l => [`${l.x},${l.z}`, l])).values()]; // duas comidas podem cair na mesma porta
  // Na ponta da cidade pode não haver cliente a uma distância boa
  const temCliente = l => { const { custo } = caminhosDe(malha, l.no, 520); return entregar.some(e => custo[e.no] >= 180 && custo[e.no] <= 520); };
  const buscar = achados.filter(temCliente);
  buscar.forEach((l, i) => { l.nome = cidade.lanchonetes[i % cidade.lanchonetes.length]; });
  const comNome = entregar.filter(e => e.rua); // a Oferta da Corrida diz a rua de onde sai e aonde vai
  return { buscar, entregar, embarcar: (comNome.length ? comNome : entregar).map(({ calcada, ...e }) => ({ ...e, ...calcada })) };
}

// Números aleatórios repetíveis: a mesma cidade sai igual em todo aparelho.
export function sorteio(semente) {
  return () => {
    semente = semente + 0x6D2B79F5 | 0;
    let t = Math.imul(semente ^ semente >>> 15, 1 | semente);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
