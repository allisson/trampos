// Moto, carros e pessoas, todos virados para +z.
import * as T from 'three';
import { peca, barra, casca, tubo, contorno, pintar, juntar } from './formas.js';

const PELES = ['#8d5a3b', '#c68a62', '#5f3a26', '#e0ac85', '#a9714b'], CABELOS = ['#1d1512', '#3a2417', '#5b3a22', '#0f0d0d'];
const ROUPAS = ['#e4572e', '#17bebb', '#ffc914', '#76b041', '#8e5ea2', '#f28aa5', '#2f6fb5', '#f6f1e6'], CALCAS = ['#2b3a55', '#5a6b7b', '#8a6b4a', '#30363d'];
const fosco = new T.MeshLambertMaterial({ vertexColors: true });
// Cada vértice traz a própria aspereza e metal: pintura, vidro, cromo e borracha saem numa chamada de desenho só.
const brilhante = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
brilhante.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 brilho;\nvarying vec2 vBrilho;\nvoid main() {\nvBrilho = brilho;');
  s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vBrilho;\nvoid main() {')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vBrilho.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vBrilho.y;');
};
export function refletir(ceu) { brilhante.envMap = ceu; brilhante.envMapIntensity = 0.6; }

const pintura = hex => [hex, 0.28, 0.1], CROMO = ['#d5dade', 0.2, 0.9], ACO = ['#8d949b', 0.4, 0.75], PRETO = ['#1f2125', 0.5, 0.1], BORRACHA = ['#1b1c1e', 0.9, 0], VIDRO = ['#17242c', 0.06, 0.45], FAROL = ['#dfe9ee', 0.05, 0.35], LANTERNA = ['#c9241d', 0.15, 0.1];

