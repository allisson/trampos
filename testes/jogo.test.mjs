import test from 'node:test';
import assert from 'node:assert/strict';
import { criarMalha, caminhosAte, caminhosDe, idaEVolta, noMaisPerto, pistas, rumoCerto, trajeto, caminhosAPe, ateAPorta } from '../src/rotas.js';
import { encostar, podeDescer, podeSubir, desembarque, chegou, voltaAoVeiculo, caminhoLivre, parouPerto } from '../src/pessoa.js';
import { criarTransito, corDoSinal, velocidade, fluxo } from '../src/transito.js';
import { estrelas, escolherLugar, sorteio } from '../src/entrega.js';
import { PERTO, criarConversa, tempoDeLer } from '../src/curiosidades.js';
import { TRABALHOS, criarCelular, levas, podeAbrir, sortearCorrida, sortearEntrega } from '../src/ofertas.js';
import { CORES, comprar, gorjeta, lerProgresso, pagamento, progressoInicial, velocidadeMaxima } from '../src/ganhos.js';
import { VEICULOS, ajeitar, batida, cabe, raspar } from '../src/veiculos.js';
import { sortearEstilo, planejarAndar } from '../src/fachadas.js';
import { abrirLzw, alturaPelaSombra, utm, telhadoDe, chaoDe, sombraDe, acharConstrucoes } from '../ferramentas/cbers.mjs';
import { FORMAS, casca, tubo, contorno } from '../src/formas.js';
import { abrir, especieDe, faixa, fileira } from '../ferramentas/plantas-e-muros.mjs';
import { Terreno, canteiros, pisoDaBeira, criarTerreno, preencherLotes, chaoAberto, criarVagas, prediosDe, livre, dentro, TELHADOS, SOLIDO, RUA, AGUA, PATIO, semMarco } from '../src/terreno.js';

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

// Avenida leste-oeste e rua norte-sul que se cruzam em (0, 0). Cada carro começa com a rota já escolhida pelo sorteio.
const cruzamento = extra => {
  const mapa = { ruas: [rua([-300, 0, 0, 0, 300, 0], { c: 'primary', l: 10 }), rua([0, -300, 0, 0, 0, 300], { c: 'tertiary', l: 8 })], ...extra }, nos = criarMalha(mapa.ruas);
  return { nos, transito: criarTransito(nos, mapa, sorteio(7)) };
};
const LONGE = { x: 1e5, z: 1e5, h: 0, v: 0 };
function simular({ transito }, segundos, aCada) {
  const sorte = sorteio(9), carros = Array.from({ length: 14 }, () => ({ faixa: sorte(), ritmo: 0.9 + sorte() * 0.2, fora: true, x: 1e6 }));
  for (let k = 0; k < segundos * 20; k++) for (const a of carros) {
    if (a.fora) { transito.nascer(a, carros, { ...LONGE, x: 0, z: 0 }); continue; }
    const { x, z } = a, p = a.vias[0].parada;
    transito.andar(a, 0.05, k / 20, carros, LONGE);
    if (!a.fora) aCada(a, p, p && [[x, z], [a.x, a.z]].map(q => (q[0] - p.x) * p.cx + (q[1] - p.z) * p.cz), k / 20);
  }
}

test('semáforo: as ruas que se cruzam nunca abrem juntas, e os carros param no vermelho sem travar', () => {
  const c = cruzamento({ sinais: [{ t: 'semaforo', p: [0, 0] }] }), { paradas } = c.transito;
  assert.deepEqual(paradas.map(p => p.tipo), Array(4).fill('semaforo'));
  for (let t = 0; t < 60; t += 0.25) assert.ok(new Set(paradas.filter(p => corDoSinal(p, t) !== 'vermelho').map(p => p.fase)).size < 2);
  let passaram = 0;
  const parado = new Map();
  simular(c, 300, (a, p, s, t) => {
    // a frente do carro fica 2,6 m adiante do meio dele
    if (p && s[0] < -1.6 && s[1] >= -1.6) { passaram++; assert.notEqual([0, 0.5].map(d => corDoSinal(p, t - d)).join(), 'vermelho,vermelho', `furou o sinal em ${t} s`); }
    parado.set(a, a.v < 0.3 ? (parado.get(a) ?? 0) + 0.05 : 0);
    assert.ok(parado.get(a) < 40, 'carro travado');
  });
  assert.ok(passaram > 40, `só ${passaram} passaram`);
});

test('preferência: a rua menor espera, a placa de pare vale para a chegada dela, e a rotatória tem a vez', () => {
  const tipos = c => c.transito.paradas.map(p => [p.tipo, p.rua.c]).sort();
  assert.deepEqual(tipos(cruzamento()), [['cede', 'tertiary'], ['cede', 'tertiary']]);
  const pare = cruzamento({ sinais: [{ t: 'pare', p: [0, -20] }] });
  assert.deepEqual(tipos(pare), [['cede', 'tertiary'], ['pare', 'tertiary']]);
  let passaram = 0;
  const minima = new Map();
  simular(pare, 300, (a, p, s) => {
    if (p?.tipo !== 'pare') return minima.delete(a);
    minima.set(a, Math.min(minima.get(a) ?? 99, a.v));
    if (s[0] < 0 && s[1] >= 0) { passaram++; assert.ok(minima.get(a) < 0.4, 'não parou na placa'); }
  });
  assert.ok(passaram >= 3, `só ${passaram} passaram`); // quase todos seguem na avenida
  const anel = Array.from({ length: 13 }, (_, i) => [Math.cos(i * Math.PI / 6) * 25, -Math.sin(i * Math.PI / 6) * 25]).flat(), mapa = { ruas: [rua(anel, { r: 1, m: 1 }), rua([25, 0, 200, 0], { c: 'primary' })] };
  assert.deepEqual(criarTransito(criarMalha(mapa.ruas), mapa).paradas.map(p => [p.tipo, p.rua.c]), [['cede', 'primary']]);
});

