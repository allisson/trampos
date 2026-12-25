// Peças simples que, juntas, formam veículos, pessoas e os marcos descritos em marcos.json.
import * as T from '../vendor/three/three.module.js';

export const FORMAS = {
  caixa: ([x, y, z]) => new T.BoxGeometry(x, y, z),
  cilindro: ([topo, base, alt]) => new T.CylinderGeometry(topo, base, alt, Math.max(topo, base) > 2 ? 48 : 14),
  cone: ([r, alt]) => new T.ConeGeometry(r, alt, 14),
  esfera: ([x, y, z]) => new T.SphereGeometry(1, 16, 12).scale(x, y ?? x, z ?? x),
  anel: ([r, tubo]) => new T.TorusGeometry(r, tubo, 8, 40),
};

const cor = new T.Color(), eixoY = new T.Vector3(0, 1, 0);

export function peca(forma, tam, pos, hex, giro = [0, 0, 0]) {
  const g = FORMAS[forma](tam).toNonIndexed();
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...giro.map(T.MathUtils.degToRad))));
  return pintar(g.translate(...pos), hex);
}

export function barra(de, ate, r, hex, r2 = r) {
  const a = new T.Vector3(...de), b = new T.Vector3(...ate), d = b.clone().sub(a);
  const g = new T.CylinderGeometry(r2, r, d.length(), 10).toNonIndexed();
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(eixoY, d.normalize()));
  return pintar(g.translate(...a.add(b).multiplyScalar(0.5)), hex);
}

export function pintar(g, hex) {
  cor.set(hex);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) cor.toArray(c, i * 3);
  return g.setAttribute('color', new T.BufferAttribute(c, 3));
}

export function juntar(geos) {
  const g = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const partes = geos.map(x => x.attributes[k].array), v = new Float32Array(partes.reduce((s, p) => s + p.length, 0));
    let i = 0;
    for (const p of partes) { v.set(p, i); i += p.length; }
    g.setAttribute(k, new T.BufferAttribute(v, 3));
  }
  return g;
}