export function malha(pecas, material = brilhante) {
  const m = new T.Mesh(juntar(pecas, material === brilhante ? ['brilho'] : []), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
// Troca só a pintura de um veículo já montado: guarda os vértices da cor de fábrica e reescreve a cor deles
function repintar(m, fabrica) {
  const c = m.geometry.attributes.color, cor = new T.Color(fabrica), f = Float32Array.from(cor.toArray()), meus = [];
  for (let i = 0; i < c.count; i++) if (c.getX(i) === f[0] && c.getY(i) === f[1] && c.getZ(i) === f[2]) meus.push(i);
  return hex => { cor.set(hex); for (const i of meus) c.setXYZ(i, cor.r, cor.g, cor.b); c.needsUpdate = true; };
}
const bola = (raios, pos, tinta, lados = 12) => pintar(new T.SphereGeometry(1, lados, Math.ceil(lados * 0.7)).toNonIndexed().scale(...raios).translate(...pos), tinta);
// Caixa de cantos e bordas redondos
function caixote([x, y, z], pos, tinta, r = 0.04) {
  const nivel = [[-y / 2, r], [-y / 2 + r * 0.3, r * 0.3], [-y / 2 + r, 0], [y / 2 - r, 0], [y / 2 - r * 0.3, r * 0.3], [y / 2, r]];
  return casca(nivel.map(([h, some]) => contorno(x / 2 - some, z / 2 - some, r * 1.5).map(([a, b]) => [pos[0] + a, pos[1] + h, pos[2] - b])), tinta);
}
function torno(perfil, x, y, z, tinta, lados = 24) { // gira o perfil [raio, x] em volta do eixo da roda
  return pintar(new T.LatheGeometry(perfil.map(p => new T.Vector2(...p)), lados).toNonIndexed().rotateZ(-Math.PI / 2).translate(x, y, z), tinta);
}

// ---- Pessoas ----
const RAIZ = 0, TRONCO = 1, OMBRO = 2, COTOVELO = 4, COXA = 6, JOELHO = 8; // os membros somam 1 no lado direito
const ARTICULACOES = [[0, 0, 0, -1], [0, 1.02, 0, RAIZ], [-0.19, 1.39, 0, TRONCO], [0.19, 1.39, 0, TRONCO], [-0.235, 1.12, 0, OMBRO], [0.235, 1.12, 0, OMBRO + 1], [-0.09, 0.9, 0, RAIZ], [0.09, 0.9, 0, RAIZ], [-0.09, 0.47, 0, COXA], [0.09, 0.47, 0, COXA + 1]];

// Prende os vértices ao osso `a` acima da altura `y` e ao osso `b` abaixo dela, misturando os dois na junta.
function prender(g, a, b = a, y = 0) {
  const p = g.attributes.position, ossos = new Uint8Array(p.count * 4), pesos = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const k = a === b ? 0 : Math.max(0, Math.min(1, (y - p.getY(i)) / 0.09 + 0.5));
    ossos[i * 4] = a; ossos[i * 4 + 1] = b; pesos[i * 4] = 1 - k; pesos[i * 4 + 1] = k;
  }
  return g.setAttribute('skinIndex', new T.BufferAttribute(ossos, 4)).setAttribute('skinWeight', new T.BufferAttribute(pesos, 4));
}

function sortearJeito(sorte, i) {
  const um = l => l[Math.floor(sorte() * l.length)];
  return { pele: um(PELES), cabelo: um(CABELOS), blusa: ROUPAS[i % ROUPAS.length], calca: um(CALCAS), sapato: um(['#f3efe6', '#2a2a2e', '#7a4b2f', '#3d5a80']), penteado: um(['curto', 'curto', 'crespo', 'longo', 'coque', 'bone', 'chapeu']), baixo: um(['calca', 'calca', 'calca', 'bermuda', 'saia']), manga: sorte() < 0.25, barba: sorte() < 0.35, corDoBone: um(ROUPAS), cintura: 0.125 + sorte() * 0.035 };
}

function cabeca(j, L, perto) {
  const { pele, cabelo } = j, p = [tubo([[0, 1.505, 0.018, 0.03, 0.036], [0, 1.53, 0.014, 0.06, 0.07], [0, 1.57, 0.006, 0.078, 0.092], [0, 1.62, 0, 0.087, 0.1], [0, 1.67, -0.002, 0.085, 0.1], [0, 1.715, -0.005, 0.066, 0.08], [0, 1.745, -0.005, 0.02, 0.025]], pele, L + 4)];
  if (perto) {
    for (const s of [-1, 1]) p.push(
      bola([0.0175, 0.0125, 0.01], [s * 0.034, 1.636, 0.089], '#fbf8f2', 8), bola([0.0115, 0.012, 0.006], [s * 0.033, 1.636, 0.097], '#2a1a12', 8),
      barra([s * 0.018, 1.663, 0.096], [s * 0.052, 1.664, 0.083], 0.0045, cabelo, 0.0035), bola([0.013, 0.025, 0.017], [s * 0.087, 1.618, -0.004], pele, 8));
    p.push(tubo([[0, 1.64, 0.094, 0.007], [0, 1.612, 0.106, 0.012], [0, 1.6, 0.1, 0.013, 0.008]], pele, 6), tubo([[-0.03, 1.579, 0.089, 0.002], [-0.015, 1.569, 0.095, 0.005], [0, 1.566, 0.097, 0.006], [0.015, 1.569, 0.095, 0.005], [0.03, 1.579, 0.089, 0.002]], '#a24a40', 5));
  }
  const topo = r => bola([0.095 * r, 0.082 * r, 0.107 * r], [0, 1.682, -0.016], cabelo, L + 2);
  if (j.penteado === 'capacete') return [...p, ...capacete(pintura('#d8322a')).map(g => g.translate(0, -0.03, 0.06))];
  if (j.penteado === 'curto') p.push(topo(1), bola([0.09, 0.075, 0.06], [0, 1.625, -0.053], cabelo, L));
  if (j.penteado === 'crespo') { p.push(bola([0.13, 0.115, 0.12], [0, 1.7, -0.035], cabelo, L + 2)); if (perto) for (let i = 0; i < 12; i++) p.push(bola([0.045, 0.045, 0.045], [Math.cos(i * 2.4) * 0.1, 1.7 + Math.sin(i * 1.7) * 0.075, -0.045 + Math.sin(i * 2.4) * 0.08], cabelo, 6)); }
  if (j.penteado === 'longo') p.push(topo(1.03), tubo([[0, 1.72, -0.045, 0.06, 0.05], [0, 1.66, -0.045, 0.098, 0.07], [0, 1.55, -0.05, 0.1, 0.06], [0, 1.44, -0.075, 0.09, 0.04], [0, 1.37, -0.09, 0.05, 0.02]], cabelo, L));
  if (j.penteado === 'coque') p.push(topo(1.02), bola([0.09, 0.07, 0.06], [0, 1.63, -0.052], cabelo, L), bola([0.045, 0.045, 0.045], [0, 1.735, -0.105], cabelo, 8));
  if (j.penteado === 'bone') p.push(bola([0.09, 0.075, 0.06], [0, 1.62, -0.05], cabelo, L), bola([0.1, 0.078, 0.11], [0, 1.692, -0.01], j.corDoBone, L + 2), tubo([[0, 1.69, 0.06, 0.08, 0.012], [0, 1.685, 0.13, 0.075, 0.009], [0, 1.675, 0.17, 0.045, 0.006]], j.corDoBone, 8));
  if (j.penteado === 'chapeu') p.push(bola([0.09, 0.075, 0.06], [0, 1.62, -0.05], cabelo, L), tubo([[0, 1.69, 0, 0.2], [0, 1.7, 0, 0.19], [0, 1.705, 0, 0.1, 0.112], [0, 1.77, 0, 0.09, 0.1], [0, 1.79, 0, 0.05, 0.06]], '#d9b26a', L + 6), tubo([[0, 1.704, 0, 0.102, 0.114], [0, 1.728, 0, 0.1, 0.112]], '#7a4b2f', L + 6));
  if (j.barba && !['longo', 'coque'].includes(j.penteado) && j.baixo !== 'saia') p.push(tubo([[0, 1.497, 0.018, 0.02, 0.03], [0, 1.52, 0.014, 0.062, 0.074], [0, 1.555, 0.004, 0.08, 0.092], [0, 1.572, -0.012, 0.081, 0.08]], cabelo, perto ? 24 : 8));
  return p.map(g => g.translate(0, -1.5, 0).scale(1.13, 1.1, 1.13).translate(0, 1.5, 0)); // cabeça um pouco maior, para o rosto ser lido de longe
}

function corpoDePessoa(j, perto) {
  const L = perto ? 10 : 6, { pele, blusa, calca } = j, p = cabeca(j, L, perto).map(g => prender(g, TRONCO)), c = j.cintura;
  const por = (g, ...osso) => p.push(prender(g, ...osso));
  por(tubo([[0, 1.42, -0.005, 0.056], [0, 1.54, 0, 0.05]], pele, L), TRONCO);
  por(tubo([[0, j.baixo === 'saia' ? 0.985 : 0.935, 0, c + 0.038, 0.124], [0, 1.08, 0, c + 0.015, 0.105], [0, 1.2, 0, 0.165, 0.115], [0, 1.31, 0, 0.183, 0.115], [0, 1.385, -0.003, 0.172, 0.095], [0, 1.43, -0.005, 0.125, 0.077], [0, 1.468, -0.005, 0.064, 0.06]], blusa, L + 4), TRONCO, RAIZ, 1.0);
  por(tubo([[0, 0.82, 0, 0.1, 0.085], [0, 0.87, 0, 0.155, 0.112], [0, 0.94, 0, c + 0.028, 0.112], [0, 0.99, 0, c + 0.022, 0.108]], calca, L + 4), RAIZ);
  if (perto && j.manga) por(tubo([[0, 1.452, -0.003, 0.074, 0.07], [0, 1.476, -0.004, 0.066, 0.063]], '#fbf6ea', L + 2), TRONCO);
  if (j.baixo === 'saia') por(tubo([[0, 1.0, 0, c + 0.024, 0.11], [0, 0.97, 0, c + 0.03, 0.116], [0, 0.88, 0, 0.19, 0.155], [0, 0.7, 0, 0.225, 0.205], [0, 0.55, 0, 0.25, 0.235]], calca, L + 6), RAIZ);
  for (const [d, s] of [[0, -1], [1, 1]]) {
    const x = s * 0.09, nua = j.baixo !== 'calca', perna = [[x * 0.95, 0.93, 0, 0.082, 0.092], [x, 0.76, 0.004, 0.082, 0.087], [x, 0.56, 0.008, 0.062, 0.067], [x, 0.47, 0.008, 0.057, 0.061], [x, 0.4, 0, 0.055, 0.061], [x, 0.29, -0.01, 0.053, 0.059], [x, 0.1, 0, 0.044, 0.05]];
    por(tubo(nua ? perna.map(([a, b, e, r, q]) => [a, b, e, r * 0.86, q * 0.86]) : perna, nua ? pele : calca, L), COXA + d, JOELHO + d, 0.47);
    if (j.baixo === 'bermuda') por(tubo([[x * 0.95, 0.93, 0, 0.086, 0.094], [x, 0.76, 0.004, 0.088, 0.093], [x, 0.53, 0.008, 0.08, 0.084]], calca, L), COXA + d);
    por(tubo([[x, 0.055, -0.075, 0.03, 0.036], [x, 0.062, -0.04, 0.043, 0.055], [x, 0.055, 0.03, 0.046, 0.05], [x, 0.043, 0.11, 0.05, 0.036], [x, 0.036, 0.165, 0.034, 0.024]], j.sapato, L), JOELHO + d);
    if (perto) por(tubo([[x, 0.012, -0.085, 0.03, 0.012], [x, 0.012, -0.04, 0.046, 0.014], [x, 0.012, 0.11, 0.053, 0.014], [x, 0.012, 0.175, 0.034, 0.012]], '#e9e4d8', 8), JOELHO + d);
    const braco = [[s * 0.12, 1.395, 0, 0.035], [s * 0.165, 1.385, 0, 0.041], [s * 0.198, 1.34, 0, 0.045], [s * 0.213, 1.26, 0, 0.043], [s * 0.232, 1.13, 0, 0.035], [s * 0.24, 1.05, 0.004, 0.035], [s * 0.247, 0.88, 0.012, 0.024]], manga = ([a, b, e, r]) => [a, b, e, r + 0.013];
    por(tubo(braco, pele, L), OMBRO + d, COTOVELO + d, 1.13);
    por(tubo(j.manga ? braco.map(manga) : [...braco.slice(0, 4).map(manga), [s * 0.22, 1.2, 0, 0.059]], blusa, L), OMBRO + d, COTOVELO + d, 1.13);
    por(tubo([[s * 0.247, 0.885, 0.012, 0.018, 0.024], [s * 0.25, 0.845, 0.016, 0.019, 0.038], [s * 0.249, 0.8, 0.022, 0.018, 0.036], [s * 0.244, 0.755, 0.028, 0.014, 0.03], [s * 0.238, 0.73, 0.03, 0.007, 0.016]], pele, 8), COTOVELO + d);
    if (perto) por(tubo([[s * 0.247, 0.85, 0.04, 0.012], [s * 0.243, 0.815, 0.062, 0.012], [s * 0.239, 0.79, 0.066, 0.006]], pele, 6), COTOVELO + d);
  }
  return juntar(p, ['skinIndex', 'skinWeight']);
}

const MODELOS = [], ESFERA = new T.Sphere(new T.Vector3(0, 1, 0), 1.4);
export function criarPessoa(sorte, acenando = false, longe = 28, jeito) {
  if (!jeito && MODELOS.length < 20) { const j = sortearJeito(sorte, MODELOS.length); MODELOS.push([corpoDePessoa(j, true), corpoDePessoa(j, false)]); } // geometria repartida entre as pessoas, para caber no celular
  const [perto, simples] = jeito ? [corpoDePessoa(jeito, true), corpoDePessoa(jeito, false)] : MODELOS.length < 20 ? MODELOS.at(-1) : MODELOS[Math.floor(sorte() * MODELOS.length)], g = new T.Group(), niveis = new T.LOD();
  const ossos = ARTICULACOES.map(() => new T.Bone());
  ARTICULACOES.forEach(([x, y, z, pai], i) => { const a = ARTICULACOES[pai] ?? [0, 0, 0]; ossos[i].position.set(x - a[0], y - a[1], z - a[2]); if (i) ossos[pai].add(ossos[i]); });
  ossos[0].updateMatrixWorld(true);
  const esqueleto = new T.Skeleton(ossos);
  for (const [geo, d] of [[perto, 0], [simples, longe]]) {
    const m = new T.SkinnedMesh(geo, fosco);
    m.bind(esqueleto, new T.Matrix4());
    m.boundingSphere = ESFERA; m.castShadow = m.receiveShadow = true;
    niveis.addLevel(m, d, 0.1);
  }
  g.add(ossos[0], niveis);
  g.scale.setScalar(0.94 + sorte() * 0.12);
  let antes, fase = sorte() * 6, forca = 0, pacote;
  g.userData.segurar = sim => {
    if (sim && !pacote) { pacote = malha([caixote([0.34, 0.3, 0.26], [0, 0.1, 0.36], '#c99a62', 0.02), caixote([0.35, 0.07, 0.27], [0, 0.14, 0.36], '#ffc42e', 0.02)], fosco); ossos[TRONCO].add(pacote); }
    if (pacote) pacote.visible = sim;
  };
  g.userData.animar = (tempo, v) => {
    const dt = Math.min(0.1, tempo - (antes ?? tempo)); antes = tempo;
    fase += dt * v * 4.4; // passo do tamanho da velocidade, para o pé não escorregar
    forca += (Math.min(1, v) - forca) * Math.min(1, dt * 6);
    const s = Math.sin(fase), respira = Math.sin(tempo * 1.8) * 0.012;
    ossos[RAIZ].position.y = -0.018 * forca * (1 - Math.cos(fase * 2)) / 2;
    ossos[TRONCO].rotation.set(0.04 * forca + respira, -0.1 * s * forca, 0);
    for (const [d, l] of [[0, 1], [1, -1]]) {
      ossos[COXA + d].rotation.x = -(0.44 * s * l + 0.06) * forca;
      ossos[JOELHO + d].rotation.x = (0.1 + 0.85 * Math.max(0, Math.cos(fase) * l)) * forca;
      ossos[OMBRO + d].rotation.set(0.4 * s * l * forca - respira, 0, (d ? 1 : -1) * 0.05);
      ossos[COTOVELO + d].rotation.x = -0.14 - 0.25 * forca - 0.12 * s * l * forca;
    }
    if (pacote?.visible) for (const d of [0, 1]) { ossos[OMBRO + d].rotation.set(-0.35, 0, (d ? 1 : -1) * -0.06); ossos[COTOVELO + d].rotation.set(-1.1, 0, 0); }
    if (acenando && v < 0.3) { ossos[OMBRO + 1].rotation.set(0, 0, 2.35); ossos[COTOVELO + 1].rotation.set(0, 0, 0.35 + Math.sin(tempo * 7) * 0.4); }
  };
  g.userData.animar(0, 0);
  return g;
}

// O jogador a pé, com a mesma roupa e o capacete de quem pilota
export const criarJogador = () => criarPessoa(() => 0.5, false, 28, { pele: '#a9714b', cabelo: '#1d1512', blusa: '#18a999', calca: '#2f466b', sapato: '#f4f0e6', penteado: 'capacete', baixo: 'calca', cintura: 0.14 });

// Quem pede comida ou corrida. A aparência é fixa, para combinar com o nome.
export const CLIENTES = {
  'Dona Lúcia': { pele: '#c68a62', cabelo: '#3a2417', blusa: '#8e5ea2', calca: '#2b3a55', sapato: '#7a4b2f', penteado: 'coque', baixo: 'saia', cintura: 0.15 },
  'Seu Biu': { pele: '#8d5a3b', cabelo: '#b9b5ae', blusa: '#f6f1e6', calca: '#8a6b4a', sapato: '#7a4b2f', penteado: 'chapeu', baixo: 'calca', barba: true, cintura: 0.16 },
  'Marina': { pele: '#e0ac85', cabelo: '#5b3a22', blusa: '#17bebb', calca: '#2b3a55', sapato: '#f3efe6', penteado: 'longo', baixo: 'calca', cintura: 0.125 },
  'Tio Zé': { pele: '#a9714b', cabelo: '#1d1512', blusa: '#e4572e', calca: '#5a6b7b', sapato: '#2a2a2e', penteado: 'curto', baixo: 'calca', barba: true, cintura: 0.16 },
  'Vovó Zefa': { pele: '#8d5a3b', cabelo: '#d8d5cf', blusa: '#f28aa5', calca: '#5a6b7b', sapato: '#2a2a2e', penteado: 'coque', baixo: 'saia', manga: true, cintura: 0.155 },
  'João': { pele: '#5f3a26', cabelo: '#0f0d0d', blusa: '#ffc914', calca: '#2b3a55', sapato: '#f3efe6', penteado: 'curto', baixo: 'bermuda', cintura: 0.13 },
  'Professora Ana': { pele: '#5f3a26', cabelo: '#0f0d0d', blusa: '#2f6fb5', calca: '#30363d', sapato: '#2a2a2e', penteado: 'longo', baixo: 'saia', manga: true, cintura: 0.135 },
  'Pedrinho': { pele: '#c68a62', cabelo: '#3a2417', blusa: '#76b041', calca: '#2f466b', sapato: '#3d5a80', penteado: 'bone', corDoBone: '#e4572e', baixo: 'bermuda', cintura: 0.125 },
  'Dona Socorro': { pele: '#a9714b', cabelo: '#1d1512', blusa: '#ffc914', calca: '#8e5ea2', sapato: '#7a4b2f', penteado: 'longo', baixo: 'saia', cintura: 0.16 },
  'Rafa': { pele: '#e0ac85', cabelo: '#3a2417', blusa: '#e4572e', calca: '#30363d', sapato: '#f3efe6', penteado: 'crespo', baixo: 'calca', cintura: 0.13 },
};

// ---- Moto ----
// Capacete fechado, com viseira, na posição da cabeça do piloto
const capacete = V => [
  tubo([[0, 1.525, -0.05, 0.075, 0.09], [0, 1.555, -0.05, 0.115, 0.135], [0, 1.62, -0.06, 0.138, 0.165], [0, 1.7, -0.065, 0.143, 0.17], [0, 1.77, -0.07, 0.125, 0.15], [0, 1.825, -0.075, 0.08, 0.098], [0, 1.845, -0.078, 0.02, 0.025]], pintura('#fff4d6'), 22),
  bola([0.146, 0.062, 0.17], [0, 1.69, -0.045], VIDRO, 20), tubo([[0, 1.785, 0.066, 0.022, 0.008], [0, 1.805, 0.048, 0.024, 0.01], [0, 1.84, -0.03, 0.026, 0.01], [0, 1.846, -0.1, 0.026, 0.01], [0, 1.81, -0.18, 0.026, 0.01], [0, 1.72, -0.232, 0.025, 0.01], [0, 1.6, -0.222, 0.018, 0.008]], V, 8),
];

export function criarMoto() {
  const g = new T.Group(), casco = new T.Group(), V = pintura('#d8322a'), JEANS = '#2f466b', BLUSA = '#18a999', PELE = '#a9714b';
  const roda = (z, larga) => {
    const raios = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, b = a + (i % 2 ? 0.35 : -0.35), s = i % 4 < 2 ? 1 : -1; return tubo([[s * 0.035, Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.004], [0, Math.cos(b) * 0.225, Math.sin(b) * 0.225, 0.004]], CROMO, 5); });
    const r = malha([peca('anel', [0.283, larga], [0, 0, 0], BORRACHA, [0, 90, 0]), torno([[0.218, -0.03], [0.236, -0.034], [0.23, 0], [0.236, 0.034], [0.218, 0.03], [0.214, 0], [0.218, -0.03]], 0, 0, 0, CROMO, 32),
      peca('cilindro', [0.045, 0.045, 0.1], [0, 0, 0], ACO, [0, 0, 90]), peca('cilindro', [0.115, 0.115, 0.008], [-0.06, 0, 0], ACO, [0, 0, 90]), peca('cilindro', [0.075, 0.075, 0.012], [-0.06, 0, 0], PRETO, [0, 0, 90]), ...raios]);
    r.position.set(0, 0.34, z);
    return r;
  };
  const paralama = (z, de, ate, r, larg, tinta) => tubo(Array.from({ length: 9 }, (_, i) => { const a = de + (ate - de) * i / 8; return [0, 0.34 + Math.sin(a) * r, z + Math.cos(a) * r, larg, 0.014]; }), tinta, 10);
  const mola = (x, a, b) => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40, w = t * 14 * Math.PI; p.push([x + Math.cos(w) * 0.026, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(w) * 0.026, 0.0065]); } return tubo(p, CROMO, 5); };
  const pecas = [
    // garfo, guidão e painel
    paralama(0.68, 0.5, 2.5, 0.372, 0.062, V), caixote([0.24, 0.035, 0.09], [0, 0.93, 0.43], PRETO, 0.012), caixote([0.24, 0.03, 0.09], [0, 1.03, 0.385], PRETO, 0.012), tubo([[0, 0.8, 0.44, 0.035], [0, 1.03, 0.36, 0.035]], PRETO),
    tubo([[-0.37, 1.09, 0.2, 0.013], [-0.25, 1.12, 0.27, 0.013], [-0.13, 1.1, 0.34, 0.013], [-0.05, 1.055, 0.375, 0.013], [0.05, 1.055, 0.375, 0.013], [0.13, 1.1, 0.34, 0.013], [0.25, 1.12, 0.27, 0.013], [0.37, 1.09, 0.2, 0.013]], CROMO, 8),
    bola([0.1, 0.1, 0.085], [0, 0.95, 0.5], PRETO), tubo([[0, 0.95, 0.52, 0.1], [0, 0.95, 0.565, 0.103], [0, 0.95, 0.575, 0.09]], CROMO, 20), bola([0.088, 0.088, 0.03], [0, 0.95, 0.568], FAROL),
    // tanque, banco e rabeta
    tubo([[0, 0.8, -0.14, 0.06, 0.05], [0, 0.85, -0.1, 0.095, 0.075], [0, 0.88, 0.04, 0.125, 0.105], [0, 0.89, 0.18, 0.15, 0.118], [0, 0.88, 0.29, 0.125, 0.095], [0, 0.86, 0.35, 0.06, 0.05]], V, 18), peca('cilindro', [0.035, 0.035, 0.02], [0, 1.0, 0.16], CROMO, [6, 0, 0]),
    tubo([[0, 0.84, -0.09, 0.06, 0.03], [0, 0.845, -0.16, 0.115, 0.045], [0, 0.85, -0.32, 0.135, 0.05], [0, 0.885, -0.5, 0.13, 0.05], [0, 0.9, -0.76, 0.1, 0.04], [0, 0.9, -0.8, 0.05, 0.02]], PRETO, 14),
    tubo([[0, 0.73, -0.12, 0.08, 0.05], [0, 0.74, -0.3, 0.125, 0.085], [0, 0.79, -0.55, 0.11, 0.07], [0, 0.84, -0.86, 0.07, 0.04], [0, 0.85, -0.9, 0.04, 0.02]], V, 14), paralama(-0.62, 1.2, 3.0, 0.385, 0.075, PRETO),
    caixote([0.16, 0.06, 0.04], [0, 0.82, -0.91], LANTERNA, 0.014), caixote([0.18, 0.13, 0.012], [0, 0.64, -1.03], ['#e9ebec', 0.5, 0], 0.004), barra([0, 0.7, -0.98], [0, 0.82, -0.88], 0.015, PRETO),
    // quadro, motor e escapamento
    tubo([[0, 0.8, 0.42, 0.024], [0, 0.55, 0.36, 0.024], [0, 0.31, 0.24, 0.024], [0, 0.28, -0.1, 0.024], [0, 0.45, -0.22, 0.024], [0, 0.78, -0.24, 0.024]], PRETO, 8),
    caixote([0.2, 0.2, 0.34], [0, 0.4, 0.02], ACO, 0.05), peca('cilindro', [0.085, 0.095, 0.05], [0.115, 0.4, -0.03], ACO, [0, 0, 90]), peca('cilindro', [0.05, 0.05, 0.012], [0.145, 0.4, -0.03], CROMO, [0, 0, 90]), peca('cilindro', [0.08, 0.09, 0.05], [-0.115, 0.4, -0.02], ACO, [0, 0, 90]),
    ...[0, 1, 2, 3, 4, 5].map(i => caixote([0.165, 0.014, 0.17], [0, 0.52 + i * 0.032, 0.13 + i * 0.011], i < 5 ? ACO : PRETO, 0.006)), caixote([0.12, 0.2, 0.12], [0, 0.6, 0.15], PRETO, 0.02), caixote([0.13, 0.05, 0.13], [0, 0.735, 0.2], ACO, 0.02),
    tubo([[0.03, 0.62, 0.25, 0.022], [0.06, 0.56, 0.33, 0.022], [0.09, 0.42, 0.33, 0.022], [0.12, 0.29, 0.22, 0.022], [0.145, 0.27, 0.0, 0.022], [0.155, 0.3, -0.2, 0.024]], CROMO, 10),
    tubo([[0.155, 0.29, -0.17, 0.028], [0.16, 0.31, -0.23, 0.046], [0.18, 0.4, -0.72, 0.054], [0.182, 0.41, -0.78, 0.045], [0.183, 0.415, -0.8, 0.028]], CROMO, 14), tubo([[0.2, 0.335, -0.3, 0.036, 0.046], [0.216, 0.385, -0.6, 0.03, 0.046]], PRETO, 10),
    // baú
    caixote([0.58, 0.44, 0.5], [0, 1.19, -0.72], ['#ffc42e', 0.45, 0], 0.045), caixote([0.62, 0.1, 0.54], [0, 1.45, -0.72], ['#f2a51f', 0.4, 0], 0.035), caixote([0.592, 0.03, 0.512], [0, 1.03, -0.72], ['#fff6df', 0.3, 0], 0.01), caixote([0.1, 0.08, 0.02], [0, 1.385, -0.985], ACO, 0.008), caixote([0.44, 0.03, 0.42], [0, 0.955, -0.72], PRETO, 0.01),
    peca('cilindro', [0.145, 0.145, 0.012], [0, 1.2, -0.973], '#fffaf0', [90, 0, 0]), ...[-1, 1].map(s => bola([0.02, 0.029, 0.008], [s * 0.05, 1.235, -0.98], '#33251a', 8)), tubo([-3, -2, -1, 0, 1, 2, 3].map(i => [i * 0.025, 1.145 + i * i * 0.0055, -0.981, 0.009]), '#33251a', 6),
  ];
  const piloto = [
    tubo([[0, 0.88, -0.27, 0.14, 0.12], [0, 0.95, -0.27, 0.165, 0.125], [0, 1.03, -0.255, 0.15, 0.11]], JEANS, 14),
    tubo([[0, 0.98, -0.265, 0.168, 0.128], [0, 1.08, -0.25, 0.15, 0.112], [0, 1.22, -0.21, 0.17, 0.12], [0, 1.34, -0.17, 0.19, 0.12], [0, 1.41, -0.145, 0.185, 0.1], [0, 1.46, -0.13, 0.12, 0.08], [0, 1.49, -0.12, 0.066, 0.064]], BLUSA, 14), tubo([[0, 1.46, -0.125, 0.056], [0, 1.58, -0.09, 0.052]], PELE), ...capacete(V),
  ];
  for (const s of [-1, 1]) pecas.push(
    tubo([[s * 0.09, 0.33, 0.68, 0.03], [s * 0.09, 0.6, 0.575, 0.03]], ACO), tubo([[s * 0.09, 0.58, 0.58, 0.036], [s * 0.09, 0.68, 0.545, 0.03], [s * 0.09, 0.78, 0.505, 0.034]], PRETO), tubo([[s * 0.09, 0.76, 0.51, 0.019], [s * 0.09, 1.05, 0.39, 0.019]], CROMO), bola([0.03, 0.03, 0.03], [s * 0.1, 0.34, 0.68], ACO, 8),
    tubo([[s * 0.08, 0.34, -0.62, 0.02, 0.026], [s * 0.08, 0.36, -0.14, 0.02, 0.026]], PRETO, 8), barra([s * 0.13, 0.42, -0.56], [s * 0.13, 0.58, -0.51], 0.017, PRETO), mola(s * 0.13, [0.44, -0.555], [0.74, -0.46]),
    tubo([[s * 0.37, 1.09, 0.2, 0.019], [s * 0.26, 1.118, 0.265, 0.019]], BORRACHA, 8), tubo([[s * 0.25, 1.115, 0.3, 0.006], [s * 0.31, 1.095, 0.295, 0.006], [s * 0.37, 1.075, 0.27, 0.005]], CROMO, 5),
    tubo([[s * 0.22, 1.12, 0.29, 0.006], [s * 0.27, 1.23, 0.3, 0.006]], PRETO, 6), bola([0.065, 0.042, 0.022], [s * 0.29, 1.25, 0.3], PRETO), bola([0.054, 0.033, 0.008], [s * 0.29, 1.25, 0.28], CROMO), bola([0.024, 0.024, 0.03], [s * 0.16, 0.92, 0.49], ['#ff9d2e', 0.2, 0], 8), bola([0.022, 0.022, 0.028], [s * 0.13, 0.8, -0.88], ['#ff9d2e', 0.2, 0], 8),
    caixote([0.02, 0.13, 0.22], [s * 0.125, 0.67, -0.2], PRETO, 0.008), barra([s * 0.08, 0.35, -0.02], [s * 0.24, 0.35, -0.02], 0.014, PRETO));
  for (const s of [-1, 1]) piloto.push(
    tubo([[s * 0.09, 0.92, -0.27, 0.09], [s * 0.15, 0.9, -0.08, 0.085], [s * 0.205, 0.87, 0.12, 0.068], [s * 0.21, 0.82, 0.17, 0.063], [s * 0.2, 0.7, 0.13, 0.06], [s * 0.195, 0.45, 0.0, 0.048]], JEANS, 12),
    tubo([[s * 0.195, 0.41, -0.09, 0.03, 0.036], [s * 0.195, 0.425, -0.04, 0.044, 0.055], [s * 0.195, 0.41, 0.03, 0.046, 0.05], [s * 0.195, 0.395, 0.12, 0.05, 0.036], [s * 0.195, 0.39, 0.175, 0.03, 0.022]], '#f4f0e6'), tubo([[s * 0.195, 0.368, -0.09, 0.034, 0.012], [s * 0.195, 0.366, 0.17, 0.04, 0.012]], '#c9402f', 8),
    tubo([[s * 0.12, 1.41, -0.145, 0.05], [s * 0.18, 1.39, -0.13, 0.06], [s * 0.265, 1.3, -0.05, 0.058], [s * 0.29, 1.255, -0.01, 0.06]], BLUSA), tubo([[s * 0.26, 1.31, -0.055, 0.044], [s * 0.325, 1.195, 0.035, 0.037], [s * 0.335, 1.165, 0.09, 0.034], [s * 0.325, 1.125, 0.18, 0.027]], PELE),
    bola([0.045, 0.034, 0.04], [s * 0.322, 1.115, 0.222], PRETO), tubo([[s * 0.28, 1.105, 0.262, 0.016], [s * 0.36, 1.085, 0.232, 0.016]], PRETO, 6));
  const rodas = [roda(0.68, 0.05), roda(-0.62, 0.057)];
  const pessoa = malha(piloto), corpo = malha(pecas);
  casco.add(corpo, pessoa, ...rodas);
  g.add(casco);
  return { objeto: g, casco, rodas, piloto: pessoa, pintar: repintar(corpo, '#d8322a') };
}

