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

// Números aleatórios repetíveis: a mesma cidade sai igual em todo aparelho.
export function sorteio(semente) {
  return () => {
    semente = semente + 0x6D2B79F5 | 0;
    let t = Math.imul(semente ^ semente >>> 15, 1 | semente);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
