// Decide o que cada fachada tem e onde: portas, janelas, portões e vitrines. Sem 3D.
const TONS = ['#f1ebdd', '#ecdcb8', '#e3c4a6', '#c5d5c8', '#b7ccd3', '#e6cbbf', '#e2dfd5', '#d5dabf', '#e0bdb0', '#cfc9d8', '#f6f4ee', '#e6d29c', '#c79c86', '#9db8ae'];
const BARRADOS = [null, '#8a5a44', '#5f6f74', '#a9745a', '#6f7f6a', '#b9b2a4', '#7d6a86'];
const TAMANHO = { porta: [0.95, 2.15, 0], janela: [1.4, 1.15, 1], portao: [2.6, 2.35, 0], vitrine: [2.7, 2.35, 0], enrolar: [2.3, 2.45, 0], varanda: [1.7, 2.2, 0] };
const FOLGA = 0.42;

const um = (l, sorte) => l[Math.floor(sorte() * l.length)];

// Sorteia de novo só as três marcas que se notam de longe, até diferir do vizinho.
export function sortearEstilo(sorte, vizinho) {
  let tom, barrado, topo;
  do { tom = um(TONS, sorte); barrado = um(BARRADOS, sorte); topo = um(['telhado', 'telhado', 'telhado', 'reta', 'degrau', 'frontao'], sorte); } while (vizinho && tom === vizinho.tom);
  return { tom, barrado, topo, moldura: um(['#f7f4ec', '#f7f4ec', '#e9e2d2', tom], sorte), modelo: Math.floor(sorte() * 4), toldo: um(['#c8402f', '#2f6f78', '#3f7d3c', '#e0a030', '#2f5aa0'], sorte) };
}

// Aberturas de um andar, da esquerda para a direita de quem olha da rua: { tipo, modelo, x, y, l, a }.
export function planejarAndar(largura, tipo, estilo, sorte) {
  const quer = tipo === 'loja' ? ['vitrine', 'enrolar', 'vitrine', 'porta', 'vitrine'] : tipo === 'casa' ? ['porta', 'janela', sorte() < 0.55 ? 'portao' : 'janela', 'janela', 'janela'] : [tipo === 'andar' && sorte() < 0.4 ? 'varanda' : 'janela', 'janela', 'janela', 'janela'];
  const cabem = [];
  let usado = FOLGA;
  for (const t of quer) if (usado + TAMANHO[t][0] + FOLGA <= largura) { cabem.push(t); usado += TAMANHO[t][0] + FOLGA; }
  for (let i = cabem.length - 1; i > 0; i--) { const k = Math.floor(sorte() * (i + 1)); [cabem[i], cabem[k]] = [cabem[k], cabem[i]]; }
  const vao = (largura - cabem.reduce((s, t) => s + TAMANHO[t][0], 0)) / (cabem.length + 1);
  let x = 0;
  return cabem.map(t => { const [l, a, y] = TAMANHO[t]; x += vao; const o = { tipo: t, modelo: t === 'janela' || t === 'varanda' ? estilo.modelo : Math.floor(sorte() * 4), x, y, l, a }; x += l; return o; });
}