// ---- Carros ----
const LATARIA = ['#d2d4d1', '#8f979e', '#26292e', '#b3282d', '#2c5f9e', '#e9c13b', '#7b8a94', '#3f7a57'], EIXOS = [1.27, -1.25], CARROS = new Map();
let feitos = 0;

function rodasDoEixo(z, perto) { // centradas na origem quando giram
  const p = [];
  for (const s of [-1, 1]) {
    const x = s * 0.77, f = s * 0.105, L = perto ? 28 : 12;
    p.push(torno([[0.2, -0.1], [0.3, -0.105], [0.335, -0.075], [0.34, 0], [0.335, 0.075], [0.3, 0.105], [0.2, 0.1]], x, z ? 0.34 : 0, z, BORRACHA, L));
    if (!perto) { p.push(pintar(new T.CylinderGeometry(0.21, 0.21, 0.19, 10).toNonIndexed().rotateZ(Math.PI / 2).translate(x, 0.34, z), ACO)); continue; }
    p.push(torno([[0.185, -0.09], [0.205, -0.1], [0.22, -0.108], [0.222, 0.108], [0.205, 0.1], [0.185, 0.09]], x, 0, 0, CROMO, L), peca('cilindro', [0.2, 0.2, 0.1], [x, 0, 0], PRETO, [0, 0, 90]), peca('cilindro', [0.05, 0.05, 0.02], [x + f * 0.86, 0, 0], CROMO, [0, 0, 90]));
    for (let i = 0; i < 5; i++) { const a = i * 0.4 * Math.PI; p.push(tubo([[x + f * 0.75, Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.012, 0.036], [x + f * 0.8, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.012, 0.024]], ACO, 6)); }
  }
  return p;
}

