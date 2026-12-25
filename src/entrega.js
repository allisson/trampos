import { noMaisPerto } from './rotas.js';

// Regras da entrega. Não existe derrota: a nota vai de 1 a 3 estrelas.
const RITMO = 6.5; // metros por segundo de um passeio tranquilo, com curvas

export function estrelas(segundos, metros) {
  const ideal = 8 + metros / RITMO;
  return segundos <= ideal * 1.3 ? 3 : segundos <= ideal * 2.2 ? 2 : 1;
}

// Sorteia entre os lugares numa distância boa para criança; sem nenhum, usa o mais próximo dela.
export function escolherLugar(lugares, dist, aleatorio, min = 180, max = 520) {
  const bons = lugares.filter(l => dist[l.no] >= min && dist[l.no] <= max);
  if (bons.length) return bons[Math.floor(aleatorio() * bons.length)];
  const falta = l => Math.max(min - dist[l.no], dist[l.no] - max);
  return lugares.reduce((a, b) => falta(b) < falta(a) ? b : a);
}

// Lanchonetes e clientes: só onde se chega e de onde se sai sem contramão, longe da borda do mapa.
export function lugaresDe({ mapa, cidade, malha, circula, casas, sorte }) {
  const serve = l => Math.max(Math.abs(malha[l.no].x), Math.abs(malha[l.no].z)) < cidade.raio - 40 && circula.has(l.no), lanches = [];
  for (let i = 0; i < mapa.comidas.length; i += 2) lanches.push({ no: noMaisPerto(malha, mapa.comidas[i], mapa.comidas[i + 1]) });
  while (lanches.length < 8) lanches.push({ no: Math.floor(sorte() * malha.length) }); // cidade com pouca comida mapeada
  lanches.forEach((l, i) => { l.nome = cidade.lanchonetes[i % cidade.lanchonetes.length]; });
  const clientes = casas.filter((_, i) => i % 3 === 0).map(c => ({ no: noMaisPerto(malha, ...c.porta), rua: c.rua.n }));
  return { buscar: lanches.filter(serve), entregar: clientes.filter(serve) };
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
