// Motoca, carros e pessoas, todos virados para +z.
import * as T from 'three';
import { peca, barra, juntar } from './formas.js';

const PELES = ['#8d5a3b', '#c68a62', '#5f3a26', '#e0ac85', '#a9714b'], CABELOS = ['#1d1512', '#3a2417', '#5b3a22', '#0f0d0d'];
const ROUPAS = ['#e4572e', '#17bebb', '#ffc914', '#76b041', '#8e5ea2', '#f28aa5', '#2f6fb5', '#f6f1e6'], CALCAS = ['#2b3a55', '#5a6b7b', '#8a6b4a', '#30363d'];
const material = new T.MeshLambertMaterial({ vertexColors: true });

function malha(pecas) {
  const m = new T.Mesh(juntar(pecas), material);
  m.castShadow = true;
  return m;
}

export function criarPessoa(sorte, acenando = false) {
  const um = l => l[Math.floor(sorte() * l.length)];
  const pele = um(PELES), cabelo = um(CABELOS), blusa = um(ROUPAS), calca = um(CALCAS), g = new T.Group();
  const corpo = [
    peca('cilindro', [0.21, 0.17, 0.56], [0, 1.12, 0], blusa), peca('esfera', [0.215, 0.1, 0.17], [0, 1.39, 0], blusa),
    peca('cilindro', [0.175, 0.18, 0.18], [0, 0.84, 0], calca), peca('cilindro', [0.06, 0.07, 0.12], [0, 1.49, 0], pele),
    peca('esfera', [0.145, 0.175, 0.155], [0, 1.66, 0], pele), peca('esfera', [0.16, 0.14, 0.165], [0, 1.735, -0.025], cabelo),
    peca('esfera', [0.022, 0.026, 0.02], [0.055, 1.67, 0.14], '#1b1b1b'), peca('esfera', [0.022, 0.026, 0.02], [-0.055, 1.67, 0.14], '#1b1b1b'),
    peca('caixa', [0.075, 0.014, 0.02], [0, 1.585, 0.142], '#a33b35'),
    barra([-0.24, 1.36, 0], [-0.28, 1.1, 0.03], 0.055, blusa), barra([-0.28, 1.1, 0.03], [-0.29, 0.86, 0.09], 0.042, pele),
  ];
  if (sorte() < 0.45) corpo.push(peca('esfera', [0.15, 0.24, 0.09], [0, 1.6, -0.11], cabelo));
  const braco = malha([barra([0, 0, 0], [0.04, -0.26, 0.03], 0.055, blusa), barra([0.04, -0.26, 0.03], [0.05, -0.5, 0.09], 0.042, pele), peca('esfera', [0.05, 0.06, 0.05], [0.05, -0.54, 0.1], pele)]);
  braco.position.set(0.24, 1.36, 0);
  const pernas = [-0.09, 0.09].map(x => {
    const p = malha([barra([0, 0, 0], [0, -0.42, 0], 0.085, calca, 0.075), barra([0, -0.42, 0], [0, -0.76, 0], 0.06, calca), peca('caixa', [0.11, 0.08, 0.25], [0, -0.78, 0.05], '#f3efe6')]);
    p.position.set(x, 0.82, 0);
    return p;
  });
  g.add(malha(corpo), braco, ...pernas);
  g.scale.setScalar(0.88 + sorte() * 0.17);
  g.userData.animar = (tempo, andando) => {
    const b = Math.sin(tempo * 7) * (andando ? 0.55 : 0);
    pernas[0].rotation.x = b; pernas[1].rotation.x = -b;
    if (acenando) braco.rotation.z = 2.7 + Math.sin(tempo * 8) * 0.35; else braco.rotation.x = b * 0.8;
  };
  return g;
}