test('carros respeitam conversão proibida, e avenida tem mais movimento e velocidade que rua de bairro', () => {
  const { nos, transito } = cruzamento({ proibidas: [{ p: [-300, 0, 0, 0, 0, 300] }, { so: 1, p: [0, -300, 0, 0, 0, 300] }] }), no = (x, z) => noMaisPerto(nos, x, z);
  const pode = (de, para) => transito.podeVirar(no(...de), no(0, 0), no(...para));
  assert.deepEqual([pode([-20, 0], [0, 20]), pode([-20, 0], [20, 0]), pode([0, -20], [0, 20]), pode([0, -20], [20, 0]), pode([20, 0], [0, 20])], [false, true, true, false, true]);
  assert.ok(fluxo({ c: 'primary' }) > 5 * fluxo({ c: 'residential' }) && velocidade({ c: 'primary' }) > velocidade({ c: 'residential' }));
  assert.ok(velocidade({ c: 'primary', v: 30 }) < velocidade({ c: 'primary' }) && velocidade({ c: 'trunk', v: 110 }) < 15);
});

test('via só de pedestre não entra na malha', () => {
  assert.equal(criarMalha([rua([0, 0, 10, 0]), rua([10, 0, 90, 0], { c: 'footway' })]).length, 2);
});

test('nota nunca é menor que 1 estrela', () => {
  assert.equal(estrelas(20, 300, 20), 3);
  assert.equal(estrelas(100, 300, 20), 2);
  assert.equal(estrelas(99999, 300, 20), 1);
  assert.deepEqual([20, 8].map(parada => estrelas(80, 300, parada)), [3, 2], 'a corrida tem menos tempo parado');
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

test('chão aberto: o mato do satélite fica, o uso do lugar cobre o resto, e a obra vale mais que os dois', () => {
  const quadrado = (x, z, l) => [x, z, x + l, z, x + l, z + l, x, z + l], chao = { lado: 10, linhas: ['0100', '0000', '0000', '0002'] };
  const patios = [{ t: 'cimento', p: quadrado(-20, -20, 20) }, { t: 'terra', p: quadrado(10, 10, 10) }, { t: 'vagas', p: quadrado(0, 0, 10) }];
  assert.deepEqual(chaoAberto({ chao, patios }, 20).linhas.map(l => l.join('')), ['3100', '3300', '0000', '0004']);
  assert.deepEqual(chaoAberto({}, 20).linhas.flat().join(''), '0'.repeat(16));
  const t = criarTerreno({ ruas: [], predios: [], agua: [], verde: [], chao }, 20);
  assert.deepEqual([t.chaoEm(-5, -15), t.chaoEm(15, 15), t.chaoEm(99, 0)], ['1', '2', '0']);
});

test('foto do satélite: cai no lugar certo, separa telhados e chão, e não apaga a mata', () => {
  const [e, n] = utm(-7.22536, -35.88059, 25); // conferido com a biblioteca PROJ
  assert.ok(Math.abs(e - 181860.279) < 0.01 && Math.abs(n - 9200331.761) < 0.01);
  // [cinza, azul, verde, vermelho, infravermelho]
  assert.deepEqual([[250, 100, 130, 250, 270], [220, 100, 110, 140, 150], [400, 200, 220, 260, 260], [120, 80, 90, 110, 120], [60, 80, 90, 200, 210], [200, 100, 130, 140, 400]].map(telhadoDe), ['1', '2', '3', '4', '0', '0']);
  assert.deepEqual([[200, 100, 130, 140, 400], [220, 100, 110, 140, 150], [230, 100, 130, 190, 220], [60, 100, 110, 140, 150], [250, 100, 130, 250, 270]].map(chaoDe), ['1', '3', '4', '0', '0']);
  assert.deepEqual(chaoAberto({ chao: { lado: 10, linhas: ['21', '02'] }, foto: { lado: 10, chao: ['14', '30'] } }, 10).linhas.map(l => l.join('')), ['24', '32']);
});

test('vagas do estacionamento ficam dentro dele, viradas para dentro, sem se sobrepor nem tapar a rua', () => {
  for (const p of [[-20, 10, 20, 10, 20, 40, -20, 40], [-20, 40, 20, 40, 20, 10, -20, 10]]) { // nos dois sentidos do contorno
    const mapa = { ruas: [rua([0, -50, 0, 50]), rua([10, 0, 10, 40], { c: 'service', l: 4.5, e: 1 })], predios: [], agua: [], verde: [], patios: [{ t: 'vagas', p }] }, t = criarTerreno(mapa, 60), vagas = criarVagas(mapa, t);
    assert.ok(vagas.length > 15, `só ${vagas.length}`);
    assert.ok(vagas.some(v => Math.abs(v.x - 10) < 6 && Math.abs(Math.sin(v.h)) > 0.9), 'nenhuma no corredor');
    for (const v of vagas) {
      assert.equal(t.em(v.x, v.z), PATIO);
      assert.equal(t.em(v.x + Math.sin(v.h) * 4.8, v.z + Math.cos(v.h) * 4.8) & ~RUA, PATIO);
      assert.ok(vagas.every(o => o === v || Math.hypot(o.x - v.x, o.z - v.z) > 2.5));
    }
  }
});

test('a foto antiga do INPE, em LZW, abre igual', () => {
  // Recomeço, A, B, AB (258), ABA (260, usado antes de existir na tabela), BA (259), ABAB (261), fim
  const bits = [256, 65, 66, 258, 260, 259, 261, 257].map(c => c.toString(2).padStart(9, '0')).join('');
  assert.equal(abrirLzw(Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2))), 13).toString(), 'ABABABABAABAB');
});

