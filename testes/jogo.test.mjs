import test from 'node:test';
import assert from 'node:assert/strict';
import { criarMalha, caminhosAte, noMaisPerto, trajeto } from '../src/rotas.js';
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