export function criarMotoca() {
  const g = new T.Group(), casco = new T.Group(), V = '#d8322a', P = '#24262b', M = '#c9ced3';
  const roda = z => {
    const r = malha([peca('anel', [0.27, 0.075], [0, 0, 0], '#1c1d20', [0, 90, 0]), peca('cilindro', [0.2, 0.2, 0.05], [0, 0, 0], M, [0, 0, 90]), ...[0, 60, 120].map(a => peca('caixa', [0.07, 0.42, 0.035], [0, 0, 0], '#8d949b', [a, 0, 0]))]);
    r.position.set(0, 0.34, z);
    return r;
  };
  const rodas = [roda(0.68), roda(-0.62)];
  const chassi = malha([
    barra([-0.09, 0.34, 0.68], [-0.1, 0.95, 0.42], 0.03, M), barra([0.09, 0.34, 0.68], [0.1, 0.95, 0.42], 0.03, M),
    peca('esfera', [0.13, 0.08, 0.3], [0, 0.66, 0.68], V), peca('esfera', [0.2, 0.18, 0.36], [0, 0.83, 0.16], V), peca('caixa', [0.24, 0.34, 0.4], [0, 0.5, 0.08], '#4a4e55'),
    peca('esfera', [0.17, 0.09, 0.5], [0, 0.82, -0.36], P), peca('esfera', [0.15, 0.13, 0.36], [0, 0.68, -0.5], V), barra([0.17, 0.32, 0.1], [0.2, 0.45, -0.75], 0.05, M),
    barra([-0.38, 1.08, 0.28], [0.38, 1.08, 0.28], 0.024, P), barra([0, 0.9, 0.42], [0, 1.08, 0.3], 0.03, P), peca('esfera', [0.13, 0.13, 0.1], [0, 0.94, 0.52], M), peca('esfera', [0.1, 0.1, 0.05], [0, 0.94, 0.6], '#fff6cf'),
    barra([0.26, 1.08, 0.3], [0.32, 1.26, 0.3], 0.012, P), peca('esfera', [0.07, 0.05, 0.02], [0.33, 1.29, 0.3], M), barra([-0.26, 1.08, 0.3], [-0.32, 1.26, 0.3], 0.012, P), peca('esfera', [0.07, 0.05, 0.02], [-0.33, 1.29, 0.3], M),
    peca('caixa', [0.18, 0.07, 0.04], [0, 0.78, -0.88], '#ff5a4a'),
    // baú de entrega
    peca('caixa', [0.6, 0.5, 0.52], [0, 1.2, -0.72], '#ffc42e'), peca('caixa', [0.64, 0.08, 0.56], [0, 1.47, -0.72], '#f2a51f'), peca('cilindro', [0.17, 0.17, 0.02], [0, 1.21, -0.99], '#fffaf0', [90, 0, 0]),
    peca('esfera', [0.024, 0.034, 0.012], [-0.06, 1.25, -1.005], '#33251a'), peca('esfera', [0.024, 0.034, 0.012], [0.06, 1.25, -1.005], '#33251a'), ...[-2, -1, 0, 1, 2].map(i => peca('caixa', [0.044, 0.024, 0.012], [i * 0.036, 1.135 + i * i * 0.009, -1.003], '#33251a', [0, 0, i * 24])),
    // piloto
    ...[-1, 1].flatMap(s => [
      barra([s * 0.11, 0.93, -0.22], [s * 0.21, 0.86, 0.22], 0.085, '#2f466b'), barra([s * 0.21, 0.86, 0.22], [s * 0.2, 0.45, 0.06], 0.065, '#2f466b'), peca('caixa', [0.11, 0.1, 0.27], [s * 0.21, 0.41, 0.12], '#f4f0e6'),
      barra([s * 0.22, 1.44, -0.13], [s * 0.35, 1.22, 0.06], 0.06, '#18a999'), barra([s * 0.35, 1.22, 0.06], [s * 0.33, 1.1, 0.27], 0.045, '#a9714b'),
    ]),
    barra([0, 0.92, -0.24], [0, 1.45, -0.13], 0.17, '#18a999', 0.21), peca('esfera', [0.22, 0.1, 0.16], [0, 1.45, -0.13], '#18a999'), peca('esfera', [0.18, 0.2, 0.2], [0, 1.72, -0.07], '#fff4d6'), peca('esfera', [0.145, 0.09, 0.12], [0, 1.72, 0.045], '#20303d'), peca('caixa', [0.05, 0.02, 0.38], [0, 1.915, -0.07], V),
  ]);
  casco.add(chassi, ...rodas);
  g.add(casco);
  return { objeto: g, casco, rodas };
}