test('a sombra na foto dá a altura da torre, e casa baixa não vira torre', () => {
  const sol = [-0.8, -0.6, 2], torre = [0, 0, 20, 0, 20, 20, 0, 20], ate = m => (x, z) => { for (let d = 0; d <= m; d += 0.5) if (dentro(torre, x + 0.8 * d, z + 0.6 * d)) return [40]; return [160]; };
  for (const p of [torre, [0, 20, 20, 20, 20, 0, 0, 0]]) { // nos dois sentidos do contorno
    assert.ok(Math.abs(alturaPelaSombra(p, ate(24), sol, 100) - 60) < 6); // 24 m de sombra × 2 × 1,25
    assert.equal(alturaPelaSombra(p, ate(3), sol, 100), 0);
  }
});

test('a foto só vira construção quando a mancha clara faz sombra, e o contorno não entra na rua', () => {
  const claro = [400, 100, 110, 140, 150], chao = [160, 100, 110, 140, 150], breu = [40, 100, 110, 140, 150], cabe = (x, z, x0, z0, x1, z1) => x > x0 && x < x1 && z > z0 && z < z1;
  const galpao = [10, -20, 40, 0], patio = [-40, 20, -10, 40]; // o sol vem do nordeste: a sombra cai a oeste e ao sul
  const ver = (x, z) => cabe(x, z, ...galpao) || cabe(x, z, ...patio) ? claro : cabe(x + 0.81 * 9, z - 0.58 * 9, ...galpao) || cabe(x + 0.81 * 4, z - 0.58 * 4, ...galpao) ? breu : chao;
  const sol = sombraDe('2025-04-18T12:43:14Z', -7.225, -35.881); // a direção foi medida na foto antes de existir a conta
  [-0.81, 0.58, 1.68].forEach((v, i) => assert.ok(Math.abs(sol[i] - v) < 0.02, `${sol}`));
  assert.ok(sombraDe('2023-01-07T13:03:00Z', -7.12, -34.85)[1] < -0.5); // no verão o sol passa ao sul, e a sombra cai ao norte
  const terreno = criarTerreno({ ruas: [], predios: [], agua: [], verde: [] }, 60), l = acharConstrucoes(ver, terreno, 60, sol);
  assert.equal(l.length, 1);
  const lado = k => l[0].p.filter((_, i) => i % 2 === k), limites = [Math.min(...lado(0)), Math.min(...lado(1)), Math.max(...lado(0)), Math.max(...lado(1))];
  limites.forEach((v, i) => assert.ok(Math.abs(v - galpao[i]) < 1.6, `${limites}`));
  assert.ok(l[0].c === '3' && l[0].h > 10 && l[0].h < 25, `altura ${l[0].h}`);
  terreno.linha([8, 1, 42, 1], 2, RUA); // rua encostada, que come a beira do galpão
  const [comRua] = acharConstrucoes(ver, terreno, 60, sol);
  for (let i = 0; i <= 50; i++) for (let k = 0; k <= 50; k++) { const [x, z] = [0, 1].map(e => comRua.p[e] + (comRua.p[2 + e] - comRua.p[e]) * i / 50 + (comRua.p[6 + e] - comRua.p[e]) * k / 50); assert.ok(!(terreno.em(x, z) & RUA)); }
});