function lataria(cor, alto, perto) {
  const C = pintura(cor), dy = alto ? 0.13 : 0, k = perto ? 3 : 1, por = k + 1;
  // [z, meia largura, baixo, alto] da traseira para a frente
  const casco = [[-2.05, 0.6, 0.42, 0.72], [-2.0, 0.75, 0.33, 0.9], [-1.88, 0.81, 0.28, 0.97], [-1.5, 0.85, 0.25, 0.99], [-0.6, 0.865, 0.24, 0.98], [0.4, 0.865, 0.24, 0.96], [0.95, 0.86, 0.24, 0.94], [1.35, 0.85, 0.25, 0.88], [1.7, 0.82, 0.27, 0.81], [1.92, 0.76, 0.31, 0.73], [2.02, 0.66, 0.36, 0.64], [2.05, 0.55, 0.42, 0.58]].filter((_, i) => perto || i % 2 || i === 0);
  const largura = z => { const i = Math.max(1, casco.findIndex(c => c[0] >= z)), [a, b] = [casco[i - 1], casco[i]]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); };
  const p = [casca(casco.map(([z, l, b, c]) => { const h = (c + dy - b) / 2; return contorno(l, h, Math.min(0.13, h * 0.8), k).map(([x, y]) => [x, y + b + h, z]); }), (_, j) => j >= 2 * por && j < 4 * por - 1 ? PRETO : C)];
  // cabine: [z, altura, meia largura do teto]
  const y0 = 0.93 + dy, H = alto ? 0.6 : 0.53, tras = alto ? [[-1.93, 0, 0.72], [-1.78, H - 0.03, 0.64]] : [[-1.88, 0, 0.72], [-1.42, H - 0.02, 0.64]], z1 = tras[1][0];
  const cabine = [...tras, [z1 + 0.14, H, 0.645], [-0.42, H + 0.015, 0.655], [-0.33, H + 0.015, 0.655], [0.32, H, 0.65], [1.12, 0, 0.74]];
  p.push(casca(cabine.map(([z, h, t]) => { const m = [[0.79, 0], [0.775, 0.1], [t + 0.04, 0.84], [t, 0.95], [t - 0.12, 1]].map(([x, y]) => [x, y0 + h * y, z]); return [...m, ...m.toReversed().map(([x, y, w]) => [-x, y, w])]; }), (i, j) => {
    const lado = j === 1 || j === 7, topo = j >= 3 && j <= 5, coluna = i === 1 || i === 3;
    return lado && !coluna || topo && (i === 0 || i === 5) ? VIDRO : C;
  }));
  const f = perto ? 14 : 8;
  for (const s of [-1, 1]) {
    p.push(bola([0.18, 0.082, 0.1], [s * 0.57, 0.665 + dy, 1.895], PRETO, f), bola([0.155, 0.068, 0.1], [s * 0.57, 0.68 + dy, 1.925], FAROL, f), caixote([0.24, 0.16, 0.12], [s * 0.6, 0.77 + dy, -2.0], LANTERNA, 0.03), bola([0.075, 0.065, 0.055], [s * 0.93, 1.02 + dy, 0.62], C, f));
    for (const z of EIXOS) {
      const x = s * (largura(z) + 0.004);
      p.push(pintar(new T.CircleGeometry(0.395, perto ? 28 : 12).toNonIndexed().rotateY(s * Math.PI / 2).translate(x, 0.34, z), BORRACHA));
      if (perto) p.push(pintar(new T.TorusGeometry(0.4, 0.022, 6, 24, Math.PI).toNonIndexed().rotateY(Math.PI / 2).translate(x - s * 0.006, 0.34, z), C));
    }
    if (!perto) continue;
    const linha = pts => tubo(pts.map(([z, y]) => [s * (largura(z) + 0.001), y + dy, z, 0.005]), PRETO, 5);
    p.push(linha([[0.72, 0.85], [0.74, 0.6], [0.7, 0.4]]), linha([[-0.36, 0.86], [-0.36, 0.4]]), linha([[-1.0, 0.86], [-0.96, 0.72], [-0.84, 0.6]]), linha([[0.7, 0.4], [0.2, 0.39], [-0.36, 0.39], [-0.78, 0.4]]));
    for (const z of [-0.18, -0.86]) p.push(tubo([[s * (largura(z) + 0.004), 0.79 + dy, z - 0.08, 0.008, 0.012], [s * (largura(z) + 0.024), 0.79 + dy, z - 0.05, 0.011, 0.014], [s * (largura(z) + 0.024), 0.79 + dy, z + 0.05, 0.011, 0.014], [s * (largura(z) + 0.004), 0.79 + dy, z + 0.08, 0.008, 0.012]], CROMO, 8));
    p.push(barra([s * 0.82, 1.0 + dy, 0.64], [s * 0.92, 1.01 + dy, 0.63], 0.018, PRETO), bola([0.062, 0.052, 0.012], [s * 0.93, 1.02 + dy, 0.566], CROMO, 10), bola([0.05, 0.035, 0.03], [s * 0.6, 0.42, 1.99], FAROL, 10), bola([0.045, 0.035, 0.04], [s * 0.73, 0.65 + dy, 1.85], ['#ff9d2e', 0.2, 0], 8),
      tubo([[s * 0.05, 0.96 + dy, 1.07, 0.007], [s * 0.42, 0.985 + dy, 1.05, 0.006]], PRETO, 5));
  }
  if (perto) p.push(caixote([0.72, 0.09, 0.05], [0, 0.6 + dy, 2.035], PRETO, 0.02), caixote([0.66, 0.014, 0.05], [0, 0.6 + dy, 2.045], CROMO, 0.005), caixote([0.9, 0.12, 0.06], [0, 0.4, 2.02], PRETO, 0.025), caixote([1.1, 0.12, 0.06], [0, 0.42, -2.03], PRETO, 0.025), barra([0.25, y0 + H - 0.01, z1 + 0.25], [0.25, y0 + H + 0.2, z1 + 0.02], 0.007, PRETO, 0.004));
  p.push(caixote([0.42, 0.12, 0.02], [0, 0.48, 2.06], ['#e9ebec', 0.5, 0], 0.006), caixote([0.42, 0.12, 0.02], [0, 0.62 + dy, -2.055], ['#e9ebec', 0.5, 0], 0.006));
  return p;
}