const LATARIA = ['#f4f4f0', '#c9ccd0', '#26292e', '#b3282d', '#2c5f9e', '#e9c13b', '#7b8a94', '#3f7a57'];
export function criarCarro(sorte) {
  const c = LATARIA[Math.floor(sorte() * LATARIA.length)], alto = sorte() < 0.35 ? 0.2 : 0, vidro = '#2a3b47';
  const perfil = (pts, larg, hex, y = 0) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(...p)));
    const g = new T.ExtrudeGeometry(s, { depth: larg - 0.12, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, y, -(larg - 0.12) / 2).rotateY(-Math.PI / 2);
    const base = peca('caixa', [0.001, 0.001, 0.001], [0, 0, 0], hex), n = g.index ? g.toNonIndexed() : g;
    n.setAttribute('color', new T.BufferAttribute(new Float32Array(n.attributes.position.count * 3).map((_, i) => base.attributes.color.array[i % 3]), 3));
    return n;
  };
  const m = malha([
    perfil([[-2, 0.35], [2, 0.35], [2.02, 0.7], [1.75, 0.88 + alto], [0.85, 0.98 + alto], [-1.95, 1.0 + alto], [-2.05, 0.7]], 1.72, c),
    perfil([[-1.8, 0.95], [0.95, 0.95], [0.3, 1.5], [-1.45, 1.5]], 1.5, vidro, alto), perfil([[-1.5, 1.46], [0.32, 1.46], [0.2, 1.54], [-1.4, 1.54]], 1.46, c, alto),
    ...[-0.35, -1.5].map(z => peca('caixa', [1.63, 0.56, 0.09], [0, 1.22 + alto, z], c)),
    ...[-1, 1].flatMap(s => [
      ...[1.25, -1.25].flatMap(z => [peca('cilindro', [0.34, 0.34, 0.22], [s * 0.78, 0.34, z], '#1b1c1f', [0, 0, 90]), peca('cilindro', [0.2, 0.2, 0.235], [s * 0.78, 0.34, z], '#b8bdc2', [0, 0, 90])]),
      peca('esfera', [0.19, 0.1, 0.06], [s * 0.6, 0.74, 2.0], '#fffbe6'), peca('caixa', [0.28, 0.14, 0.05], [s * 0.62, 0.78, -2.09], '#d6352b'), peca('esfera', [0.12, 0.08, 0.07], [s * 0.95, 1.05 + alto, 0.62], c),
    ]),
    peca('caixa', [0.5, 0.13, 0.03], [0, 0.55, 2.09], '#e9ebec'), peca('caixa', [0.5, 0.13, 0.03], [0, 0.58, -2.12], '#e9ebec'),
  ]);
  return m;
}

export function criarBarraca() {
  const p = [peca('caixa', [2.4, 0.9, 0.9], [0, 0.5, 0], '#c97b3d'), peca('caixa', [2.6, 0.08, 1.1], [0, 0.98, 0], '#f3e3c2')];
  for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.5]) p.push(barra([x, 0, z], [x, 2.4, z], 0.035, '#f7f3ea'));
  for (let i = 0; i < 8; i++) p.push(peca('caixa', [0.36, 0.05, 1.9], [-1.26 + i * 0.36, 2.42, 0.1], i % 2 ? '#fffaf0' : '#e4572e', [10, 0, 0]));
  for (let i = 0; i < 6; i++) p.push(peca('esfera', [0.13, 0.1, 0.13], [-0.95 + i * 0.38, 1.1, 0.15], ['#ffc914', '#f2a65a', '#e4572e'][i % 3]));
  return malha(p);
}
