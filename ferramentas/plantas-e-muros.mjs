// O que o OpenStreetMap diz das árvores, dos muros, das grades e dos canais, no formato do mapa do jogo.

// Um algarismo por árvore: 0 não se sabe, 1 copa verde, 2 palmeira-imperial, 3 outra palmeira; o resto é a cor da flor: 4 amarela, 5 rosa, 6 branca, 7 lilás, 8 vermelha.
const ESPECIES = [
  [2, /^Roystonea/], [3, /^(Caryota|Cocos|Syagrus|Phoenix|Washingtonia|Dypsis|Livistona|Copernicia|Adonidia|Wodyetia|Arecaceae)/],
  [4, /^(Tabebuia aurea|Handroanthus (serratifolius|chrysotrichus|ochraceus|albus)|Tecoma stans|Peltophorum|Senna|Cenostigma|Cassia fistula)/],
  [5, /^(Tabebuia rosea$|Handroanthus (impetiginosus|heptaphyllus)|Ceiba speciosa|Cassia grandis|Bougainvillea|Lagerstroemia)/],
  [6, /^(Tabebuia roseoalba|Plumeria)/], [7, /^(Jacaranda|Clitoria)/], [8, /^(Delonix|Spathodea|Callistemon)/],
];
export function especieDe(t) {
  const nome = t.species ?? t.genus;
  if (!nome) return t.leaf_type === 'palm' ? 3 : 0;
  return ESPECIES.find(([, r]) => r.test(nome))?.[0] ?? 1;
}

// Pontos de uma fileira de árvores, a cada `passo` metros
export function fileira(linha, passo = 7) {
  const l = [];
  let falta = 0;
  for (let i = 1; i < linha.length; i++) {
    const [ax, az] = linha[i - 1], dx = linha[i][0] - ax, dz = linha[i][1] - az, d = Math.hypot(dx, dz);
    for (; falta <= d && d; falta += passo) l.push([ax + dx * falta / d, az + dz * falta / d]);
    falta -= d;
  }
  return l;
}

// Tira do muro as aberturas: em volta dos portões ([x, z], meia largura) e onde uma rua ({ p, l }) o atravessa. Devolve os pedaços que sobram.
export function abrir(linha, portoes, ruas) {
  const pedacos = [];
  let atual = null;
  for (let i = 1; i < linha.length; i++) {
    const [a, b] = [linha[i - 1], linha[i]], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), vaos = [];
    if (!d) continue;
    for (const [x, z, meia] of portoes) {
      const s = ((x - a[0]) * dx + (z - a[1]) * dz) / d, t = Math.max(0, Math.min(d, s));
      if (Math.hypot(a[0] + dx * t / d - x, a[1] + dz * t / d - z) < 1) vaos.push([s - meia, s + meia]);
    }
    for (const { p, l } of ruas) for (let k = 2; k < p.length; k += 2) {
      const ex = p[k] - p[k - 2], ez = p[k + 1] - p[k - 1], n = dx * ez - dz * ex;
      if (Math.abs(n) < 1e-6) continue;
      const ox = p[k - 2] - a[0], oz = p[k - 1] - a[1], t = (ox * ez - oz * ex) / n, u = (ox * dz - oz * dx) / n;
      const meia = (l / 2 + 0.6) * d * Math.hypot(ex, ez) / Math.abs(n); // na diagonal o vão é maior
      if (t * d > -meia && t * d < d + meia && u >= 0 && u <= 1) vaos.push([t * d - meia, t * d + meia]);
    }
    let s = 0;
    const em = q => [a[0] + dx * q / d, a[1] + dz * q / d], ate = q => { if (q - s < 0.05) return; if (!atual) pedacos.push(atual = [em(s)]); atual.push(em(q)); };
    for (const [de, fim] of vaos.sort((p, q) => p[0] - q[0])) {
      if (fim <= s || de >= d) continue;
      ate(de); atual = null; s = Math.min(d, fim);
    }
    if (s < d) ate(d);
  }
  return pedacos.filter(p => p.reduce((soma, q, i) => i ? soma + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0) > 1);
}

// Contorno de um canal, que o mapa desenha como linha
export function faixa(linha, largura) {
  const de = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const lado = s => linha.map((p, i) => {
    const m = de(linha[Math.max(0, i - 1)], linha[Math.max(1, i)]), n = i < linha.length - 1 ? de(p, linha[i + 1]) : m, k = largura / 2 * s / Math.max(0.6, 1 + m[0] * n[0] + m[1] * n[1]);
    return [p[0] + (m[0] + n[0]) * k, p[1] + (m[1] + n[1]) * k];
  });
  return [...lado(1), ...lado(-1).reverse()];
}