// O carro do jogador: vermelho de fábrica, com teto amarelo, para achar do alto no meio dos outros
export function criarCarroDoJogador() {
  const g = new T.Group(), casco = new T.Group(), rodas = EIXOS.map(z => { const e = malha(rodasDoEixo(0, true)); e.position.set(0, 0.34, z); return e; });
  const corpo = malha([...lataria('#d8322a', false, true), caixote([1.12, 0.05, 1.3], [0, 1.475, -0.5], ['#ffc42e', 0.45, 0], 0.02)]);
  casco.add(corpo, ...rodas);
  g.add(casco);
  return { objeto: g, casco, rodas, pintar: repintar(corpo, '#d8322a') };
}

export function criarCarro(sorte, longe = 45) {
  if (!CARROS.size) { // todos de uma vez, na abertura: montar um modelo com o jogo andando trava o quadro no celular
    CARROS.set('eixo', malha(rodasDoEixo(0, true)));
    for (const c of LATARIA) for (const a of [true, false]) CARROS.set(c + a, [malha(lataria(c, a, true)), malha([...lataria(c, a, false), ...EIXOS.flatMap(z => rodasDoEixo(z, false))])]);
  }
  const chave = LATARIA[feitos++ % LATARIA.length] + (sorte() < 0.35);
  const niveis = new T.LOD(), perto = new T.Group(), [corpo, simples] = CARROS.get(chave).map(m => m.clone());
  const eixos = EIXOS.map(z => { const e = CARROS.get('eixo').clone(); e.position.set(0, 0.34, z); return e; });
  perto.add(corpo, ...eixos);
  niveis.addLevel(perto, 0, 0.1).addLevel(simples, longe, 0.1);
  let antes;
  niveis.userData.animar = (tempo, v) => { const dt = Math.min(0.1, tempo - (antes ?? tempo)); antes = tempo; for (const e of eixos) e.rotation.x += v * dt / 0.34; };
  return niveis;
}