test('os prédios juntam o mapa e a foto, e a cor do mapa vale mais', () => {
  const l = prediosDe({ predios: [{ p: [], topo: '#123456' }, { p: [] }], foto: { predios: '12', achados: [{ p: [1], c: '1', h: 12 }] } });
  assert.deepEqual(l.map(p => p.topo), ['#123456', TELHADOS[2], TELHADOS[1]]);
  assert.equal(prediosDe({ predios: [{ p: [] }] }).length, 1);
  const torres = prediosDe({ predios: [{ p: [], h: 6 }, { p: [], h: 40 }, { p: [] }], casas: [{ p: [7] }], foto: { predios: '000', casas: '2', achados: [], alturas: { predios: { 0: 50, 1: 45 }, casas: { 0: 30 } } } });
  assert.deepEqual(torres.map(p => p.h), [50, 40, undefined, 30]); // a sombra corrige o que o mapa traz baixo e transforma casa em torre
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

test('desce só parado, encosta fora da rua e sobe só no próprio veículo', () => {
  const ruas = [rua([-100, 0, 100, 0])], mapa = { ruas, predios: [], verde: [], agua: [] }, nos = criarMalha(ruas), t = criarTerreno(mapa, 120), eu = { x: 3, z: 1.6, h: -Math.PI / 2, v: 0 };
  const vaga = encostar(nos, t, eu);
  assert.ok(Math.abs(Math.abs(vaga.z) - 3.9) < 1e-6 && Math.abs(vaga.x - 3) < 1e-6, 'encosta ao lado de onde parou');
  assert.ok(podeDescer(eu, vaga) && !podeDescer({ ...eu, v: 3 }, vaga) && !podeDescer({ ...eu, pe: true }, vaga) && !podeDescer(eu, null));
  const p = { ...desembarque(t, vaga), pe: true };
  assert.ok(Math.abs(p.z) > 4 && podeSubir(p, vaga), 'pisa na calçada, ao lado do veículo');
  assert.ok(!podeSubir({ x: 30, z: 5, pe: true }, vaga), 'longe do próprio veículo não há onde subir, mesmo ao lado de outro');
  assert.ok(Math.hypot(encostar(nos, t, eu, [vaga]).x - vaga.x, encostar(nos, t, eu, [vaga]).z - vaga.z) > 1.8, 'não encosta em cima de quem espera');
  // Prédio, água ou carro dos dois lados: não há onde descer
  for (const z of [4, -4]) t.poligono([-100, z - 0.6, 100, z - 0.6, 100, z + 0.6, -100, z + 0.6], AGUA);
  assert.equal(encostar(nos, t, eu), null);
});

test('jogador nunca pisa em prédio, água ou carro ao descer', () => {
  const t = new Terreno(20), v = { x: 0, z: 0, h: 0 };
  t.poligono([0.6, -5, 5, -5, 5, 5, 0.6, 5], SOLIDO);
  const p = desembarque(t, v, [{ x: -3.1, z: 0 }]);
  assert.ok(livre(t, p.x, p.z, 0.35) && Math.hypot(p.x + 3.1, p.z) > 2.2);
  assert.ok(!caminhoLivre(t, { x: 0, z: 0 }, { x: 4, z: 0 }) && caminhoLivre(t, { x: 0, z: 0 }, { x: 0, z: 9 }));
});

test('só a pé se pega e se entrega, e quem está longe volta ao veículo', () => {
  const l = { x: 0, z: 0 };
  assert.ok(chegou({ x: 1, z: 1, pe: true }, l) && !chegou({ x: 1, z: 1 }, l) && !chegou({ x: 9, z: 0, pe: true }, l));
  assert.ok(voltaAoVeiculo({ x: 200, z: 0, pe: true }, l, { x: 205, z: 0 }));
  assert.ok(!voltaAoVeiculo({ x: 30, z: 0, pe: true }, l, { x: 35, z: 0 }) && !voltaAoVeiculo({ x: 200, z: 0 }, l, { x: 205, z: 0 }));
});

test('a pé o caminho ignora a mão, e as setas acabam na porta', () => {
  const nos = criarMalha([rua([0, 0, 100, 0], { m: 1 }), rua([100, 0, 100, 200, 0, 200, 0, 0], { m: 1 })]), destino = noMaisPerto(nos, 0, 0);
  const metros = r => r.reduce((s, p, i) => i ? s + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0, 0);
  assert.ok(metros(trajeto(nos, caminhosAPe(nos, destino), 60, 0)) < 61 && metros(trajeto(nos, caminhosAte(nos, destino), 60, 0)) > 400);
  assert.deepEqual(ateAPorta([[0, 0], [40, 0], [60, 0]], { x: 50, z: 6 }), [[0, 0], [40, 0], [50, 0], [50, 6]]);
});

test('carros param para o jogador a pé na rua, e não por causa de quem está na calçada', () => {
  const nos = criarMalha([rua([-300, 0, 300, 0], { c: 'primary' })]), sorte = sorteio(3), t = criarTransito(nos, {}, sorte);
  const rodar = eu => {
    const a = { faixa: 0.5, ritmo: 1 };
    while (a.fora !== false || a.x > -60 && a.x < 60) t.nascer(a, [], eu);
    const lado = Math.sign(a.x), ida = -Math.sign(Math.sin(a.h)) === lado;
    let menor = Infinity, passou = false;
    for (let i = 0; i < 60 * 30 && !a.fora && !passou; i++) { t.andar(a, 1 / 60, i / 60, [a], eu); menor = Math.min(menor, Math.hypot(a.x - eu.x, a.z - eu.z)); passou = Math.sign(a.x) !== lado; }
    return { ida, menor, passou, faixa: a.z };
  };
  for (const z of [-3, -1.6, 0, 1.6, 3]) for (let i = 0; i < 6; i++) {
    const r = rodar({ x: 0, z, h: 0, v: 0, pe: true });
    if (r.ida && Math.abs(r.faixa - z) < 2.2) assert.ok(!r.passou && r.menor > 2.5, `não parou: ${JSON.stringify({ z, ...r })}`);
  }
  let passaram = 0;
  for (let i = 0; i < 12; i++) passaram += rodar({ x: 0, z: 5, h: 0, v: 0, pe: true }).passou;
  assert.ok(passaram >= 3, 'a rua travou com o jogador na calçada');
});

test('celular: uma oferta por vez, diferente da anterior, e nenhuma com trabalho em andamento', () => {
  const malha = criarMalha([rua([0, 0, 900, 0])]), em = x => ({ no: noMaisPerto(malha, x, 0), x, z: 6 }), lugares = { buscar: [em(200), em(700)], entregar: [0, 100, 300, 450, 600, 800].map(em) };
  const comidas = ['a', 'b', 'c'], clientes = ['Ana', 'Biu'], eu = { x: 0, z: 0 }, sorte = sorteio(5);
  const fone = criarCelular(anterior => sortearEntrega({ malha, lugares, comidas, clientes, eu, anterior, aleatorio: sorte }));
  assert.equal(fone.aceitar(), null, 'nada a aceitar antes de tocar');
  let antes = fone.tocar();
  assert.equal(fone.tocar(), antes, 'tocar de novo não troca a oferta');
  for (let i = 0; i < 50; i++) {
    const o = fone.outra();
    assert.ok(o.app === 'entregas' && o.destino !== antes.destino && o.comida !== antes.comida && o.cliente !== antes.cliente);
    assert.ok(o.metros >= 180 && o.metros <= 520 && Math.abs(o.metros - Math.abs(malha[o.destino.no].x - malha[o.origem.no].x)) < 1);
    antes = o;
  }
  assert.equal(fone.aceitar(), antes);
  assert.deepEqual([fone.tocar(), fone.outra(), fone.trabalho], [null, null, antes], 'com trabalho em andamento não chega oferta');
  fone.concluir();
  assert.ok(fone.tocar());
  assert.deepEqual([{ v: 0 }, { v: 8 }, { v: 3, pe: true }].map(podeAbrir), [true, false, true]);
});

test('o trabalho escolhido define o veículo, e cada veículo tem todos os dados', () => {
  assert.deepEqual(Object.values(TRABALHOS).map(t => t.veiculo), ['moto', 'carro']);
  assert.ok(Object.values(TRABALHOS).every(t => VEICULOS[t.veiculo] && t.parada > 0));
  assert.deepEqual(Object.keys(VEICULOS.moto), Object.keys(VEICULOS.carro));
  for (const V of Object.values(VEICULOS)) for (const [k, v] of Object.entries(V)) assert.ok(typeof v === 'string' ? v : [v].flat().every(q => typeof q === 'object' || Number.isFinite(q)), k);
});

test('a colisão conta o comprimento do carro, e encostado na parede ele ainda vira', () => {
  const t = new Terreno(30), { moto, carro } = VEICULOS;
  t.poligono([-20, 2, 20, 2, 20, 6, -20, 6], SOLIDO);
  assert.ok(cabe(t, moto, { x: 0, z: 0.8, h: 0 }) && !cabe(t, carro, { x: 0, z: 0.8, h: 0 }), 'de frente para a parede o bico do carro entraria nela');
  assert.ok(cabe(t, carro, { x: 0, z: 0.8, h: Math.PI / 2 }), 'ao lado da parede ele cabe');
  let eu = { x: 0, z: 1, h: Math.PI / 2 }, girou = 0;
  for (let i = 0; i < 60; i++) { const l = ajeitar(t, carro, { ...eu, h: eu.h + 0.05 }); if (l) { eu = l; girou += 0.05; } assert.ok(cabe(t, carro, eu)); }
  assert.ok(girou > 2.9, `só virou ${girou}`);
  let r = { x: -8, z: 1, h: Math.PI / 2 - 0.12 }; // raspa na parede, meio virado para ela, e continua andando
  for (let i = 0; i < 40; i++) { r = raspar(t, carro, r, 0.2) ?? r; assert.ok(cabe(t, carro, r)); }
  assert.ok(r.x > -1 && !raspar(t, carro, { x: 0, z: -0.15, h: 0 }, 0.2), 'de frente para a parede ele para');
  const lado = { x: 1.75, z: 0, h: Math.PI }, atras = { x: 0, z: 3.8, h: 0 }, eixo = { x: 0, z: 0, h: 0 };
  assert.ok(!batida(carro, eixo, lado) && !batida(carro, eixo, { ...atras, z: 4.3 }) && batida(carro, eixo, atras).z < 0 && batida(carro, eixo, { x: 1.2, z: 1, pe: true }));
  assert.ok(!batida(moto, eixo, { x: 0, z: 2 }) && batida(moto, eixo, { x: 1.5, z: 0 }));
});

test('corrida: o passageiro muda a cada oferta, e embarca com o carro parado perto, sem parede no meio', () => {
  const malha = criarMalha([rua([0, 0, 900, 0])]), embarcar = [0, 100, 200, 300, 450, 600, 700, 800].map(x => ({ no: noMaisPerto(malha, x, 0), x, z: 5 })), sorte = sorteio(5);
  const fone = criarCelular(anterior => sortearCorrida({ malha, lugares: { embarcar }, clientes: ['Ana', 'Biu'], eu: { x: 0, z: 0 }, anterior, aleatorio: sorte }));
  let antes = fone.tocar();
  for (let i = 0; i < 50; i++) {
    const o = fone.outra();
    assert.ok(o.app === 'corridas' && o.origem !== antes.origem && o.destino !== antes.destino && o.cliente !== antes.cliente && o.metros >= 180 && o.metros <= 520);
    antes = o;
  }
  const t = new Terreno(30), l = { x: 0, z: 7 };
  assert.ok(parouPerto(t, { x: 0, z: 0, v: 0 }, l) && !parouPerto(t, { x: 0, z: 0, v: 3 }, l) && !parouPerto(t, { x: 0, z: 0, v: 0, pe: true }, l) && !parouPerto(t, { x: 0, z: -3, v: 0 }, l));
  t.poligono([-20, 3, 20, 3, 20, 4, -20, 4], SOLIDO);
  assert.ok(!parouPerto(t, { x: 0, z: 0, v: 0 }, l), 'há um prédio entre os dois');
});

test('o carro encosta fora do caminho, e o motorista desce ao lado dele', () => {
  const ruas = [rua([-100, 0, 100, 0])], t = criarTerreno({ ruas, predios: [], verde: [], agua: [] }, 120), V = VEICULOS.carro, vaga = encostar(criarMalha(ruas), t, { x: 3, z: 1.6, h: -Math.PI / 2, v: 0 }, [{ x: 3, z: 5 }], V);
  assert.ok(cabe(t, V, vaga) && [-2, 0, 2].every(d => Math.hypot(vaga.x + Math.sin(vaga.h) * d - 3, vaga.z + Math.cos(vaga.h) * d - 5) > 1.4), 'não encosta em cima de quem espera');
  const p = { ...desembarque(t, vaga, [], V), pe: true };
  assert.ok(Math.hypot(p.x - vaga.x, p.z - vaga.z) > 0.87 + 0.35 && !(t.em(p.x, p.z) & RUA) && podeSubir(p, vaga, V));
});

test('mapa: a espécie vira tipo de árvore, a fileira vira árvores e o muro abre nos portões e nas ruas', () => {
  assert.deepEqual([{ species: 'Roystonea oleracea' }, { species: 'Tabebuia rosea' }, { species: 'Tabebuia roseoalba' }, { species: 'Mangifera indica' }, { leaf_type: 'palm' }, {}].map(especieDe), [2, 5, 6, 1, 3, 0]);
  assert.deepEqual(fileira([[0, 0], [10, 0], [10, 11]]), [[0, 0], [7, 0], [10, 4], [10, 11]]);
  const linha = [[0, 0], [40, 0], [40, 20]], pedacos = abrir(linha, [[10, 0.2, 2.5]], [{ p: [25, -10, 25, 10], l: 6 }]);
  assert.deepEqual(pedacos.map(p => p.map(q => q.map(Math.round))), [[[0, 0], [8, 0]], [[13, 0], [21, 0]], [[29, 0], [40, 0], [40, 20]]]);
  assert.deepEqual(abrir(linha, [], [{ p: [25, 5, 25, 10], l: 6 }]), [linha], 'rua que não chega ao muro não abre vão');
  const t = criarTerreno({ ruas: [], predios: [], agua: [], verde: [], muros: [{ t: 'muro', p: [-10, 0, 10, 0] }] }, 20);
  assert.ok(!livre(t, 0, 0, 0.35) && livre(t, 0, 2, 0.35) && livre(t, 12, 0, 0.35));
});

test('canteiro: só entre pistas de sentidos opostos, sem tapar canal nem rua que cruza', () => {
  const via = (p, o) => rua(p, { m: 1, c: 'primary', l: 8, ...o }), area = l => l.reduce((s, [a, b, , d]) => s + Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(d[0] - a[0], d[1] - a[1]), 0);
  const montar = (ruas, canais = []) => { const m = { ruas, canais, predios: [], agua: [], verde: [] }; return canteiros(m, criarTerreno(m, 80)); };
  const norte = via([4, 40, 4, -40]), sul = via([-10, -40, -10, 40]), l = montar([norte, sul]); // o vão vai de x = -6 a x = 0
  assert.ok(Math.abs(area(l) - 6 * 80) < 15 && l.flat().every(([x]) => x > -6.1 && x < 0.1));
  assert.equal(montar([norte, via([-10, 40, -10, -40])]).length, 0, 'mesmo sentido');
  assert.equal(montar([norte, via([-40, -40, -40, 40])]).length, 0, 'longe demais');
  assert.equal(montar([via([-10, 40, -10, -40]), via([4, -40, 4, 40])]).length, 0, 'a outra pista fica à direita');
  assert.ok(area(montar([norte, sul, rua([-30, 0, 30, 0])])) < 6 * 80 - 20, 'a rua que cruza passa');
  assert.equal(montar([norte, sul], [faixa([[-3, -40], [-3, 40]], 5).flat()]).length, 0, 'canal no meio');
  assert.deepEqual(faixa([[0, 0], [10, 0]], 4).map(p => p.map(v => v + 0)), [[0, 2], [10, 2], [10, -2], [0, -2]]);
});

test('o pagamento conta os 100 m completos, e a gorjeta vem das estrelas', () => {
  assert.equal(pagamento('entregas', 350) + gorjeta(3), 11); // o exemplo da spec
  assert.equal(pagamento('corridas', 350) + gorjeta(1), 15);
  assert.deepEqual([99.9, 100, 399.9].map(m => pagamento('entregas', m)), [5, 6, 8]);
});

test('Espaço: uma retirada e dois destinos, o mais perto primeiro, cada um com o próprio pagamento e 3 estrelas num passeio normal', () => {
  const malha = criarMalha([rua([0, 0, 1400, 0])]), em = x => ({ no: noMaisPerto(malha, x, 0), x, z: 6 }), pontos = Array.from({ length: 29 }, (_, i) => em(i * 50)), clientes = ['Ana', 'Biu', 'Caio', 'Dora'], sorte = sorteio(9);
  const lugares = { buscar: [em(600), em(700)], entregar: pontos, embarcar: pontos }, dados = { malha, lugares, comidas: ['a', 'b', 'c'], clientes, eu: { x: 300, z: 0 }, aleatorio: sorte }, x = l => malha[l.no].x;
  for (const [sortear, app] of [[sortearEntrega, 'entregas'], [sortearCorrida, 'corridas']]) {
    assert.equal(levas(sortear({ ...dados, espaco: false })).length, 1, 'sem Espaço continua um destino só');
    let anterior = null, voltou = false;
    for (let i = 0; i < 60; i++) {
      const o = sortear({ ...dados, anterior, espaco: true }), [a, b] = levas(o), de = x(o.origem);
      assert.ok(b && o.app === app && a.destino.no !== b.destino.no && a.cliente !== b.cliente && (app === 'corridas' || a.comida !== b.comida));
      assert.ok(a.metros <= b.metros && [a, b].every(l => l.metros >= 180 && l.metros <= 520 && Math.abs(l.metros - Math.abs(x(l.destino) - de)) < 1));
      assert.ok(Math.abs(a.percurso - a.metros) < 1 && Math.abs(b.percurso - a.metros - Math.abs(x(b.destino) - x(a.destino))) < 1, 'o segundo conta o caminho pelo primeiro');
      assert.ok(b.percurso - a.percurso >= 80 && b.percurso - a.percurso <= 520, 'os destinos não ficam colados nem longe');
      if (b.percurso > b.metros + 200) voltou = true;
      const { parada } = TRABALHOS[app], gasto = b.percurso / 6.5 + parada * 2;
      assert.equal(estrelas(gasto, b.percurso, parada * 2), 3);
      assert.ok(levas(anterior).every(l => l.destino !== a.destino && l.destino !== b.destino && l.cliente !== a.cliente && l.cliente !== b.cliente), 'Ver outra muda os dois');
      anterior = o;
    }
    assert.ok(voltou, 'algum sorteio tem destinos em lados opostos');
  }
  const p = { ...progressoInicial(), dinheiro: 60 };
  assert.ok(comprar(p, 'moto', 'espaco') && !comprar(p, 'moto', 'espaco') && p.dinheiro === 0 && p.veiculos.moto.espaco && !p.veiculos.carro.espaco);
});

test('o progresso salvo volta igual, e dado inválido volta ao início', () => {
  const p = { ...progressoInicial(), dinheiro: 42, trabalhos: 7, estrelas: 18, camera: 2 }, com = m => JSON.stringify({ ...p, ...m });
  p.veiculos.moto = { velocidade: true, espaco: false, cor: '#2a62d8' };
  assert.deepEqual(lerProgresso(JSON.stringify(p)), p);
  const { moto, carro } = p.veiculos;
  for (const ruim of [null, '', '{"versao":1', 'null', '7', '[]', com({ versao: 2 }), com({ dinheiro: -1 }), com({ dinheiro: 1.5 }), com({ dinheiro: '42' }), com({ estrelas: null }), com({ camera: 3 }),
    com({ veiculos: null }), com({ veiculos: { moto } }), com({ veiculos: { moto, carro, patins: moto } }), com({ veiculos: { moto, carro: null } }), com({ veiculos: { moto, carro: { ...carro, cor: 'red' } } })])
    assert.deepEqual(lerProgresso(ruim), progressoInicial(), String(ruim));
  assert.deepEqual(lerProgresso('{"entregas":3,"estrelas":8,"camera":0}'), { ...progressoInicial(), camera: 0 }, 'do formato antigo fica a câmera');
});

test('Garagem: sem dinheiro nada muda, velocidade não cobra duas vezes, e cada veículo tem as próprias melhorias', () => {
  const p = { ...progressoInicial(), dinheiro: 59 }, antes = structuredClone(p);
  assert.equal(comprar(p, 'moto', 'velocidade'), false);
  assert.deepEqual(p, antes);
  p.dinheiro = 75;
  assert.ok(comprar(p, 'moto', 'velocidade') && !comprar(p, 'moto', 'velocidade'));
  assert.equal(p.dinheiro, 15);
  assert.ok(comprar(p, 'moto', 'cor', '#2a62d8') && !comprar(p, 'moto', 'cor', '#2a62d8'), 'a mesma cor não cobra');
  assert.equal(comprar(p, 'moto', 'cor', '#2f9e44'), false);
  assert.equal(p.dinheiro, 5);
  assert.deepEqual(p.veiculos, { moto: { velocidade: true, espaco: false, cor: '#2a62d8' }, carro: antes.veiculos.carro });
  assert.deepEqual(lerProgresso(JSON.stringify(p)), p, 'o que foi comprado volta ao abrir de novo');
  assert.equal(velocidadeMaxima('moto', p.veiculos.moto), 18);
  assert.equal(velocidadeMaxima('carro', p.veiculos.carro), 17);
  for (const cor of Object.keys(CORES)) assert.equal(lerProgresso(JSON.stringify({ ...p, veiculos: { ...p.veiculos, carro: { ...antes.veiculos.carro, cor } } })).veiculos.carro.cor, cor);
});

test('o passageiro conta uma curiosidade por vez, sem repetir na corrida e com tempo de ler', () => {
  const museu = { texto: 'olha o museu', x: 500, z: 0 }, soltas = ['a cidade é alta', 'o trem chegou', 'aqui tem forró'].map(texto => ({ texto })), c = criarConversa([museu, ...soltas]);
  const longe = { x: 0, z: 0 }, perto = { x: 500 - PERTO + 5, z: 0 };
  const viagem = (s, eu, chegando) => { const falas = []; for (let t = 0; t < s; t += 0.1) { const f = c.passar(0.1, eu, chegando); if (f !== falas.at(-1)?.f) falas.push({ f, s: 0 }); falas.at(-1).s += 0.1; } return falas.filter(x => x.f); };
  c.embarcar();
  const primeira = viagem(200, longe);
  assert.deepEqual(primeira.map(x => x.f), soltas.map(q => q.texto), 'todas uma vez, menos a do lugar que não passou');
  for (const { f, s } of primeira) assert.ok(Math.abs(s - tempoDeLer(f)) < 0.3 && s >= 3);
  assert.deepEqual(viagem(30, perto).map(x => x.f), [museu.texto]);
  assert.deepEqual(viagem(60, perto), [], 'não repete na mesma corrida');
  c.embarcar();
  assert.deepEqual(viagem(5, perto, true).map(x => x.f), [museu.texto], 'o lugar vale mesmo chegando, e logo');
  c.calar();
  assert.equal(c.passar(0.1, longe), null, 'ao chegar, o balão some');
  assert.deepEqual(viagem(60, longe, true), [], 'perto do destino não começa outro assunto');
  c.embarcar();
  assert.equal(viagem(12, longe)[0].f, soltas[0].texto);
  c.embarcar();
  assert.equal(viagem(12, longe)[0].f, soltas[1].texto, 'a corrida seguinte começa por outra');
});

test('o bloco de um marco fica sempre do lado certo, em qualquer sentido dos pontos', () => {
  const base = [[0, 0, 0], [2, 0, 0], [2, 0, 3], [0, 0, 3]], sobe = a => a.map(([x, , z]) => [x, 4, z]), volume = aneis => {
    const p = FORMAS.bloco(aneis).attributes.position.array; let v = 0;
    for (let i = 0; i < p.length; i += 9) v += (p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) + p[i + 1] * (p[i + 5] * p[i + 6] - p[i + 3] * p[i + 8]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6])) / 6;
    return v;
  };
  const volta = [...base].reverse();
  for (const b of [base, volta]) assert.ok(Math.abs(volume([b, sobe(b)]) - 24) < 1e-4);
});

