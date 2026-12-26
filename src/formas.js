// Peças simples que, juntas, formam veículos, pessoas e os marcos descritos em marcos.json.
import * as T from '../vendor/three/three.module.js';

export const FORMAS = {
  caixa: ([x, y, z]) => new T.BoxGeometry(x, y, z),
  cilindro: ([topo, base, alt]) => new T.CylinderGeometry(topo, base, alt, Math.max(topo, base) > 2 ? 48 : 14),
  cone: ([r, alt]) => new T.ConeGeometry(r, alt, 14),
  esfera: ([x, y, z]) => new T.SphereGeometry(1, 16, 12).scale(x, y ?? x, z ?? x),
  anel: ([r, tubo]) => new T.TorusGeometry(r, tubo, 8, 40),
  tubo: pontos => tubo(pontos, '#fff'),
  bloco,
};
// Sólido de faces retas que liga contornos [[x, y, z], …]. Quem descreve o marco não precisa saber o sentido dos pontos: se sair do avesso, inverte.
function bloco(aneis) {
  const g = casca(aneis, '#fff'), p = g.attributes.position.array, v = (i, j) => p[i + 3 + (j + 1) % 3] * p[i + 6 + (j + 2) % 3] - p[i + 3 + (j + 2) % 3] * p[i + 6 + (j + 1) % 3];
  let volume = 0;
  for (let i = 0; i < p.length; i += 9) volume += p[i] * v(i, 0) + p[i + 1] * v(i, 1) + p[i + 2] * v(i, 2);
  if (volume < 0) return bloco(aneis.map(a => [...a].reverse()));
  g.computeVertexNormals();
  return g;
}

const cor = new T.Color(), eixoY = new T.Vector3(0, 1, 0);

export function peca(forma, tam, pos, hex, giro = [0, 0, 0]) {
  let g = FORMAS[forma](tam);
  if (g.index) g = g.toNonIndexed();
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...giro.map(T.MathUtils.degToRad))));
  return pintar(g.translate(...pos), hex);
}

export function barra(de, ate, r, hex, r2 = r) {
  const a = new T.Vector3(...de), b = new T.Vector3(...ate), d = b.clone().sub(a);
  const g = new T.CylinderGeometry(r2, r, d.length(), 10).toNonIndexed();
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(eixoY, d.normalize()));
  return pintar(g.translate(...a.add(b).multiplyScalar(0.5)), hex);
}

// Uma tinta é a cor sozinha ou [cor, aspereza, metal]. `tinta` também pode ser uma função que recebe o número do triângulo.
export function pintar(g, tinta) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), b = new Float32Array(n * 2);
  let atual;
  for (let i = 0; i < n; i++) {
    const t = typeof tinta === 'function' ? tinta(Math.floor(i / 3)) : tinta, [hex, aspereza = 0.85, metal = 0] = Array.isArray(t) ? t : [t];
    if (hex !== atual) cor.set(atual = hex);
    cor.toArray(c, i * 3); b[i * 2] = aspereza; b[i * 2 + 1] = metal;
  }
  return g.setAttribute('color', new T.BufferAttribute(c, 3)).setAttribute('brilho', new T.BufferAttribute(b, 2));
}

// Superfície lisa que liga anéis de pontos em sequência. Cada anel gira no sentido anti-horário visto da ponta final.
// `tinta` pode ser uma função (anel, lado), para pintar vidro e lataria na mesma peça.
export function casca(aneis, tinta) {
  const n = aneis[0].length, pos = aneis.flat(), idx = [], donos = [];
  const tri = (a, b, c, i, j) => { idx.push(a, b, c); donos.push([i, j]); };
  for (let i = 0; i < aneis.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * n + j, b = i * n + (j + 1) % n;
    tri(a, b, a + n, i, j); tri(b, b + n, a + n, i, j);
  }
  for (const [i, frente] of [[0, false], [aneis.length - 1, true]]) { // tampas com pontos próprios, para a quina ficar viva
    const m = pos.length, r = aneis[i];
    pos.push(...r, [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n));
    for (let j = 0; j < n; j++) { const a = m + j, b = m + (j + 1) % n; tri(m + n, frente ? a : b, frente ? b : a, Math.min(i, aneis.length - 2), j); }
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos.flat(), 3)).setIndex(idx);
  g.computeVertexNormals();
  return pintar(g.toNonIndexed(), typeof tinta === 'function' ? t => tinta(...donos[t]) : tinta);
}

// Tubo que passa por pontos [x, y, z, raio, raio2]. Com dois raios a seção fica oval, e o primeiro é a largura em x.
export function tubo(pontos, tinta, lados = 10) {
  const v = pontos.map(p => new T.Vector3(...p)), rumos = v.map((_, i) => v[Math.min(i + 1, v.length - 1)].clone().sub(v[Math.max(i - 1, 0)]).normalize());
  // O primeiro raio segue x, ou o eixo que o tubo nunca acompanha: perto do paralelo os anéis torceriam
  const guia = new T.Vector3(...([[1, 0, 0], [0, 0, 1], [0, 1, 0]].find(e => rumos.every(t => Math.abs(t.dot(new T.Vector3(...e))) < 0.8)) ?? [1, 0, 0]));
  return casca(v.map((p, i) => {
    const t = rumos[i], u = guia.clone().addScaledVector(t, -guia.dot(t)).normalize(), w = t.clone().cross(u), [, , , r, r2 = r] = pontos[i];
    return Array.from({ length: lados }, (_, j) => { const a = j / lados * 2 * Math.PI; return p.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r2).toArray(); });
  }), tinta);
}

// Contorno de um retângulo de cantos redondos, para usar como anel.
export function contorno(meiaLargura, meiaAltura, raio, passos = 3) {
  const p = [];
  for (let c = 0; c < 4; c++) for (let k = 0; k <= passos; k++) {
    const a = (c + k / passos) * Math.PI / 2;
    p.push([(c % 3 ? -1 : 1) * (meiaLargura - raio) + Math.cos(a) * raio, (c < 2 ? 1 : -1) * (meiaAltura - raio) + Math.sin(a) * raio]);
  }
  return p;
}

export function juntar(geos, extras = []) {
  const g = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color', ...extras]) {
    const partes = geos.map(x => x.attributes[k].array), v = new Float32Array(partes.reduce((s, p) => s + p.length, 0));
    let i = 0;
    for (const p of partes) { v.set(p, i); i += p.length; }
    g.setAttribute(k, new T.BufferAttribute(v, geos[0].attributes[k].itemSize));
  }
  return g;
}
