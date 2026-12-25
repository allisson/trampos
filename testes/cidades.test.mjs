// Confere cada cidade enviada por pull request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { criarMalha } from '../src/rotas.js';
import { FORMAS } from '../src/formas.js';

const raiz = new URL('../cidades/', import.meta.url);
const ler = async f => JSON.parse(await readFile(new URL(f, raiz)));
const indice = await ler('indice.json');

test('toda pasta de cidade está no índice', async () => {
  const pastas = (await readdir(raiz, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
  assert.deepEqual([...indice].sort(), pastas.sort());
});

for (const id of indice) test(`cidade ${id}`, async () => {
  assert.match(id, /^[a-z0-9-]+$/);
  const arquivos = await readdir(new URL(`${id}/`, raiz));
  assert.deepEqual(arquivos.filter(a => !a.endsWith('.json')), [], 'uma cidade só tem dados, nunca código');
  const [c, mapa, marcos] = await Promise.all(['cidade', 'mapa', 'marcos'].map(a => ler(`${id}/${a}.json`)));
  for (const k of ['nome', 'uf', 'lugar']) assert.ok(typeof c[k] === 'string' && c[k], k);
  assert.ok(c.raio >= 300 && c.raio <= 800, 'raio entre 300 e 800 metros');
  assert.ok(c.comidas.length >= 3 && c.lanchonetes.length >= 3 && c.falas.length >= 3);
  assert.match(mapa.fonte, /OpenStreetMap/);
  assert.ok(criarMalha(mapa.ruas).length > 100, 'ruas demais desconectadas ou de menos');
  for (const m of marcos) {
    assert.ok(m.nome && m.em.length === 2 && m.pecas.length, m.nome);
    for (const p of m.pecas) {
      assert.ok(FORMAS[p.forma], `${m.nome}: forma desconhecida "${p.forma}"`);
      assert.ok(p.tam.every(Number.isFinite) && p.pos.length === 3, m.nome);
      assert.match(p.cor, /^#[0-9a-f]{6}$/i);
    }
  }
});