// Sombra de contato: escurece o chão embaixo de cada um. Uma chamada de desenho para todos.
export function criarContatos(max) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), d = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(0,0,0,.6)'); d.addColorStop(0.55, 'rgba(0,0,0,.4)'); d.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = d; x.fillRect(0, 0, 64, 64);
  const o = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }), max);
  o.frustumCulled = false; o.renderOrder = -28;
  const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), e = new T.Vector3();
  o.userData.pousar = lista => {
    lista.forEach(({ x, z, h, larg, comp }, i) => o.setMatrixAt(i, m.compose(p.set(x, 0.005, z), q.setFromAxisAngle(T.Object3D.DEFAULT_UP, h), e.set(larg, 1, comp))));
    o.count = lista.length; o.instanceMatrix.needsUpdate = true;
  };
  return o;
}

export function criarBarraca() {
  const p = [peca('caixa', [2.4, 0.9, 0.9], [0, 0.5, 0], '#c97b3d'), peca('caixa', [2.6, 0.08, 1.1], [0, 0.98, 0], '#f3e3c2')];
  for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.5]) p.push(barra([x, 0, z], [x, 2.4, z], 0.035, '#f7f3ea'));
  for (let i = 0; i < 8; i++) p.push(peca('caixa', [0.36, 0.05, 1.9], [-1.26 + i * 0.36, 2.42, 0.1], i % 2 ? '#fffaf0' : '#e4572e', [10, 0, 0]));
  for (let i = 0; i < 6; i++) p.push(peca('esfera', [0.13, 0.1, 0.13], [-0.95 + i * 0.38, 1.1, 0.15], ['#ffc914', '#f2a65a', '#e4572e'][i % 3]));
  return malha(p, fosco);
}