test('praia é só a areia de cidade que tem mar', () => {
  const verde = [{ t: 'areia', p: [0, 0, 20, 0, 20, 20, 0, 20] }, { t: 'grama', p: [30, 0, 50, 0, 50, 20, 30, 20] }], base = { ruas: [], predios: [], agua: [], verde };
  const comMar = criarTerreno({ ...base, mar: [[60, 0, 80, 0, 80, 20, 60, 20]] }, 100), semMar = criarTerreno(base, 100);
  assert.deepEqual([[10, 10], [40, 10], [70, 10]].map(p => comMar.naPraia(...p)), [true, false, false]);
  assert.equal(semMar.naPraia(10, 10), false);
});

test('entre a ciclovia, o calçadão e o açude é tudo piso, e longe da água nada muda', () => {
  const ruas = [{ c: 'cycleway', p: [0, 0, 30, 0] }, { c: 'footway', p: [0, -4, 30, -4] }, { c: 'footway', p: [15, 0, 15, 9] }], acude = z => [[-20, z, 50, z, 50, z - 40, -20, z - 40]];
  const alcance = z => { const f = pisoDaBeira({ ruas, agua: acude(z) }).flat().map(q => q[1]); return f.length ? [Math.min(...f), Math.max(...f)] : null; };
  assert.deepEqual(alcance(-7), [-7, 0]); // vai até a água, e não passa para o lado da rua
  assert.deepEqual(alcance(-30), [-4, 0]); // água longe: vai só até o calçadão
  assert.equal(alcance(-100), null);
});

test('o marco toma o lugar da casa que contém o ponto dele, e só dela', () => {
  const casa = x => ({ p: [x, 0, x + 4, 0, x + 4, 4, x, 4] }), casas = [casa(0), casa(10)];
  assert.deepEqual(semMarco(casas, [{ substitui: [123, [12, 2]] }, {}], p => p), [casas[0]]);
});
