import test from 'node:test';
import assert from 'node:assert/strict';
import { criarMalha, caminhosAte, caminhosDe, idaEVolta, noMaisPerto, pistas, rumoCerto, trajeto } from '../src/rotas.js';
import { estrelas, escolherLugar, sorteio } from '../src/entrega.js';
import { sortearEstilo, planejarAndar } from '../src/fachadas.js';
import { casca, tubo, contorno } from '../src/formas.js';
import { Terreno, criarTerreno, preencherLotes, SOLIDO, RUA, AGUA } from '../src/terreno.js';

const rua = (p, extra) => ({ c: 'residential', l: 7, m: 0, p, ...extra });

test('trajeto escolhe o caminho mais curto e ignora rua solta', () => {
  const nos = criarMalha([rua([0, 0, 100, 0]), rua([100, 0, 100, 50]), rua([0, 0, 0, 300, 100, 300, 100, 50]), rua([500, 500, 510, 500])]);
  assert.ok(nos.every(n => n.x <= 100), 'rua sem ligação fica de fora');
  const destino = noMaisPerto(nos, 100, 50), campo = caminhosAte(nos, destino);
  assert.equal(Math.round(campo.dist[noMaisPerto(nos, 0, 0)]), 150);
  assert.deepEqual(trajeto(nos, campo, 0, 0).at(-1), [100, 50]);
});

test('caminho respeita a mão única, na ida e na volta', () => {
  // Quarteirão de mão única: A(0,0) → B(100,0) → C(100,100) → D(0,100) → A, e uma saída de mão única em B
  const nos = criarMalha([rua([0, 0, 100, 0, 100, 100, 0, 100, 0, 0], { m: 1 }), rua([100, 0, 200, 0], { m: 1 })]);
  const [A, B, saida] = [[0, 0], [100, 0], [200, 0]].map(p => noMaisPerto(nos, ...p));
  assert.equal(Math.round(caminhosAte(nos, B).dist[A]), 100);
  assert.equal(Math.round(caminhosAte(nos, A).dist[B]), 300);
  assert.equal(Math.round(caminhosDe(nos, B).dist[A]), 300);
  assert.deepEqual([A, B, saida].map(n => idaEVolta(nos).has(n)), [true, true, false]);
  // Quem passou do destino dá a volta, em vez de voltar de ré pela contramão
  const rota = trajeto(nos, caminhosAte(nos, noMaisPerto(nos, 40, 0)), 60, 1);
  assert.deepEqual(rota[0], [60, 0]);
  assert.ok(rota.some(p => p[1] === 100) && rota.at(-1)[0] === 40);
  // Sem saída na mão certa, ainda mostra um caminho
  assert.deepEqual(trajeto(nos, caminhosAte(nos, A), 190, 0).at(-1), [0, 0]);
});

test('contramão só vale em rua de mão única', () => {
  const nos = criarMalha([rua([0, 0, 100, 0], { m: 1 }), rua([100, 0, 100, 100])]), leste = Math.PI / 2;
  assert.equal(rumoCerto(nos, 50, 1, leste), null);
  assert.ok(Math.abs(rumoCerto(nos, 50, 1, -leste) - leste) < 1e-9);
  assert.equal(rumoCerto(nos, 50, 1, 0), null, 'atravessar a rua não é contramão');
  assert.equal(rumoCerto(nos, 100, 60, Math.PI), null);
  assert.equal(rumoCerto(nos, 50, 20, -leste), null, 'fora da rua não conta');
});

test('faixas: mão dupla anda pela direita, mão única usa a largura toda menos a de estacionar', () => {
  assert.deepEqual(pistas(rua([], { l: 8 })), { n: 2, larg: 4, mao: [2] });
  assert.equal(pistas(rua([], { l: 13.6 })).mao.length, 2);
  const unica = pistas(rua([], { l: 12, m: 1 }));
  assert.deepEqual([unica.n, unica.mao], [4, [-1.5, 1.5, 4.5]]);
});

test('via só de pedestre não entra na malha', () => {
  assert.equal(criarMalha([rua([0, 0, 10, 0]), rua([10, 0, 90, 0], { c: 'footway' })]).length, 2);
});

test('nota nunca é menor que 1 estrela', () => {
  assert.equal(estrelas(20, 300), 3);
  assert.equal(estrelas(100, 300), 2);
  assert.equal(estrelas(99999, 300), 1);
});

test('lugar sorteado respeita a distância, com saída quando não há nenhum', () => {
  const lugares = [{ no: 0 }, { no: 1 }, { no: 2 }];
  assert.equal(escolherLugar(lugares, [10, 300, 5000], () => 0.5).no, 1);
  assert.equal(escolherLugar(lugares, [10, 170, 5000], () => 0.5).no, 1);
});

test('lotes inventados não invadem rua, água nem prédio real', () => {
  const mapa = { ruas: [rua([-90, 0, 90, 0]), rua([0, -90, 0, 90])], verde: [], agua: [[20, 10, 60, 10, 60, 60, 20, 60]],
    predios: [{ p: [-40, 6, -20, 6, -20, 30, -40, 30] }] };
  const antes = criarTerreno(mapa, 100), depois = criarTerreno(mapa, 100);
  const casas = preencherLotes(mapa, depois, sorteio(1));
  assert.ok(casas.length > 10);
  const so = new Terreno(100);
  for (const c of casas) so.poligono(c.p, SOLIDO);
  so.cel.forEach((v, i) => { if (v) assert.equal(antes.cel[i] & (RUA | AGUA | SOLIDO), 0); });
});

test('peças lisas têm a face virada para fora', () => {
  const caixote = casca([-1, 1].map(z => contorno(1, 0.5, 0.2).map(([x, y]) => [x, y, z])), '#fff');
  for (const g of [tubo([[0, 0, 0, 0.5], [0, 1, 0, 0.5], [0, 2, 0, 0.5, 0.2]], '#fff'), tubo([[0, 0, -1, 0.3], [0, 0, 1, 0.3]], '#fff'), tubo([[-1, 0, 0, 0.3], [1, 0, 0, 0.3]], '#fff'), caixote]) {
    g.computeBoundingBox();
    const meio = g.boundingBox.getCenter(g.boundingBox.min.clone()), { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++) assert.ok((p.getX(i) - meio.x) * n.getX(i) + (p.getY(i) - meio.y) * n.getY(i) + (p.getZ(i) - meio.z) * n.getZ(i) > 0);
  }
});

test('fachadas: aberturas cabem na parede sem se sobrepor, e vizinhos têm cores diferentes', () => {
  const sorte = sorteio(3);
  let vizinho;
  for (let i = 0; i < 600; i++) {
    const estilo = sortearEstilo(sorte, vizinho), largura = 3.2 + sorte() * 8, tipo = ['casa', 'loja', 'andar'][i % 3], vaos = planejarAndar(largura, tipo, estilo, sorte);
    assert.notEqual(estilo.tom, vizinho?.tom);
    vizinho = estilo;
    let fim = 0;
    for (const o of vaos) { assert.ok(o.x >= fim + 0.2 && o.y + o.a <= 2.6); fim = o.x + o.l; }
    assert.ok(vaos.length > 0 && fim <= largura - 0.2);
    if (tipo === 'casa') assert.ok(vaos.some(o => o.tipo === 'porta'));
  }
});
