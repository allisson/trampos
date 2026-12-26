// Monta a cidade em 3D a partir de mapa.json, marcos.json e dos lotes inventados.
import * as T from 'three';
import { criarTexturas, texturaAberturas, texturaMarcas, texturaPlacas, texturaPlantas, texturaTexto } from './texturas.js';
import { peca, barra, juntar, pintar, tubo } from './formas.js';
import { malha as malhaDe } from './personagens.js';
import { sortearEstilo, planejarAndar } from './fachadas.js';
import { deCarro, pistas } from './rotas.js';
import { sorteio } from './entrega.js';
import { PASSEIO, RUA, AGUA, VERDE, SOLIDO, CALCADA, canteiros, criarVagas, dentro, TELHADOS, prediosDe, pisoDaBeira } from './terreno.js';

const QUADRA = 200; // lado dos pedaços da cidade, montados quando a moto chega perto
const MIUDO = 80; // lado dos pedaços de detalhe, que somem ao longe
const PAREDES = ['#efe6d4', '#ecd2a0', '#dfb08a', '#bcd0c2', '#a9c3cd', '#e6bfae', '#dedacd', '#cfd6b4', '#e0ad9a', '#f4f1ea'];
const TORRES = ['#f2f0ea', '#e8e1d2', '#cfd4d8', '#b98f78', '#a34f44', '#8f979d', '#e9dcc0'];
const LOJAS = ['Padaria Pão Quentinho', 'Armarinho Agulha', 'Sapataria Pé de Serra', 'Farmácia Sara Já', 'Livraria Cordel', 'Mercadinho Boa Feira', 'Brinquedos Pião', 'Sorvete da Serra', 'Barbearia Topete', 'Papelaria Lápis', 'Ótica Vê Bem', 'Flores do Agreste', 'Casa do Queijo', 'Bicicletaria Roda', 'Tecidos Chita', 'Discos & Sanfona'];

// Junta milhares de faces em poucas malhas. Os vértices ficam em blocos reaproveitados: lixo de memória a cada quadra vira engasgo no celular.
const BLOCO = 1024, CAMPOS = 11, livres = []; // por vértice: posição, normal, uv e cor
class Malha {
  n = 0; blocos = [];
  tri(pts, n, uvs, cores) {
    const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const frente = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0;
    this.vertice(a, n, uvs[0], cores[0]);
    if (frente) { this.vertice(b, n, uvs[1], cores[1]); this.vertice(c, n, uvs[2], cores[2]); }
    else { this.vertice(c, n, uvs[2], cores[2]); this.vertice(b, n, uvs[1], cores[1]); }
  }
  vertice(p, n, uv, c) {
    const k = this.n++ % BLOCO, i = k * CAMPOS;
    if (!k) this.blocos.push(livres.pop() ?? new Float32Array(BLOCO * CAMPOS));
    const d = this.blocos.at(-1);
    d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = n[0]; d[i + 4] = n[1]; d[i + 5] = n[2]; d[i + 6] = uv[0]; d[i + 7] = uv[1]; d[i + 8] = c[0]; d[i + 9] = c[1]; d[i + 10] = c[2];
  }
  quad(p, n, uv, c) { this.tri([p[0], p[1], p[2]], n, [uv[0], uv[1], uv[2]], [c[0], c[1], c[2]]); this.tri([p[0], p[2], p[3]], n, [uv[0], uv[2], uv[3]], [c[0], c[2], c[3]]); }
  geometria(comUv = true) {
    const g = new T.BufferGeometry(), n = this.n, pos = new Float32Array(n * 3), uv = comUv && new Float32Array(n * 2), nor = new Int8Array(n * 4), cor = new Uint16Array(n * 4).fill(65535); // compacto: o detalhe das fachadas soma mais de um milhão de vértices
    for (let i = 0; i < n; i++) {
      const d = this.blocos[Math.floor(i / BLOCO)], j = i % BLOCO * CAMPOS, l = Math.hypot(d[j + 3], d[j + 4], d[j + 5]) || 1;
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] = d[j + k]; nor[i * 4 + k] = d[j + 3 + k] / l * 127; cor[i * 4 + k] = Math.min(1, d[j + 8 + k]) * 65535; }
      if (uv) { uv[i * 2] = d[j + 6]; uv[i * 2 + 1] = d[j + 7]; }
    }
    livres.push(...this.blocos); this.blocos = null;
    g.setAttribute('position', new T.BufferAttribute(pos, 3)).setAttribute('normal', new T.BufferAttribute(nor, 4, true)).setAttribute('color', new T.BufferAttribute(cor, 4, true));
    if (uv) g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    // Depois de ir para a placa de vídeo, a cópia na memória não serve mais: no celular ela faria falta
    for (const at of Object.values(g.attributes)) at.onUpload(function () { this.array = null; });
    return g;
  }
}
const _c = new T.Color();
const rgb = (hex, f = 1) => { _c.set(hex); return [_c.r * f, _c.g * f, _c.b * f]; };
const BRANCO = [1, 1, 1], CIMA = [0, 1, 0];

// Manchas largas pela posição no mundo, para a textura repetida não formar xadrez.
function gastar(mat, forca) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vMundo;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vMundo;\n${RUIDO}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= 1. + ${forca.toFixed(2)} * (ruido(vMundo.xz * .11) + ruido(vMundo.xz * .37) - 1.);`);
  };
  return mat;
}

// Chão aberto: o que o satélite e o mapa dizem de cada quadrado, com a divisa desmanchada para não virar escadinha.
function misturarChao(mat, { lado, linhas }, grama) {
  const n = linhas.length, d = new Uint8Array(n * n * 4), base = mat.onBeforeCompile;
  linhas.forEach((l, j) => l.forEach((v, i) => { if (v !== '0') d[(j * n + i) * 4 + Number(v) - 1] = 255; }));
  const t = new T.DataTexture(d, n, n);
  t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  mat.onBeforeCompile = s => {
    base(s);
    Object.assign(s.uniforms, { chao: { value: t }, grama: { value: grama }, meia: { value: n * lado / 2 } });
    s.fragmentShader = `uniform sampler2D chao, grama; uniform float meia;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 g = texture2D(grama, vMundo.xz / 7.).rgb, luz = diffuseColor.rgb;
      vec4 q = texture2D(chao, vMundo.xz / meia * .5 + .5) * step(max(abs(vMundo.x), abs(vMundo.z)), meia);
      q = smoothstep(.3, .6, q + (ruido(vMundo.xz * .23) + ruido(vMundo.xz * .9) - 1.) * .35 * step(.02, q));
      diffuseColor.rgb = mix(luz, vec3(.3, .285, .26) * (.7 + .5 * dot(luz, vec3(1.))), q.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, luz * vec3(1.12, .97, .84), q.a);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(g * vec3(1.15, .95, .75), luz * vec3(.95, .95, .7), .25 + .5 * ruido(vMundo.xz * .16)), q.r);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(g * vec3(.7, .7, .55), luz * .7, .3), q.g);`);
  };
  mat.customProgramCacheKey = () => 'chao';
  return mat;
}

export function criarMundo(cena, { paradas, corDoSinal, render, mapa, marcos, casas, terreno, raio, projetar, malha, sorte, toque, estacionar }) {
  const tex = criarTexturas(), mats = {}, perto = toque ? 95 : 150;
  for (const [k, map] of Object.entries(tex)) mats[k] = new T.MeshLambertMaterial({ map, vertexColors: true });
  for (const [k, b] of [['telha', 4], ['casaAndar', 2], ['apto', 2]]) { mats[k].bumpMap = tex[k]; mats[k].bumpScale = b; }
  mats.abertura = new T.MeshLambertMaterial({ map: texturaAberturas(), vertexColors: true });
  mats.detalhe = new T.MeshLambertMaterial({ vertexColors: true });
  mats.placa = new T.MeshLambertMaterial({ map: texturaPlacas(LOJAS), vertexColors: true });
  mats.tinta = new T.MeshLambertMaterial({ vertexColors: true });
  // Cada quadra junta as suas faces por material. O detalhe miúdo fica em pedaços menores, que somem ao longe.
  const juntador = () => {
    const partes = new Map();
    return { partes, parte: (mat, x, z) => {
      const k = mat === 'detalhe' ? `${mat}|${Math.floor(x / MIUDO)}|${Math.floor(z / MIUDO)}` : mat;
      if (!partes.has(k)) partes.set(k, new Malha());
      return partes.get(k);
    } };
  };

  // ---- Chão: camadas pintadas em ordem, sem disputar profundidade ----
  const matsChao = new Map();
  const chaoNovo = () => {
  const chao = new Map();
  const camada = (ordem, mat, escala, tom = '#ffffff') => {
    const m = new Malha(), c = rgb(tom);
    chao.set(ordem, { m, mat });
    const tri = (a, b, d) => m.tri([a, b, d].map(p => [p[0], 0, p[1]]), CIMA, [a, b, d].map(p => [p[0] / escala, p[1] / escala]), [c, c, c]);
    return {
      tri,
      quad: (a, b, d, e) => { tri(a, b, d); tri(a, d, e); },
      poligono: p => { const v = pares(p); for (const [i, j, k] of T.ShapeUtils.triangulateShape(v.map(q => new T.Vector2(...q)), [])) tri(v[i], v[j], v[k]); },
      fita(p, meia) {
        const v = pares(p);
        v.forEach(([x, z], i) => {
          for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, b = a + Math.PI / 6; tri([x, z], [x + Math.cos(a) * meia, z + Math.sin(a) * meia], [x + Math.cos(b) * meia, z + Math.sin(b) * meia]); }
          if (!i) return;
          const [ax, az] = v[i - 1], l = Math.hypot(x - ax, z - az) || 1, nx = -(z - az) / l * meia, nz = (x - ax) / l * meia;
          this.quad([ax + nx, az + nz], [x + nx, z + nz], [x - nx, z - nz], [ax - nx, az - nz]);
        });
      },
      // Tira de cada lado da rua, entre `de` e `ate` do eixo, com a textura correndo ao longo dela
      borda(p, de, ate) {
        pares(p).forEach(([x, z], i, v) => {
          if (!i) return;
          const [ax, az] = v[i - 1], l = Math.hypot(x - ax, z - az), A = quina(v, i - 1), B = quina(v, i);
          for (const s of [1, -1]) m.quad([[ax + A[0] * de * s, 0, az + A[1] * de * s], [x + B[0] * de * s, 0, z + B[1] * de * s], [x + B[0] * ate * s, 0, z + B[1] * ate * s], [ax + A[0] * ate * s, 0, az + A[1] * ate * s]], CIMA, [[0, 0], [l / escala, 0], [l / escala, 1], [0, 1]], [c, c, c, c]);
        });
      },
    };
  };
  const pousarEm = function* (grupo) {
    for (const [ordem, { m, mat }] of chao) {
      if (!m.n) continue;
      if (!matsChao.has(ordem)) { const n = gastar(mats[mat].clone(), ordem > -42 ? 0.25 : 0.34); n.depthWrite = false; if (ordem === -60) misturarChao(n, terreno.chao, tex.grama); matsChao.set(ordem, n); }
      const o = new T.Mesh(m.geometria(), matsChao.get(ordem));
      o.renderOrder = ordem; o.receiveShadow = true;
      grupo.add(o);
      yield;
    }
  };
  return { camada, pousarEm };
  };
  const fixo = chaoNovo(), G = raio + 1400;
  fixo.camada(-60, 'piso', 9).quad([-G, -G], [G, -G], [G, G], [-G, G]);
  const grama = fixo.camada(-55, 'grama', 7), quadraDeEsporte = fixo.camada(-54, 'tinta', 1, '#c98a52'), areia = fixo.camada(-54.5, 'tinta', 1, '#d9c08c');
  for (const v of mapa.verde) ({ quadra: quadraDeEsporte, areia }[v.t] ?? grama).poligono(v.p);
  const patio = fixo.camada(-52, 'asfalto', 11), risco = fixo.camada(-51, 'tinta', 1, '#dcdad0'), noPatio = [];
  for (const { t, p } of mapa.patios ?? []) if (t === 'vagas') patio.poligono(p);
  for (const v of criarVagas(mapa, terreno)) {
    v.q = (d, a) => [v.x + Math.cos(v.h) * d + Math.sin(v.h) * a, v.z - Math.sin(v.h) * d + Math.cos(v.h) * a];
    for (const d of [-v.l / 2, v.l / 2]) risco.quad(v.q(d - 0.05, -v.c / 2), v.q(d + 0.05, -v.c / 2), v.q(d + 0.05, v.c / 2), v.q(d - 0.05, v.c / 2));
    if (sorte() < 0.2) noPatio.push(v);
  }
  const orla = fixo.camada(-53, 'calcada', 5, '#f1d9c4');
  for (const a of mapa.agua) orla.fita([...a, a[0], a[1]], 7);
  const daBeira = fixo.camada(-52.8, 'bloco', 3);
  for (const q of pisoDaBeira(mapa)) daBeira.quad(...q);
  // Beira do mar: areia molhada e, por cima da água, a espuma. O fecho do polígono, na borda do mundo, também leva, mas fica na névoa.
  const molhada = fixo.camada(-52.5, 'tinta', 1, '#b39868'), espuma = fixo.camada(-49.5, 'tinta', 1, '#f4f7f4');
  for (const a of mapa.mar ?? []) { molhada.fita(a, 6); espuma.fita(a, 0.9); }
  for (const _ of fixo.pousarEm(cena));
  const matMarcas = new T.MeshLambertMaterial({ map: texturaMarcas(), vertexColors: true, transparent: true, depthWrite: false });
  const calcar = function* ({ camada }, ruas) {
    const calcada = camada(-48, 'calcada', 4), tatil = camada(-47.5, 'tatil', 0.4), meioFio = camada(-47, 'tinta', 1, '#aaa598'), pedra = camada(-46.5, 'meioFio', 2), trilha = camada(-46, 'calcada', 4, '#f0dcc8'), sarjeta = camada(-45.5, 'tinta', 1, '#7f7c75'), asfalto = camada(-45, 'asfalto', 11);
    // O asfalto vem por cima: no cruzamento, a avenida passa inteira e o calçamento para na boca da rua
    const pisos = { terra: camada(-45.3, 'piso', 9, '#f5d3b0'), pedra: camada(-45.2, 'pedra', 4), bloco: camada(-45.1, 'bloco', 3) }, passeios = { terra: camada(-45.9, 'piso', 9, '#f5d3b0'), pedra: camada(-45.8, 'pedra', 4), bloco: camada(-45.7, 'bloco', 3) };
    const ciclovia = camada(-45.6, 'tinta', 1, '#a5564b'), tracejado = camada(-45.55, 'tinta', 1, '#d9a93a'), calcadao = camada(-45.68, 'calcada', 4, '#d5d1c8'), listra = camada(-45.66, 'calcada', 4, '#8b8782');
    const ao = (c, x, z, ux, uz, s, t) => c.quad([x - ux * s - uz * t, z - uz * s + ux * t], [x + ux * s - uz * t, z + uz * s + ux * t], [x + ux * s + uz * t, z + uz * s - ux * t], [x - ux * s + uz * t, z - uz * s - ux * t]);
    for (const r of ruas) {
      yield;
      if (r.c === 'cycleway') { ciclovia.fita(r.p, r.l / 2); if (mapa.mar) for (const { x, z, ux, uz } of andar(r, 4)) ao(tracejado, x, z, ux, uz, 0.8, 0.06); continue; }
      if (r.s === 'bloco' && !deCarro(r) && terreno.naPraia(...r.p.slice(0, 2))) { // calçadão da praia, listrado
        calcadao.fita(r.p, CALCADAO / 2);
        for (const { x, z, ux, uz } of andar(r, 1.8)) ao(listra, x, z, ux, uz, 0.45, CALCADAO / 2);
        continue;
      }
      if (!deCarro(r)) { (passeios[r.s] ?? trilha).fita(r.p, r.l / 2); continue; }
      if (r.e) { asfalto.fita(r.p, r.l / 2); continue; } // corredor de estacionamento: só asfalto
      calcada.fita(r.p, r.l / 2 + PASSEIO);
      if (r.s === 'terra') { pisos.terra.fita(r.p, r.l / 2); continue; } // rua de terra não tem meio-fio nem sarjeta
      meioFio.fita(r.p, r.l / 2 + 0.3); pedra.borda(r.p, r.l / 2, r.l / 2 + 0.3); sarjeta.fita(r.p, r.l / 2); (pisos[r.s] ?? asfalto).fita(r.p, r.l / 2 - 0.32);
      if (AVENIDA.has(r.c)) tatil.borda(r.p, r.l / 2 + 0.95, r.l / 2 + 1.35);
    }
  };

  // ---- Água ----
  const reflexo = fotografarCeu(render);
  const tempo = { value: 0 };
  const aguaDe = (...fundo) => new T.ShaderMaterial({
    depthWrite: false,
    uniforms: { tempo, fundo: { value: new T.Color(...fundo) }, sol: { value: SOL }, nevoa: { value: new T.Color(NEVOA) }, reflexo: { value: reflexo } },
    vertexShader: 'varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 p; uniform float tempo; uniform vec3 sol, nevoa, fundo; uniform samplerCube reflexo; ${RUIDO}
      void main(){ vec3 d=p-cameraPosition; float L=length(d); d/=L; float f=1./(1.+L*.012);
        vec2 q=p.xz*.55; float e=.12;
        #define H(v) (ruido((v)+tempo*vec2(.35,.22))+.5*ruido((v)*2.3-tempo*vec2(.5,.3)))
        float h=H(q); vec3 n=normalize(vec3((h-H(q+vec2(e,0.)))*f*.9,e*2.2,(h-H(q+vec2(0.,e)))*f*.9));
        vec3 r=reflect(d,n); r.y=abs(r.y);
        float fr=.08+.92*pow(1.-max(dot(-d,n),0.),4.);
        // Olha um pouco acima do casario, que na água viraria manchas
        vec3 ceu=min(textureCube(reflexo,r+vec3(0.,.12,0.)).rgb,vec3(.8));
        vec3 c=mix(fundo+.03*h,ceu,fr*.85);
        c+=vec3(1.,.9,.7)*pow(max(dot(r,sol),0.),220.)*1.6;
        gl_FragColor=vec4(mix(c,nevoa,smoothstep(350.,1300.,L)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const agua = aguaDe(0.02, 0.16, 0.18), mar = aguaDe(0.03, 0.3, 0.3);
  const muretas = juntador();
  for (const a of [...mapa.agua, ...mapa.canais ?? [], ...mapa.mar ?? []]) {
    const m = new Malha(), v = pares(a);
    for (const f of T.ShapeUtils.triangulateShape(v.map(q => new T.Vector2(...q)), [])) m.tri(f.map(i => [v[i][0], 0, v[i][1]]), CIMA, [[0, 0], [0, 0], [0, 0]], [BRANCO, BRANCO, BRANCO]);
    const o = new T.Mesh(m.geometria(), mapa.mar?.includes(a) ? mar : agua);
    o.renderOrder = -50; cena.add(o);
    if (!mapa.mar?.includes(a)) mureta(muretas.parte, v, terreno);
  }
  for (const [k, m] of muretas.partes) { const o = new T.Mesh(m.geometria(), mats[k]); o.castShadow = o.receiveShadow = true; cena.add(o); }

  // ---- Marcos feitos à mão ----
  const lugares = marcos.map(m => {
    const [x, z] = projetar(m.em), g = new T.Group();
    g.add(malhaDe(m.pecas.map(p => peca(p.forma, p.tam, p.pos, p.brilho ? [p.cor, ...p.brilho] : p.cor, p.giro))));
    for (const t of m.textos ?? []) {
      const l = new T.Mesh(new T.PlaneGeometry(...t.tam), new T.MeshLambertMaterial({ map: texturaTexto(t.texto, 1024, Math.round(1024 * t.tam[1] / t.tam[0]), t.cor), transparent: true, side: T.DoubleSide }));
      l.position.set(...t.pos); l.rotation.set(...(t.giro ?? [0, 0, 0]).map(T.MathUtils.degToRad)); g.add(l);
    }
    g.position.set(x, 0, z); g.rotation.y = T.MathUtils.degToRad(m.giro ?? 0);
    cena.add(g);
    if (Array.isArray(m.solido)) for (const c of m.solido) terreno.poligono(c.map((v, i) => v + (i % 2 ? z : x)), SOLIDO);
    else if (m.solido) { const r = m.solido, c = []; for (let i = 0; i < 12; i++) c.push(x + Math.cos(i * Math.PI / 6) * r, z + Math.sin(i * Math.PI / 6) * r); terreno.poligono(c, SOLIDO); }
    return { nome: m.nome, x, z, perto: m.perto ?? 38 };
  });

  // ---- Quadras: só as de perto têm detalhe, montadas aos poucos enquanto se anda; as de longe são blocos simples ----
  const escondidos = new Set(marcos.flatMap(m => m.substitui ?? [])), cruzes = malha.filter(n => n.viz.length > 2), quadras = new Map();
  const quadra = (x, z) => {
    const i = Math.floor(x / QUADRA), j = Math.floor(z / QUADRA), k = `${i},${j}`;
    if (!quadras.has(k)) quadras.set(k, { i, j, x: (i + 0.5) * QUADRA, z: (j + 0.5) * QUADRA, ruas: [], predios: [], casas: [], muros: [], canteiros: [], arvores: [], faixas: [], vagas: [], paradas: [] });
    return quadras.get(k);
  };
  const trechos = mapa.ruas.flatMap((r, i) => repartir({ ...r, lado: i % 2 ? 1 : -1 }));
  for (const r of trechos) { const v = pares(r.p), [x, z] = v[v.length >> 1]; r.quadra = quadra(x, z); r.quadra.ruas.push(r); }
  const trechosDeCarro = trechos.filter(deCarro);
  for (const [x, z] of pares(mapa.faixas)) { // a faixa vai com o trecho de rua que ela atravessa
    let melhor, d = 6;
    for (const r of trechosDeCarro) for (let i = 2; i < r.p.length; i += 2) { const [ax, az, bx, bz] = r.p.slice(i - 2, i + 2), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), k = Math.hypot(ax + dx * t - x, az + dz * t - z); if (k < d) { d = k; melhor = r; } }
    melhor?.quadra.faixas.push(x, z);
  }
  // Construção pequena na areia é quiosque
  const naAreia = ({ p }) => terreno.naPraia(p[0], p[1]) && Math.abs(T.ShapeUtils.area(pares(p).map(q => new T.Vector2(...q)))) < 260, quiosqueDe = ({ p }) => ({ p, h: 2.7, quiosque: true, cor: '#c9b08a', topo: '#a8794e' });
  for (const p of prediosDe(mapa)) if (!escondidos.has(p.id)) quadra(p.p[0], p.p[1]).predios.push(naAreia(p) ? quiosqueDe(p) : p);
  for (const c of casas) if (naAreia(c)) quadra(...c.porta).predios.push(quiosqueDe(c)); else quadra(...c.porta).casas.push(c);
  const pintadas = paradas.filter(p => PINTADAS.has(p.tipo));
  for (const p of pintadas) quadra(p.x, p.z).paradas.push(p);
  const acender = criarLuzes(cena, pintadas, corDoSinal, terreno);
  pares(mapa.arvores).forEach(([x, z], i) => quadra(x, z).arvores.push([x, z, mapa.especies?.[i] ?? '0']));
  for (const c of canteiros(mapa, terreno)) quadra(...c[0]).canteiros.push(c);
  for (const { t, h, p } of mapa.muros ?? []) for (const [a, b] of pedacos(pares(p), 12)) quadra((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).muros.push({ t, h, a, b });
  const matLonge = new T.MeshLambertMaterial({ vertexColors: true }), matRuaLonge = matLonge.clone();
  matRuaLonge.depthWrite = false;
  for (const v of noPatio) { terreno.poligono([v.q(0.8, -2), v.q(0.8, 2), v.q(-0.8, 2), v.q(-0.8, -2)].flat(), SOLIDO); quadra(v.x, v.z).vagas.push(v); }
  for (const q of quadras.values()) {
    q.cruzes = cruzes.filter(n => Math.abs(n.x - q.x) < QUADRA * 1.1 && Math.abs(n.z - q.z) < QUADRA * 1.1);
    q.nos = malha.filter(n => Math.abs(n.x - q.x) < QUADRA * 1.1 && Math.abs(n.z - q.z) < QUADRA * 1.1);
    q.sorte = () => sorteio((q.i + 500) * 1000 + q.j + 500);
    q.vagas.push(...vagas(q, malha, terreno, q.sorte()));
    q.longe = deLonge(q, matLonge, matRuaLonge); cena.add(q.longe);
  }
  const plantas = { modelos: modelosDeArvore(sorte), folhas: FOLHAS(), agua: [...mapa.agua, ...mapa.verde.filter(v => v.t === 'areia').map(v => v.p)].flatMap(a => pares(a)) }, moveis = modelosDeMoveis();
  function* montar(q) {
    const g = new T.Group(), s = q.sorte(), somem = [], { partes, parte } = juntador(), chao = chaoNovo(), telhados = [];
    yield* calcar(chao, q.ruas); yield;
    const canteiro = chao.camada(-47.2, 'grama', 7); // por cima da calçada e por baixo do meio-fio
    for (const c of q.canteiros) canteiro.quad(...c);
    pintarFaixas(chao.camada(-40, 'tinta', 1, '#dcdad0'), chao.camada(-41, 'tinta', 1, '#d9a93a'), q, q.cruzes); yield;
    yield* chao.pousarEm(g);
    const marcas = marcarChao(q, q.cruzes, s);
    if (marcas.n) { const o = new T.Mesh(marcas.geometria(), matMarcas); o.renderOrder = -39; o.receiveShadow = true; g.add(o); }
    yield;
    for (const p of q.predios) { if (p.quiosque) quiosque(parte, p, s); else yield* predio(parte, p, s, terreno); yield; }
    let vizinho;
    for (const c of q.casas) { vizinho = casa(parte, c, s, vizinho, telhados); yield; }
    for (const m of q.muros) (m.t === 'muro' ? muro : grade)(parte, m);
    yield;
    for (const [k, m] of partes) {
      const [mat, i, j] = k.split('|'), o = new T.Mesh(m.geometria(mat !== 'detalhe'), mats[mat]);
      o.castShadow = o.receiveShadow = true;
      if (mat === 'detalhe') somem.push({ o, x: (+i + 0.5) * MIUDO, z: (+j + 0.5) * MIUDO, ate: perto });
      g.add(o);
      yield;
    }
    plantar(g, q, plantas, terreno, s, lugares, somem, perto); yield;
    mobiliar({ cena: g, mapa: q, moveis, terreno, malha: q.cruzes, sorte: s, telhados, somem, perto }); yield;
    for (const v of q.vagas) { g.add(estacionar(v)); yield; }
    q.somem = somem; q.grupo = g; q.longe.visible = false; cena.add(g);
  }
  const alcance = toque ? 260 : 360;
  let obra = null;
  // Usa até `folga` milissegundos do quadro para adiantar a quadra mais próxima que ainda falta
  function construir(eu, folga) {
    const fim = performance.now() + folga, d = q => Math.max(Math.abs(q.x - eu.x), Math.abs(q.z - eu.z));
    for (const q of quadras.values()) if (q.grupo && d(q) > alcance + 90) { cena.remove(q.grupo); q.grupo.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && !o.geometry.deFora) o.geometry.dispose(); }); q.grupo = q.somem = null; q.longe.visible = true; }
    while (performance.now() < fim) {
      if (!obra) {
        let q = null;
        for (const c of quadras.values()) if (!c.grupo && d(c) < alcance && (!q || d(c) < d(q))) q = c;
        if (!q) return false;
        obra = montar(q);
      }
      if (obra.next().done) obra = null;
    }
    return true;
  }
  horizonte(cena, raio, mats, sorte, [...mapa.mar ?? [], ...mapa.verde.filter(v => v.t === 'areia').map(v => v.p)]);
  cena.add(criarCeu());
  return { lugares, ceu: new T.PMREMGenerator(render).fromCubemap(reflexo).texture, quadras, construir, animar: (t, eu) => {
    tempo.value = t; acender(t);
    for (const q of quadras.values()) if (q.grupo) for (const { o, x, z, ate } of q.somem) o.visible = Math.hypot(x - eu.x, z - eu.z) < ate;
  } };
}

// Reparte a rua em trechos de 180 m, para cada quadra cuidar do seu. Os postes ficam a cada 30 m, então a conta continua no trecho seguinte.
const TRECHO = 180, CALCADAO = 5; // o mapa traz o calçadão só como linha; a largura veio das fotos
function repartir(r) {
  const v = pares(r.p), l = [];
  let atual = [v[0]], falta = TRECHO;
  for (let i = 1; i < v.length; i++) {
    let a = atual.at(-1);
    for (let d; (d = Math.hypot(v[i][0] - a[0], v[i][1] - a[1])) > falta;) { a = [a[0] + (v[i][0] - a[0]) * falta / d, a[1] + (v[i][1] - a[1]) * falta / d]; atual.push(a); l.push(atual); atual = [a]; falta = TRECHO; }
    falta -= Math.hypot(v[i][0] - a[0], v[i][1] - a[1]); atual.push(v[i]);
  }
  if (atual.length > 1) l.push(atual);
  return l.map((p, i) => ({ ...r, p: p.flat(), fio: l[i + 1] ? [...p, ...l[i + 1].slice(1)].flat() : p.flat(), comp: i < l.length - 1 ? TRECHO : Infinity }));
}

// A quadra vista de longe: caixas com telhado de cor chapada e faixas de asfalto.
function deLonge(q, mat, matRua) {
  const m = new Malha(), chao = new Malha(), g = new T.Group(), s = q.sorte(), cinza = rgb('#4b4b4e'), PISOS = { pedra: rgb('#77726a'), bloco: rgb('#8d857b'), terra: rgb('#a08a6c') }, passeio = rgb('#a9a498');
  for (const { p, h, b = 0, loja, porta, cor, topo: telha } of [...q.predios, ...q.casas]) {
    const v = orientar(pares(p)), alto = h ?? 3.6, c = rgb(cor ?? PAREDES[Math.floor(s() * PAREDES.length)]), topo = rgb(telha ?? (porta && !loja && s() < 0.6 ? '#a5512f' : '#b5aea2'));
    v.forEach((a, i) => { const e = v[(i + 1) % v.length], l = Math.hypot(e[0] - a[0], e[1] - a[1]); if (l > 0.3) m.quad([[e[0], b, e[1]], [a[0], b, a[1]], [a[0], alto, a[1]], [e[0], alto, e[1]]], [(e[1] - a[1]) / l, 0, -(e[0] - a[0]) / l], NADA, [c, c, c, c]); });
    for (const f of T.ShapeUtils.triangulateShape(v.map(w => new T.Vector2(...w)), [])) m.tri(f.map(i => [v[i][0], alto, v[i][1]]), CIMA, NADA, [topo, topo, topo]);
  }
  for (const [mais, cor] of [[PASSEIO, passeio], [0, cinza]]) for (const r of q.ruas) if (deCarro(r) && !(r.e && mais)) {
    const v = pares(r.p), meia = r.l / 2 + mais, c = mais ? cor : PISOS[r.s] ?? cor;
    for (let i = 1; i < v.length; i++) { const A = quina(v, i - 1), B = quina(v, i), P = (w, N, d) => [w[0] + N[0] * d, 0, w[1] + N[1] * d]; chao.quad([P(v[i - 1], A, meia), P(v[i], B, meia), P(v[i], B, -meia), P(v[i - 1], A, -meia)], CIMA, NADA, [c, c, c, c]); }
  }
  if (m.n) g.add(new T.Mesh(m.geometria(false), mat));
  if (chao.n) { const o = new T.Mesh(chao.geometria(false), matRua); o.renderOrder = -49; g.add(o); }
  return g;
}

export const NEVOA = '#c5dbe6';
export const SOL = new T.Vector3(0.55, 0.62, 0.42).normalize();
const RUIDO = `float al(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+vec2(1,1)),f.x),f.y); }`;
const AVENIDA = new Set(['primary', 'secondary', 'tertiary', 'trunk']);
const pares = p => { const v = []; for (let i = 0; i < p.length; i += 2) v.push([p[i], p[i + 1]]); return v; };

function criarCeu() {
  const o = new T.Mesh(new T.SphereGeometry(1400, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { sol: { value: SOL }, nevoa: { value: new T.Color(NEVOA) } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sol,nevoa; ${RUIDO}
      float nuvem(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*ruido(p); p=p*2.07+3.1; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c=mix(nevoa,vec3(.09,.27,.66),pow(y,.5));
        vec2 q=v.xz/(y+.12)*1.5; float n=smoothstep(.41,.66,nuvem(q)), s=nuvem(q+sol.xz*.12);
        c=mix(c,mix(vec3(1.),vec3(.66,.73,.82),smoothstep(.45,.85,s)),n*.92*smoothstep(.02,.2,y));
        c+=vec3(1.,.85,.6)*(pow(max(dot(v,sol),0.),900.)*3.+pow(max(dot(v,sol),0.),12.)*.13);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  o.renderOrder = -100; o.frustumCulled = false;
  o.onBeforeRender = (_, __, cam) => { o.position.copy(cam.position); o.updateMatrixWorld(); o.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, o.matrixWorld); };
  return o;
}

// O céu e um horizonte simples, vistos do chão, para refletir na água, no vidro e na pintura.
function fotografarCeu(render) {
  const cena = new T.Scene(), alvo = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType }), cor = c => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide });
  const casario = new T.Mesh(new T.CylinderGeometry(300, 300, 34, 32, 1, true).translate(0, 15, 0), cor('#a8937c'));
  cena.add(criarCeu(), casario, new T.Mesh(new T.CircleGeometry(300, 32).rotateX(-Math.PI / 2).translate(0, -2, 0), cor('#6d675f')));
  new T.CubeCamera(0.3, 1800, alvo).update(render, cena);
  return alvo.texture;
}

function pintarFaixas(branca, amarela, mapa, malha) {
  const cruzes = malha.filter(n => n.viz.length > 2), ruas = mapa.ruas.filter(deCarro);
  const perto = (x, z, d) => cruzes.some(n => (n.x - x) ** 2 + (n.z - z) ** 2 < d * d);
  const risco = (c, x, z, ux, uz, comp, larg) => {
    const a = ux * comp / 2, b = uz * comp / 2, p = -uz * larg / 2, q = ux * larg / 2;
    c.quad([x - a + p, z - b + q], [x + a + p, z + b + q], [x + a - p, z + b - q], [x - a - p, z - b - q]);
  };
  const segmentos = ruas.flatMap(r => pares(r.p).slice(1).map(([x, z], i) => { const ax = r.p[i * 2], az = r.p[i * 2 + 1], l = Math.hypot(x - ax, z - az) || 1; return { r, ax, az, l, ux: (x - ax) / l, uz: (z - az) / l }; }));
  for (const r of ruas) if (AVENIDA.has(r.c) && !r.s) { // linha da borda, interrompida nos cruzamentos
    const v = pares(r.p).flatMap(([x, z], i, t) => { if (!i) return [[x, z]]; const [ax, az] = t[i - 1], n = Math.ceil(Math.hypot(x - ax, z - az) / 3); return Array.from({ length: n }, (_, k) => [ax + (x - ax) * (k + 1) / n, az + (z - az) * (k + 1) / n]); });
    for (let i = 1; i < v.length; i++) if (!perto(...v[i], r.l / 2 + 5) && !perto(...v[i - 1], r.l / 2 + 5)) for (const o of [r.l / 2 - 0.5, 0.5 - r.l / 2]) {
      const A = quina(v, i - 1), B = quina(v, i), q = (P, N, d) => [P[0] + N[0] * d, P[1] + N[1] * d];
      branca.quad(q(v[i - 1], A, o - 0.06), q(v[i], B, o - 0.06), q(v[i], B, o + 0.06), q(v[i - 1], A, o + 0.06));
    }
  }
  for (const { r, ax, az, l, ux, uz } of segmentos) {
    if (r.l < 6.5 || r.s) continue; // em calçamento e terra não há faixa pintada
    const { n } = pistas(r);
    for (let s = 2; s < l; s += 6) {
      const x = ax + ux * s, z = az + uz * s;
      if (perto(x, z, r.l / 2 + 6)) continue;
      for (let k = 1; k < n; k++) { const o = -r.l / 2 + r.l * k / n; risco(!r.m && k * 2 === n ? amarela : branca, x - uz * o, z + ux * o, ux, uz, Math.min(3, l), 0.13); }
    }
  }
  // Setas no asfalto das ruas de mão única, uma por faixa de trânsito
  const faixas = pares(mapa.faixas);
  for (const r of ruas) if (r.m && r.s !== 'terra' && r.c !== 'service') for (const { x, z, ux, uz } of andar(r, 36, 14)) {
    if (perto(x, z, r.l / 2 + 5) || faixas.some(f => Math.hypot(f[0] - x, f[1] - z) < 6)) continue;
    for (const o of r.l < 6.5 ? [0] : pistas(r).mao) {
      const q = (s, t) => [x + ux * s - uz * (o + t), z + uz * s + ux * (o + t)];
      branca.quad(q(-1.9, -0.11), q(0.4, -0.11), q(0.4, 0.11), q(-1.9, 0.11)); branca.tri(q(0.3, -0.42), q(1.9, 0), q(0.3, 0.42));
    }
  }
  for (const p of mapa.paradas) if (p.tipo !== 'semaforo') { const { x, z, larg } = linhaDe(p); risco(branca, x, z, p.cz, -p.cx, larg, 0.4); }
  for (const [x, z] of pares(mapa.faixas)) {
    let m = null, d = 6;
    for (const s of segmentos) { const t = Math.max(0, Math.min(s.l, (x - s.ax) * s.ux + (z - s.az) * s.uz)), k = Math.hypot(s.ax + s.ux * t - x, s.az + s.uz * t - z); if (k < d) { d = k; m = { ...s, x: s.ax + s.ux * t, z: s.az + s.uz * t }; } }
    if (m) for (let o = -m.r.l / 2 + 0.6; o < m.r.l / 2 - 0.2; o += 0.95) risco(branca, m.x - m.uz * o, m.z + m.ux * o, m.ux, m.uz, 3, 0.48);
  }
}

const PINTADAS = new Set(['semaforo', 'pare', 'preferencia']);
// Meio e largura da linha de retenção: a rua toda na mão única, a metade da direita na mão dupla
function linhaDe({ x, z, cx, cz, rua: { l, m } }) {
  const o = m ? 0 : l / 4;
  return { x: x - cz * o, z: z + cx * o, larg: (m ? l : l / 2) - 0.8 };
}
// Poste na calçada da direita, ou na da esquerda quando ela não existe. `g` vira a frente para quem chega.
function posteDe({ x, z, cx, cz, rua }, terreno) {
  for (const s of [1, -1]) for (const mais of [0.6, 1.1]) {
    const o = (rua.l / 2 + mais) * s, px = x - cz * o, pz = z + cx * o;
    if (!(terreno.em(px, pz) & (RUA | SOLIDO | AGUA))) return { x: px, z: pz, g: Math.atan2(-cx, -cz), lado: s };
  }
  return null;
}
const LUZES = { vermelho: ['#ff2a1c', 0], amarelo: ['#ffc21a', 1], verde: ['#22e06a', 2] };
const FOCO = 0.34; // distância entre as luzes do semáforo
// Luz acesa de cada semáforo e linha de retenção da mesma cor, que é o que se vê do alto. "PARE" vai escrito no chão e na placa.
function criarLuzes(cena, paradas, corDoSinal, terreno) {
  const sinais = paradas.filter(p => p.tipo === 'semaforo'), pares = paradas.filter(p => p.tipo === 'pare'), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Vector3(), v = new T.Vector3();
  const varios = (geo, mat, n, ordem) => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.renderOrder = ordem; if (n) cena.add(o); return o; };
  const lampada = juntar([[-2.7, 5.45], [0, 3.35]].map(([x, y]) => peca('esfera', [0.13, 0.13, 0.07], [x, y, 0.16], '#ffffff')));
  const luz = varios(lampada, new T.MeshBasicMaterial(), sinais.length, 0), linha = varios(new T.PlaneGeometry(1, 0.7).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), sinais.length, -37);
  const branco = new T.MeshLambertMaterial({ map: texturaTexto('PARE', 256, 128, '#e9e7dc'), transparent: true, depthWrite: false });
  const texto = varios(new T.PlaneGeometry(2.6, 2).rotateX(-Math.PI / 2), branco, pares.length, -37), naPlaca = varios(new T.PlaneGeometry(0.58, 0.3).translate(0, 2.45, 0.05), branco, pares.length, 0);
  const por = (o, i, x, y, z, g, larg = 1) => o.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(T.Object3D.DEFAULT_UP, g), e.set(larg, 1, 1)));
  pares.forEach((p, i) => { const l = linhaDe(p), b = posteDe(p, terreno); if (b) por(naPlaca, i, b.x, 0, b.z, b.g); else naPlaca.setMatrixAt(i, m.makeScale(0, 0, 0)); por(texto, i, l.x - p.cx * 2.2, 0, l.z - p.cz * 2.2, Math.atan2(-p.cx, -p.cz)); });
  const postes = sinais.map(p => posteDe(p, terreno)), antes = sinais.map((p, i) => { const l = linhaDe(p); por(linha, i, l.x, 0, l.z, Math.atan2(-p.cx, -p.cz), l.larg); });
  return t => sinais.forEach((p, i) => {
    const cor = corDoSinal(p, t);
    if (cor === antes[i]) return;
    antes[i] = cor;
    const [hex, k] = LUZES[cor], b = postes[i];
    luz.setColorAt(i, _c.set(hex)); linha.setColorAt(i, _c);
    if (b) por(luz, i, b.x, -k * FOCO, b.z, b.g, b.lado); else luz.setMatrixAt(i, m.makeScale(0, 0, 0));
    luz.instanceMatrix.needsUpdate = luz.instanceColor.needsUpdate = linha.instanceColor.needsUpdate = true;
  });
}

// Direção para o lado da rua no ponto i, esticada na quina para as tiras não quebrarem na curva.
function quina(v, i) {
  const n = k => { const a = v[k], b = v[k + 1]; if (!a || !b) return null; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const p = n(i - 1) ?? n(i), q = n(i) ?? p, k = 1 / Math.max(0.6, 1 + p[0] * q[0] + p[1] * q[1]);
  return [(p[0] + q[0]) * k, (p[1] + q[1]) * k];
}

// Anda pela rua em passos de `passo` metros, contados desde o começo dela.
function* andar(rua, passo, inicio = passo / 2) {
  let falta = inicio;
  const v = pares(rua.p);
  for (let i = 1; i < v.length; i++) {
    const [ax, az] = v[i - 1], l = Math.hypot(v[i][0] - ax, v[i][1] - az), ux = (v[i][0] - ax) / l, uz = (v[i][1] - az) / l;
    for (; falta < l; falta += passo) yield { x: ax + ux * falta, z: az + uz * falta, ux, uz };
    falta -= l;
  }
}

// Rachaduras, remendos, manchas, bueiros e grelhas espalhados pelo asfalto.
function marcarChao(mapa, malha, sorte) {
  const m = new Malha(), faixas = pares(mapa.faixas);
  // [coluna, linha, colunas, comprimento, largura]
  const TIPOS = [[0, 0, 2, 7, 3.4], [2, 0, 2, 6, 3], [0, 1, 1, 2.6, 1.7], [1, 1, 1, 2.6, 2.2], [2, 1, 1, 0.85, 0.85]];
  const por = (x, z, ux, uz, [i, j, n, comp, larg]) => {
    const a = comp / 2, b = larg / 2, q = (s, t) => [x + ux * a * s - uz * b * t, 0, z + uz * a * s + ux * b * t], u0 = i / 4, u1 = (i + n) / 4, w = 1 - j / 2;
    m.quad([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], CIMA, [[u0, w - 0.5], [u1, w - 0.5], [u1, w], [u0, w]], [BRANCO, BRANCO, BRANCO, BRANCO]);
  };
  for (const r of mapa.ruas.filter(deCarro)) {
    if (!r.s) for (const { x, z, ux, uz } of andar(r, 9)) {
      if (faixas.some(f => Math.hypot(f[0] - x, f[1] - z) < 6)) continue;
      const s = sorte(), t = TIPOS[s < 0.34 ? 0 : s < 0.62 ? 1 : s < 0.74 ? 2 : s < 0.88 ? 3 : 4], o = (sorte() - 0.5) * Math.max(0, r.l - t[4] - 0.8), k = sorte() < 0.5 ? 1 : -1;
      por(x - uz * o, z + ux * o, ux * k, uz * k, t);
    }
    if (r.s !== 'terra') for (const { x, z, ux, uz } of andar(r, 42)) for (const k of [1, -1]) if (!malha.some(n => n.viz.length > 2 && Math.hypot(n.x - x, n.z - z) < r.l / 2 + 6)) por(x - uz * k * (r.l / 2 - 0.3), z + ux * k * (r.l / 2 - 0.3), ux, uz, [3, 1, 1, 1, 0.5]);
  }
  return m;
}

// Lugares de carro estacionado, só em rua de mão única e do lado oposto ao do trânsito. Cada um vira obstáculo.
function vagas(mapa, malha, terreno, sorte) {
  const l = [], { cruzes } = mapa, faixas = pares(mapa.faixas);
  // Distância até o eixo mais próximo: um carro na boca de outra rua trancaria a passagem
  const eixo = (x, z) => Math.min(...mapa.nos.flatMap(n => Math.hypot(n.x - x, n.z - z) > 24 ? [] : n.viz.map(({ no, d }) => { const b = malha[no], t = Math.max(0, Math.min(1, ((x - n.x) * (b.x - n.x) + (z - n.z) * (b.z - n.z)) / (d * d))); return Math.hypot(n.x + (b.x - n.x) * t - x, n.z + (b.z - n.z) * t - z); })));
  for (const r of mapa.ruas) {
    if (!deCarro(r) || !r.m || r.l < 6.8 || r.c === 'service') continue;
    for (const { x, z, ux, uz } of andar(r, 6.5)) {
      if (sorte() > 0.2 || cruzes.some(n => Math.hypot(n.x - x, n.z - z) < 14) || faixas.some(f => Math.hypot(f[0] - x, f[1] - z) < 8)) continue;
      const o = r.l / 2 - 1.05, cx = x + uz * o, cz = z - ux * o, canto = (a, b) => [cx + ux * a - uz * b, cz + uz * a + ux * b];
      if ([[2.2, 0], [-2.2, 0]].some(([a, b]) => terreno.em(...canto(a, b)) & (SOLIDO | AGUA)) || [-2, -0.7, 0.7, 2].some(a => eixo(...canto(a, 0)) < 2.2)) continue;
      terreno.poligono([canto(2, -0.8), canto(2, 0.8), canto(-2, 0.8), canto(-2, -0.8)].flat(), SOLIDO);
      l.push({ x: cx, z: cz, h: Math.atan2(ux, uz) });
    }
  }
  return l;
}

function mureta(parte, v, terreno) {
  v.forEach((a, i) => {
    const b = v[(i + 1) % v.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l >= 0.3 && !(terreno.em((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) & RUA)) bloco(parte('tinta', a[0], a[1]), a, b, 0, 0.5, 0.17);
  });
}
// Caixa comprida de `a` a `b`, do chão ou de `y0` até `y1`, sem as pontas
const Z4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
function bloco(m, a, b, y0, y1, meia, tom = '#e8e2d2', baixo = '#c9c1ae') {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * meia, nz = (b[0] - a[0]) / l * meia, cor = rgb(tom), sombra = rgb(baixo);
  for (const s of [1, -1]) m.quad([[a[0] + nx * s, y0, a[1] + nz * s], [b[0] + nx * s, y0, b[1] + nz * s], [b[0] + nx * s, y1, b[1] + nz * s], [a[0] + nx * s, y1, a[1] + nz * s]], [nx * s / meia, 0, nz * s / meia], Z4, [sombra, sombra, cor, cor]);
  m.quad([[a[0] + nx, y1, a[1] + nz], [b[0] + nx, y1, b[1] + nz], [b[0] - nx, y1, b[1] - nz], [a[0] - nx, y1, a[1] - nz]], CIMA, Z4, [cor, cor, cor, cor]);
}
// Parte uma linha em segmentos de até `max` metros
const pedacos = (v, max) => v.slice(1).flatMap((b, i) => { const a = v[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max), em = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; return Array.from({ length: n }, (_, k) => [em(k), em(k + 1)]); });
function muro(parte, { a, b, h = 2.4 }) {
  const m = parte('tinta', a[0], a[1]);
  bloco(m, a, b, 0, h, 0.1, '#e6dfcf', '#b9ae99'); bloco(m, a, b, h, h + 0.08, 0.16, '#c4bba8', '#a89f8d');
}
function grade(parte, { a, b, h = 2 }) {
  const m = parte('tinta', a[0], a[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, FERRO = '#4c6257', em = s => [a[0] + ux * s, a[1] + uz * s];
  bloco(m, a, b, 0, 0.25, 0.1); bloco(m, a, b, h - 0.12, h - 0.05, 0.03, FERRO, FERRO); bloco(m, a, b, 0.4, 0.46, 0.03, FERRO, FERRO);
  for (let s = 0.05; s < l; s += 2.4) bloco(m, em(s - 0.05), em(s + 0.05), 0, h, 0.05, FERRO, FERRO);
  const d = parte('detalhe', a[0], a[1]);
  for (let s = 0.3; s < l; s += 0.3) bloco(d, em(s - 0.012), em(s + 0.012), 0.25, h - 0.1, 0.012, FERRO, FERRO);
}

// Parede de `y0` a `y1`, com a textura repetida em vãos inteiros. `n` aponta para fora.
function parede(parte, mat, a, b, y0, y1, vao, alturaVao, tom, baixo = 1) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (l < 0.05) return;
  const u = vao ? Math.max(1, Math.round(l / vao)) : l / 4, v = vao ? Math.max(1, Math.round((y1 - y0) / alturaVao)) : (y1 - y0) / 4;
  const n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], cb = rgb(tom, baixo), ct = rgb(tom);
  // de fora, `b` fica à esquerda
  parte(mat, a[0], a[1]).quad([[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]], n, [[0, 0], [u, 0], [u, v], [0, v]], [cb, cb, ct, ct]);
}
function orientar(v) {
  let s = 0;
  v.forEach((a, i) => { const b = v[(i + 1) % v.length]; s += a[0] * b[1] - b[0] * a[1]; });
  return s < 0 ? v.reverse() : v;
}
function laje(parte, v, y, tom, normal = CIMA) {
  const c = rgb(tom), m = parte('liso', v[0][0], v[0][1]);
  for (const f of T.ShapeUtils.triangulateShape(v.map(q => new T.Vector2(...q)), [])) m.tri(f.map(i => [v[i][0], y, v[i][1]]), normal, f.map(i => [v[i][0] / 5, v[i][1] / 5]), [c, c, c]);
}

// Parede vista da rua: `P(x, y, fora)` conta da esquerda para a direita, em metros.
function plano(a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (a[0] - b[0]) / l, uz = (a[1] - b[1]) / l, n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l];
  return { l, n, u: [ux, 0, uz], P: (x, y, d = 0) => [b[0] + ux * x + n[0] * d, y, b[1] + uz * x + n[2] * d] };
}
const NADA = [[0, 0], [0, 0], [0, 0], [0, 0]];
// Caixa presa à parede, sem as costas
function saliencia(m, { P, n, u }, x0, x1, y0, y1, d, hex, d0 = 0) {
  const c = rgb(hex), k = [c, c, c, c], menos = u.map(v => -v);
  m.quad([P(x0, y0, d), P(x1, y0, d), P(x1, y1, d), P(x0, y1, d)], n, NADA, k);
  m.quad([P(x0, y1, d0), P(x1, y1, d0), P(x1, y1, d), P(x0, y1, d)], CIMA, NADA, k);
  m.quad([P(x0, y0, d0), P(x1, y0, d0), P(x1, y0, d), P(x0, y0, d)], [0, -1, 0], NADA, k);
  m.quad([P(x0, y0, d0), P(x0, y0, d), P(x0, y1, d), P(x0, y1, d0)], menos, NADA, k);
  m.quad([P(x1, y0, d0), P(x1, y0, d), P(x1, y1, d), P(x1, y1, d0)], u, NADA, k);
}
const LINHA = { porta: 0, janela: 1, portao: 2, vitrine: 3, enrolar: 3, varanda: 0 };

// Portas, janelas, molduras, toldos e varandas de um andar da parede a-b.
function fachada(parte, a, b, y0, tipo, estilo, sorte) {
  const f = plano(a, b), m = parte('detalhe', a[0], a[1]), vao = parte('abertura', a[0], a[1]), modulos = Math.max(1, Math.round(f.l / 9)), larg = f.l / modulos;
  for (let k = 0; k < modulos; k++) for (const o of planejarAndar(larg, tipo, estilo, sorte)) {
    const x0 = k * larg + o.x, x1 = x0 + o.l, yb = y0 + o.y, yt = yb + o.a, i = o.tipo === 'enrolar' ? 3 : o.tipo === 'vitrine' ? o.modelo % 3 : o.tipo === 'varanda' ? 2 : o.modelo, w = 1 - LINHA[o.tipo] / 4, e = 0.004;
    vao.quad([f.P(x0, yb, 0.03), f.P(x1, yb, 0.03), f.P(x1, yt, 0.03), f.P(x0, yt, 0.03)], f.n, [[i / 4 + e, w - 0.25 + e], [(i + 1) / 4 - e, w - 0.25 + e], [(i + 1) / 4 - e, w - e], [i / 4 + e, w - e]], [BRANCO, BRANCO, BRANCO, BRANCO]);
    const g = 0.09, c = estilo.moldura;
    saliencia(m, f, x0 - g, x0, yb, yt, 0.1, c); saliencia(m, f, x1, x1 + g, yb, yt, 0.1, c); saliencia(m, f, x0 - g, x1 + g, yt, yt + g, 0.13, c);
    if (o.tipo === 'janela') saliencia(m, f, x0 - 0.15, x1 + 0.15, yb - 0.09, yb, 0.2, c);
    if (o.tipo === 'janela' && tipo === 'andar' && sorte() < 0.25) { saliencia(m, f, x0 + 0.3, x1 - 0.3, yb - 0.62, yb - 0.16, 0.36, '#e3e3de'); saliencia(m, f, x0 + 0.42, x1 - 0.55, yb - 0.55, yb - 0.23, 0.37, '#5d6266'); }
    if (o.tipo === 'porta') saliencia(m, f, x0 - 0.15, x1 + 0.15, 0, 0.07, 0.4, '#a59f92');
    if (tipo === 'casa' && o.tipo === 'porta' && estilo.modelo < 2) saliencia(m, f, x0 - 0.35, x1 + 0.35, yt + 0.14, yt + 0.24, 0.75, estilo.barrado ?? c);
    if (o.tipo === 'varanda') {
      saliencia(m, f, x0 - 0.5, x1 + 0.5, y0 - 0.16, y0, 0.95, c); saliencia(m, f, x0 - 0.5, x1 + 0.5, y0 + 0.92, y0 + 0.98, 0.95, '#3b3f42', 0.89);
      for (let q = x0 - 0.48; q < x1 + 0.5; q += 0.17) saliencia(m, f, q, q + 0.025, y0, y0 + 0.92, 0.93, '#3b3f42', 0.905);
      for (const q of [x0 - 0.5, x1 + 0.44]) saliencia(m, f, q, q + 0.06, y0 + 0.92, y0 + 0.98, 0.95, '#3b3f42');
    }
    if (tipo === 'loja' && o.tipo !== 'porta') { // toldo listrado, com as costas à vista de quem passa embaixo
      const n = Math.round(o.l / 0.32), N = [f.n[0] * 0.5, 0.87, f.n[2] * 0.5], baixo = N.map(v => -v);
      for (let q = 0; q < n; q++) {
        const s0 = x0 - 0.1 + (o.l + 0.2) * q / n, s1 = x0 - 0.1 + (o.l + 0.2) * (q + 1) / n, cor = rgb(q % 2 ? '#f3efe4' : estilo.toldo), k4 = [cor, cor, cor, cor], t = [f.P(s0, yt + 0.28, 0.05), f.P(s1, yt + 0.28, 0.05), f.P(s1, yt - 0.12, 1.05), f.P(s0, yt - 0.12, 1.05)];
        m.quad(t, N, NADA, k4); m.quad(t, baixo, NADA, k4);
        m.quad([f.P(s0, yt - 0.3, 1.05), f.P(s1, yt - 0.3, 1.05), f.P(s1, yt - 0.12, 1.05), f.P(s0, yt - 0.12, 1.05)], f.n, NADA, k4);
      }
    }
  }
}

function* predio(parte, p, sorte, terreno) {
  const v = orientar(pares(p.p)), base = p.b ?? 0, comum = sorte() < 0.5 ? 1 : 2;
  const area = Math.abs(T.ShapeUtils.area(v.map(q => new T.Vector2(...q))));
  const h = p.h ?? (p.t === 'roof' ? 4.5 : area < 60 ? 3.4 : area > 900 ? 7 : comum * 3.2 + 0.4), torre = h > 14, estilo = sortearEstilo(sorte);
  const tom = p.cor ?? (torre ? TORRES[Math.floor(sorte() * TORRES.length)] : estilo.tom);
  if (p.t === 'roof') { // cobertura sem paredes
    for (const [i, a] of v.entries()) { parede(parte, 'liso', a, v[(i + 1) % v.length], h - 0.5, h, 0, 0, '#e9e6de'); if (i % 3 === 0) parede(parte, 'liso', a, [a[0] + 0.3, a[1]], 0, h - 0.5, 0, 0, '#cfcabd'); }
    laje(parte, v, h, '#d5d2c8'); laje(parte, v, h - 0.5, '#a9a59b', [0, -1, 0]);
    return;
  }
  const casinha = p.t === 'house' || p.t === 'residential' || area < 60, terreo = base ? 0 : 3.3;
  for (const [i, a] of v.entries()) {
    const b = v[(i + 1) % v.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), cheia = l > 3.2;
    if (l < 0.05) continue;
    yield;
    const faixa = torre && !p.cor && i % 4 === 0 ? (sorte() < 0.5 ? '#a34f44' : '#5f676d') : tom, f = plano(a, b), [mx, , mz] = f.P(l / 2, 0, 4), rua = cheia && terreno.em(mx, mz) & (RUA | CALCADA), m = parte('detalhe', a[0], a[1]);
    if (terreo) {
      parede(parte, 'liso', a, b, 0, Math.min(terreo, h), 0, 0, tom, 0.78);
      if (cheia && h > 3) fachada(parte, a, b, 0, rua && !casinha ? 'loja' : 'casa', estilo, sorte);
    }
    if (h - terreo > 1.5) parede(parte, !cheia ? 'liso' : torre ? 'apto' : 'casaAndar', a, b, base || terreo, h, cheia ? 3.8 : 0, 3.1, cheia ? tom : faixa);
    else if (h > terreo) parede(parte, 'liso', a, b, base || terreo, h, 0, 0, tom);
    parede(parte, 'liso', a, b, h, h + 0.7, 0, 0, torre ? '#f4f1ea' : tom);
    saliencia(m, f, 0, l, h + 0.6, h + 0.75, 0.14, '#ece8dd');
    if (terreo && h - terreo > 1.5) saliencia(m, f, 0, l, terreo - 0.08, terreo + 0.08, 0.1, '#ece8dd');
  }
  laje(parte, v, h + 0.05, p.topo ?? '#b9b5ab');
  if (base) laje(parte, v, base, '#8f8c84', [0, -1, 0]);
  if (torre) { // casa de máquinas no topo
    const cx = v.reduce((s, q) => s + q[0], 0) / v.length, cz = v.reduce((s, q) => s + q[1], 0) / v.length;
    const c = v.map(([x, z]) => [cx + (x - cx) * 0.42, cz + (z - cz) * 0.42]);
    c.forEach((a, i) => parede(parte, 'liso', a, c[(i + 1) % c.length], h, h + 5, 0, 0, tom));
    laje(parte, c, h + 5, '#b9b5ab');
  }
}

// Quiosque de praia: balcão baixo, colunas de madeira e telhado em ponta, aberto dos lados.
function quiosque(parte, { p, h }, sorte) {
  const v = orientar(pares(p)), cx = v.reduce((s, q) => s + q[0], 0) / v.length, cz = v.reduce((s, q) => s + q[1], 0) / v.length, balcao = ['#c65a3e', '#3f8a8c', '#d9a441', '#7a9a55'][Math.floor(sorte() * 4)], madeira = rgb('#6b4a35'), telha = parte('telha', cx, cz), m = parte('detalhe', cx, cz);
  const r = Math.min(...v.map((a, i) => { const b = v[(i + 1) % v.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((cx - a[0]) * (b[1] - a[1]) - (cz - a[1]) * (b[0] - a[0])) / l; })), alt = Math.max(1, r * 0.55);
  const beira = v.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / l * 0.9, z + (z - cz) / l * 0.9]; });
  const miolo = v.map(([x, z]) => [cx + (x - cx) * 0.5, cz + (z - cz) * 0.5]); // a cozinha
  v.forEach((a, i) => {
    parede(parte, 'liso', miolo[i], miolo[(i + 1) % v.length], 0, h, 0, 0, '#ddd2b8');
    const b = v[(i + 1) % v.length], f = plano(a, b), [c, d] = [beira[i], beira[(i + 1) % v.length]], q = plano(c, d);
    if (f.l < 0.3) return;
    parede(parte, 'liso', a, b, 0, 1.05, 0, 0, balcao); saliencia(m, f, 0, f.l, 1.05, 1.13, 0.2, '#e9e2d0', -0.3);
    for (const s of f.l > 5 ? [0, f.l / 2 - 0.08] : [0]) saliencia(m, f, s, s + 0.16, 0, h, 0.05, '#7d5a3e', -0.11);
    const inc = Math.hypot(alt, r), n = [q.n[0] * alt / inc, r / inc, q.n[2] * alt / inc];
    telha.tri([[c[0], h - 0.12, c[1]], [d[0], h - 0.12, d[1]], [cx, h + alt, cz]], n, [[0, 0], [q.l / 2, 0], [q.l / 4, inc / 2]], [BRANCO, BRANCO, BRANCO]);
    m.tri([[c[0], h - 0.13, c[1]], [d[0], h - 0.13, d[1]], [cx, h - 0.13, cz]], [0, -1, 0], NADA.slice(1), [madeira, madeira, madeira]);
  });
}

function casa(parte, { p, h, loja, porta, fora, topo: visto }, sorte, vizinho, telhados) {
  // cantos: [0]-[1] é a frente, [2]-[3] o fundo
  const c = pares(p), v = orientar([...c]), estilo = sortearEstilo(sorte, vizinho), { tom } = estilo, telhado = !loja && (visto ? visto === TELHADOS[1] : estilo.topo === 'telhado'), lateral = sorte() < 0.5, alto = h > 4 ? h : 3.2;
  const frente = (a, b) => (a === c[0] && b === c[1]) || (a === c[1] && b === c[0]);
  const fundo = (a, b) => (a === c[2] && b === c[3]) || (a === c[3] && b === c[2]);
  v.forEach((a, i) => {
    const b = v[(i + 1) % 4], f = frente(a, b), abre = fundo(a, b) || lateral, m = parte('detalhe', a[0], a[1]), pl = plano(a, b);
    parede(parte, !f && abre ? 'casaAndar' : 'liso', a, b, 0, 3.2, !f && abre ? 4 : 0, 3.2, tom, 0.78);
    if (h > 4) parede(parte, !f && abre ? 'casaAndar' : 'liso', a, b, 3.2, h, !f && abre ? 3.6 : 0, 3.2, tom);
    if (!telhado) parede(parte, 'liso', a, b, alto, alto + 0.8, 0, 0, tom);
    if (!f) return;
    if (estilo.barrado) { // faixa de outra cor embaixo, aberta onde há porta
      const y = loja ? 0.5 : 0.85, k = rgb(estilo.barrado), q = [k, k, k, k];
      parte('liso', a[0], a[1]).quad([pl.P(0, 0, 0.015), pl.P(pl.l, 0, 0.015), pl.P(pl.l, y, 0.015), pl.P(0, y, 0.015)], pl.n, [[0, 0], [pl.l / 4, 0], [pl.l / 4, 0.2], [0, 0.2]], q);
    }
    for (let y = 0; y + 3 < h || !y; y += 3.2) { fachada(parte, a, b, y, y ? (loja ? 'sobreloja' : 'andar') : loja ? 'loja' : 'casa', estilo, sorte); if (y) saliencia(m, pl, 0, pl.l, y - 0.09, y + 0.05, 0.1, estilo.moldura); }
    if (telhado) return;
    const topo = alto + 0.8, L = pl.l; // platibanda: o arremate de cima da fachada
    saliencia(m, pl, 0, L, topo - 0.16, topo + 0.02, 0.16, estilo.moldura); saliencia(m, pl, 0, L, alto - 0.04, alto + 0.06, 0.09, estilo.moldura);
    const alvo = parte('liso', a[0], a[1]), chapa = (pts, n) => { const k = rgb(tom); for (let j = 2; j < pts.length; j++) alvo.tri([pts[0], pts[j - 1], pts[j]], n, NADA.slice(1), [k, k, k]); };
    const perfil = estilo.topo === 'degrau' ? [[L * 0.25, 0], [L * 0.75, 0], [L * 0.75, 0.55], [L * 0.25, 0.55]] : estilo.topo === 'frontao' ? [[L * 0.12, 0], [L * 0.88, 0], [L / 2, 0.95]] : null;
    if (perfil) { for (const [d, s] of [[0, 1], [-0.18, -1]]) chapa(perfil.map(([x, y]) => pl.P(x, topo + y, d)), pl.n.map(q => q * s)); if (estilo.topo === 'degrau') saliencia(m, pl, L * 0.25 - 0.06, L * 0.75 + 0.06, topo + 0.5, topo + 0.62, 0.1, estilo.moldura, -0.2); }
  });
  if (telhado) quatroAguas(parte, c, alto);
  else {
    laje(parte, v, alto + 0.05, visto ?? '#b5aea2');
    if (sorte() < 0.6) telhados.push({ x: c[2][0] * 0.35 + c[0][0] * 0.65, z: c[2][1] * 0.35 + c[0][1] * 0.65, y: alto, g: sorte() * 6, s: 1 });
  }
  if (loja) {
    const [tx, tz] = [fora[1], -fora[0]], L = 2.1, i = Math.floor(sorte() * 16), u = (i % 2) / 2, w = 1 - Math.floor(i / 2) / 8, [x, z] = [porta[0] + fora[0] * 0.2, porta[1] + fora[1] * 0.2], y = alto > 4 ? 2.95 : 3.0;
    parte('placa', x, z).quad([[x - tx * L, y, z - tz * L], [x + tx * L, y, z + tz * L], [x + tx * L, y + 0.85, z + tz * L], [x - tx * L, y + 0.85, z - tz * L]], [fora[0], 0, fora[1]], [[u, w - 0.125], [u + 0.5, w - 0.125], [u + 0.5, w], [u, w]], [BRANCO, BRANCO, BRANCO, BRANCO]);
  }
  return estilo;
}

function quatroAguas(parte, c, h) {
  const meio = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], cx = (c[0][0] + c[2][0]) / 2, cz = (c[0][1] + c[2][1]) / 2;
  const b = c.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + (x - cx) / l * 0.55, z + (z - cz) / l * 0.55]; });
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const [e, f, g, i] = d(b[0], b[1]) > d(b[1], b[2]) ? b : [b[1], b[2], b[3], b[0]]; // e-f é o lado comprido
  const alt = d(f, g) * 0.24, r = d(f, g) / 2 / d(e, f), c1 = meio(e, i, 0.5), c2 = meio(f, g, 0.5), t1 = meio(c1, c2, r), t2 = meio(c1, c2, 1 - r), y = h - 0.02;
  const m = parte('telha', cx, cz), tom = BRANCO, agua = d(f, g) / 2;
  const P = (q, a) => [q[0], y + a, q[1]];
  const lado = (a, b2, topo) => {
    const l = d(a, b2), n = [(b2[1] - a[1]) / l, 0, -(b2[0] - a[0]) / l];
    if ((cx - a[0]) * n[0] + (cz - a[1]) * n[2] > 0) { n[0] *= -1; n[2] *= -1; }
    const N = Math.hypot(alt, agua); n[0] *= alt / N; n[2] *= alt / N; n[1] = agua / N;
    if (topo.length === 1) m.tri([P(a, 0), P(b2, 0), P(topo[0], alt)], n, [[0, 0], [l / 2, 0], [l / 4, agua / 2]], [tom, tom, tom]);
    else m.quad([P(a, 0), P(b2, 0), P(topo[1], alt), P(topo[0], alt)], n, [[0, 0], [l / 2, 0], [(l - agua) / 2, agua / 2], [agua / 2, agua / 2]], [tom, tom, tom, tom]);
  };
  const d3 = parte('detalhe', c[0][0], c[0][1]), k = rgb('#6b4a35'), madeira = [k, k, k, k]; // testeira do beiral e forro
  [[e, f], [f, g], [g, i], [i, e]].forEach(([p, q]) => {
    const l = d(p, q), n = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l];
    if ((cx - p[0]) * n[0] + (cz - p[1]) * n[2] > 0) { n[0] *= -1; n[2] *= -1; }
    d3.quad([[p[0], y - 0.14, p[1]], [q[0], y - 0.14, q[1]], [q[0], y + 0.03, q[1]], [p[0], y + 0.03, p[1]]], n, NADA, madeira);
  });
  d3.quad([e, f, g, i].map(q => [q[0], y - 0.14, q[1]]), [0, -1, 0], NADA, madeira);
  lado(e, f, [t1, t2]); lado(g, i, [t2, t1]); lado(f, g, [t2]); lado(i, e, [t1]);
}

// Leva a textura da peça para uma casa do quadro de plantas: [u, v, largura, altura].
function vestir(g, [u, v, l, a]) {
  const t = g.attributes.uv;
  for (let i = 0; i < t.count; i++) t.setXY(i, u + Math.min(1, Math.max(0, t.getX(i))) * l, v + Math.min(1, Math.max(0, t.getY(i))) * a);
  return g;
}
const RAMO = [0.01, 0.02, 0.48, 0.96], FECHADA = [0.52, 0.02, 0.2, 0.44], CASCA = [0.77, 0.02, 0.2, 0.44];
const galho = (...b) => vestir(barra(...b), CASCA);

// Copa: miolo escuro cercado de ramos soltos. A luz segue o contorno da copa toda, não o de cada ramo.
function copa(bolas, escuro, claro, sorte) {
  const p = [], y0 = Math.min(...bolas.map(b => b[1] - b[3])), y1 = Math.max(...bolas.map(b => b[1] + b[3])), meio = new T.Vector3(0, (y0 + y1) / 2 - 0.8, 0), v = new T.Vector3(), A = new T.Color(escuro), B = new T.Color(claro);
  const sombrear = (g, luz) => {
    const o = g.attributes.position, c = new Float32Array(o.count * 3);
    for (let i = 0; i < o.count; i++) {
      v.fromBufferAttribute(o, i); const k = Math.min(1, Math.max(0, (v.y - y0) / (y1 - y0)));
      _c.copy(A).lerp(B, k).multiplyScalar(luz * (0.75 + 0.35 * k)).toArray(c, i * 3);
      g.attributes.normal.setXYZ(i, ...v.sub(meio).normalize());
    }
    return g.setAttribute('color', new T.BufferAttribute(c, 3));
  };
  for (const [x, y, z, r] of bolas) {
    p.push(sombrear(vestir(new T.IcosahedronGeometry(r * 0.78, 0).scale(1, 0.8, 1).translate(x, y, z), FECHADA), 0.62));
    for (let i = 0, n = Math.round(9 + r * 6); i < n; i++) {
      const h = 1 - 2 * (i + 0.5) / n, a = i * 2.4 + x, q = Math.sqrt(1 - h * h), para = new T.Vector3(Math.cos(a) * q, h * 0.8, Math.sin(a) * q), t = r * (1.15 + sorte() * 0.4);
      const g = new T.PlaneGeometry(t, t).toNonIndexed().rotateZ(sorte() * 6.3);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), para.clone().add(new T.Vector3(sorte() - 0.5, sorte() - 0.5, sorte() - 0.5).multiplyScalar(1.1)).normalize()));
      p.push(sombrear(vestir(g.translate(x + para.x * r * 0.78, y + para.y * r * 0.78, z + para.z * r * 0.78), RAMO), 0.85 + sorte() * 0.35));
    }
  }
  return p;
}

function modelosDeArvore(sorte) {
  const T1 = '#94795e';
  const larga = (e, c) => juntar([galho([0, 0, 0], [0.12, 2.1, 0.05], 0.24, T1, 0.16), galho([0.1, 2, 0], [1.5, 3.7, 0.5], 0.11, T1, 0.05), galho([0.1, 2, 0], [-1.3, 3.6, -0.6], 0.11, T1, 0.05), galho([0.1, 2, 0], [0.2, 3.9, -1.1], 0.09, T1, 0.04), galho([0.1, 2, 0], [-0.2, 3.8, 1.2], 0.09, T1, 0.04),
    ...copa([[0, 4.7, 0, 1.55], [1.7, 4.1, 0.5, 1.15], [-1.6, 4.05, -0.6, 1.2], [0.2, 4.1, -1.6, 1.05], [-0.2, 4.0, 1.6, 1.1]], e, c, sorte)], ['uv']);
  const alta = (e, c) => juntar([galho([0, 0, 0], [0.05, 2.8, 0], 0.2, T1, 0.13), galho([0, 2.6, 0], [0.7, 4.2, 0.3], 0.09, T1, 0.04), galho([0, 2.6, 0], [-0.7, 4, -0.2], 0.09, T1, 0.04),
    ...copa([[0, 5.6, 0, 1.3], [0.75, 4.4, 0.4, 1.2], [-0.8, 4.3, -0.3, 1.2], [0.1, 3.9, -0.7, 0.95]], e, c, sorte)], ['uv']);
  // `torto`: quanto o vento da praia deitou o tronco
  const palma = (tronco, torto, verdes, grosso) => {
    const T3 = [[0, 0], [torto * 0.18, 3.4], [torto * 0.62, 7.3], [torto * 0.75, 8.2]].map(([x, y]) => [x, y, 0]), pecas = [galho(T3[0], T3[1], 0.25 * grosso, tronco, 0.17 * grosso), galho(T3[1], T3[2], 0.17 * grosso, tronco, 0.14 * grosso), galho(T3[2], T3[3], 0.16 * grosso, torto ? tronco : '#7f9a55', 0.08)];
    for (let i = 0; i < 15; i++) { // cada folha é uma tira dobrada em V
      const a = i * 2.4, sobe = i < 6 ? 1.25 : 0.5, cai = i < 6 ? 1.1 : 2.1, L = 2.9, larg = 0.62, pos = [], uv = [], cor = [], nor = [], q = k => { const t = k / 5; return [torto * 0.75 + Math.cos(a) * t * L, 8.1 + sobe * Math.sin(t * 2.4) - t * t * cai, Math.sin(a) * t * L, t]; };
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
        const [A, B] = [q(k), q(k + 1)], fora = P => [P[0] - Math.sin(a) * larg * s, P[1] - 0.24, P[2] + Math.cos(a) * larg * s, P[3]];
        for (const [P, v] of [[A, 0], [B, 0], [fora(B), 1], [A, 0], [fora(B), 1], [fora(A), 1]]) { pos.push(P[0], P[1], P[2]); uv.push(0.505 + P[3] * 0.49, 0.75 + v * s * 0.24); nor.push(Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35); cor.push(...rgb(verdes[i % 2], 0.75 + P[3] * 0.35)); }
      }
      const g = new T.BufferGeometry();
      for (const [n, d, t] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', cor, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(d, t));
      pecas.push(g);
    }
    return juntar(pecas, ['uv']);
  };
  const moita = juntar(copa([[0, 0.35, 0, 0.6], [0.6, 0.25, 0.3, 0.42]], '#6f7d3f', '#b0b266', sorte), ['uv']);
  return [larga('#5f8240', '#9dbb62'), alta('#557a45', '#90b061'), larga('#d09a2c', '#f3c945'), larga('#c06a96', '#e59abb'), palma('#cdc2ae', 0, ['#5f8a3c', '#79a04c'], 1), moita, larga('#b9b8a4', '#f7f5ec'), larga('#7566a8', '#ab9bd6'), larga('#a8402a', '#e8643a'), palma('#a08a70', 2.2, ['#6b9138', '#8caa4c'], 0.75),
    juntar([galho([0, 0, 0], [0.1, 3, 0], 0.24, T1, 0.14), ...copa([[0, 4.6, 0, 2.2]], '#4f7638', '#8fb058', sorte)], ['uv'])];
}

// Onde a moto está, visto da câmera de cima. Zero na câmera da rua.
export const MOTO_VISTA = { value: new T.Vector3() };

const FOLHAS = () => {
  const m = new T.MeshLambertMaterial({ map: texturaPlantas(), vertexColors: true, side: T.DoubleSide, alphaTest: 0.4 });
  // As duas faces do ramo recebem a mesma luz: sem isto metade das folhas fica preta
  m.onBeforeCompile = s => { s.uniforms.motoVista = MOTO_VISTA; s.fragmentShader = ('uniform vec3 motoVista;\n' + s.fragmentShader).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
    // Copa e tronco entre a câmera e a moto se desfazem em pontinhos, para não tapar o caminho
    .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nfloat some = smoothstep(5., 9., length(vViewPosition)), ateMoto = length(motoVista);\nif (ateMoto > 0.) { vec3 r = motoVista / ateMoto; float k = dot(-vViewPosition, r); if (k < ateMoto - .3) some = min(some, smoothstep(2.5, 5.5, length(-vViewPosition - r * k))); }\nif (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > some) discard;'); };
  return m;
};

function espalhar(cena, geo, lista, mat, somem, ate) {
  const blocos = new Map(), m = new T.Matrix4(), q = new T.Quaternion();
  for (const a of lista) { const k = somem ? `${Math.floor(a.x / MIUDO)}|${Math.floor(a.z / MIUDO)}` : ''; if (!blocos.has(k)) blocos.set(k, []); blocos.get(k).push(a); }
  for (const [k, l] of blocos) {
    const o = new T.InstancedMesh(geo, mat, l.length), [i, j] = k.split('|');
    l.forEach((a, n) => o.setMatrixAt(n, m.compose(new T.Vector3(a.x, a.y ?? 0, a.z), q.setFromEuler(new T.Euler(0, a.g, 0)), new T.Vector3().setScalar(a.s ?? 1))));
    o.castShadow = o.receiveShadow = true;
    somem?.push({ o, x: (+i + 0.5) * MIUDO, z: (+j + 0.5) * MIUDO, ate });
    cena.add(o);
  }
}

const MOITA = 5, PALMEIRA = 4, COQUEIRO = 9, DA_MATA = 10, // a da mata é leve: são centenas à vista
  FLOR = { 4: 2, 5: 3, 6: 6, 7: 7, 8: 8 }; // modelo de cada cor de flor; os algarismos são os de `especies`, no mapa
function plantar(cena, mapa, { modelos, folhas, agua }, terreno, sorte, lugares, somem, perto) {
  const por = modelos.map(() => []);
  // Canteiro sem árvore no mapa ganha algumas inventadas, no meio dele
  const noCanteiro = mapa.canteiros.flatMap(([a, , [x, z], d]) => Math.hypot(d[0] - a[0], d[1] - a[1]) > 0.8 && sorte() < 0.15 && !mapa.arvores.some(o => Math.hypot(o[0] - x, o[1] - z) < 15) ? [[x, z, '0']] : []);
  for (const [x, z, e] of [...mapa.arvores, ...noCanteiro]) {
    if (terreno.em(x, z) & (RUA | SOLIDO) || lugares.some(l => Math.hypot(l.x - x, l.z - z) < 8)) continue; // não esconde os marcos
    const beira = agua.some(a => Math.hypot(a[0] - x, a[1] - z) < 22), s = sorte();
    // Sem espécie no mapa, o jogo inventa. Das que dão flor, metade está florida.
    const tipo = e === '0' && terreno.naPraia(x, z) ? s < 0.93 ? COQUEIRO : 0 : e === '0' ? s < (beira ? 0.42 : 0.12) ? PALMEIRA : s < 0.62 ? 0 : s < 0.86 ? 1 : s < 0.95 ? 2 : 3 : e === '2' || e === '3' ? PALMEIRA : FLOR[e] && s < 0.5 ? FLOR[e] : s < 0.8 ? 0 : 1;
    por[tipo].push({ x, z, g: sorte() * 6.3, s: e === '2' ? 1.4 + sorte() * 0.4 : 0.8 + sorte() * 0.5 }); // a palmeira-imperial passa de 12 m
  }
  // Quintais: árvores inventadas nos vazios das quadras e, quando há foto, só onde ela vê planta. Mais tentativas, mesmo limite.
  for (let i = 0, n = 0; i < (terreno.verde ? 200 : 42) && n < 42; i++) {
    const x = mapa.x + (sorte() - 0.5) * QUADRA, z = mapa.z + (sorte() - 0.5) * QUADRA;
    if (terreno.temVerde(x, z) && [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => terreno.em(x + a, z + b) === 0)) { n++; por[sorte() < 0.12 ? 4 : sorte() < 0.6 ? 0 : 1].push({ x, z, g: sorte() * 6.3, s: 0.7 + sorte() * 0.4 }); }
  }
  // Onde o satélite vê mata, árvores juntas; onde vê mato, moitas
  const { lado } = terreno.chao, meia = QUADRA / 2;
  for (let a = lado / 2 - meia; a < meia; a += lado) for (let b = lado / 2 - meia; b < meia; b += lado) {
    const c = terreno.chaoEm(mapa.x + a, mapa.z + b);
    if (c !== '1' && c !== '2' || sorte() < 0.4) continue;
    const x = mapa.x + a + (sorte() - 0.5) * lado, z = mapa.z + b + (sorte() - 0.5) * lado;
    // A mata que o satélite vê fica também dentro de parque e bosque, menos onde o mapa já marca as árvores
    const chao = c === '2' && !terreno.naPraia(x, z) && !mapa.arvores.some(o => Math.hypot(o[0] - x, o[1] - z) < 7) ? VERDE : 0;
    if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([i, j]) => !(terreno.em(x + i, z + j) & ~chao))) por[c === '1' ? MOITA : chao ? DA_MATA : sorte() < 0.6 ? 0 : 1].push({ x, z, g: sorte() * 6.3, s: (0.7 + sorte() * 0.6) * (chao ? 1.5 : 1) });
  }
  por.forEach((l, i) => l.length && espalhar(cena, modelos[i], l, folhas, i === MOITA ? somem : null, perto));
}

// Postes com fios, lixeiras, bancos, jardineiras, orelhões, placas e caixas-d'água.
function modelosDeMoveis() {
  const CONCRETO = '#a5a39c', FERRO = '#4a5054', MADEIRA = '#8a5f3c';
  const fustes = [barra([0, 0, 0], [0, 8.4, 0], 0.16, CONCRETO, 0.1), peca('caixa', [1.9, 0.12, 0.1], [0, 7.9, 0.1], '#7d6a55'), ...[-0.85, 0.35, 0.85].map(x => peca('cilindro', [0.04, 0.05, 0.16], [x, 8.03, 0.1], '#c9c4b8')), peca('caixa', [0.2, 0.3, 0.12], [0, 3.1, 0.18], '#8f9499')].map((g, i) => i && i < 5 ? g.rotateY(Math.PI / 2) : g);
  // Chapa de placa com `n` lados: 8 no "pare", 3 (de ponta para baixo) na preferência
  const chapa = (n, r, z, hex) => tubo([[0, 0, 0, r], [0, 0, z, r]], hex, n).rotateZ(n === 8 ? Math.PI / 8 : -Math.PI / 2).translate(0, 2.45, 0);
  const cabeca = (x, y) => [peca('caixa', [0.4, 1.16, 0.22], [x, y - FOCO, 0.03], '#1f2224'), ...[0, 1, 2].map(k => peca('esfera', [0.12, 0.12, 0.05], [x, y - k * FOCO, 0.14], '#3a3f42'))];
  const semaforo = s => juntar([barra([0, 0, 0], [0, 5.7, 0], 0.09, '#6e7578', 0.07), barra([0, 5.6, 0], [-2.7 * s, 5.75, 0], 0.05, '#6e7578'), ...cabeca(-2.7 * s, 5.45), ...cabeca(0, 3.35)]);
  const luminaria = [barra([0, 6.6, 0], [0, 7.2, 1.7], 0.04, '#8b8f92'), peca('caixa', [0.24, 0.09, 0.6], [0, 7.22, 1.9], '#dfe2e2')];
  const transformador = [peca('cilindro', [0.28, 0.28, 0.8], [0, 6.9, 0.45], '#8d9598'), ...[-0.12, 0.12].map(x => peca('cilindro', [0.03, 0.04, 0.2], [x, 7.4, 0.45], '#6b4a35'))];
  return { mat: new T.MeshLambertMaterial({ vertexColors: true }), matFio: new T.LineBasicMaterial({ color: '#24262a', transparent: true, opacity: 0.75 }), modelos: {
    poste: juntar([...fustes, ...luminaria]), posteCarregado: juntar([...fustes, ...luminaria, ...transformador]),
    lixeira: juntar([barra([0, 0, 0], [0, 1.05, 0], 0.03, FERRO), peca('cilindro', [0.2, 0.16, 0.5], [0, 0.72, 0.2], '#3f7d52'), peca('cilindro', [0.215, 0.215, 0.04], [0, 0.98, 0.2], '#2f5f3e')]),
    banco: juntar([...[-0.18, 0, 0.18].map(z => peca('caixa', [1.6, 0.045, 0.13], [0, 0.46, z], MADEIRA)), ...[0.66, 0.84].map(y => peca('caixa', [1.6, 0.13, 0.04], [0, y, -0.29], MADEIRA)), ...[-0.65, 0.65].flatMap(x => [peca('caixa', [0.06, 0.44, 0.42], [x, 0.22, 0], FERRO), peca('caixa', [0.05, 0.55, 0.04], [x, 0.7, -0.26], FERRO)])]),
    jardineira: juntar([peca('caixa', [1.1, 0.42, 0.5], [0, 0.21, 0], '#b3aa9a'), peca('caixa', [1.18, 0.06, 0.58], [0, 0.44, 0], '#cbc3b4'), ...Array.from({ length: 9 }, (_, i) => peca('esfera', [0.17, 0.2, 0.17], [-0.42 + i % 5 * 0.21, 0.56 + i % 2 * 0.1, i % 3 * 0.11 - 0.11], ['#4f7a3a', '#658f45', '#3f6a35'][i % 3])), ...[-0.35, -0.05, 0.2, 0.42].map((x, i) => peca('esfera', [0.06, 0.06, 0.06], [x, 0.78, i % 2 * 0.16 - 0.06], ['#d9486a', '#f0c23c'][i % 2]))]),
    orelhao: juntar([barra([0, 0, -0.2], [0, 1.6, -0.2], 0.05, FERRO), pintar(new T.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, 1.9).toNonIndexed().scale(1, 1.15, 0.9).translate(0, 1.72, 0), '#2f6fa8'), peca('caixa', [0.26, 0.4, 0.14], [0, 1.42, -0.16], '#d9d9d2')]),
    placa: juntar([barra([0, 0, 0], [0, 2.5, 0], 0.03, '#9aa0a3'), peca('caixa', [0.62, 0.62, 0.025], [0, 2.45, 0.03], '#26282a', [0, 0, 45]), peca('caixa', [0.57, 0.57, 0.03], [0, 2.45, 0.035], '#f0b92c', [0, 0, 45]), peca('esfera', [0.05, 0.05, 0.01], [0, 2.62, 0.052], '#1d1e20'), barra([0, 2.56, 0.052], [0, 2.42, 0.052], 0.03, '#1d1e20'), barra([0, 2.43, 0.052], [-0.1, 2.28, 0.052], 0.02, '#1d1e20'), barra([0, 2.43, 0.052], [0.1, 2.28, 0.052], 0.02, '#1d1e20')]),
    // Sentido da rua: círculo branco de borda vermelha com seta preta
    maoUnica: juntar([barra([0, 0, 0], [0, 2.7, 0], 0.03, '#9aa0a3'), peca('cilindro', [0.36, 0.36, 0.025], [0, 2.45, 0.03], '#c22a24', [90, 0, 0]), peca('cilindro', [0.29, 0.29, 0.03], [0, 2.45, 0.035], '#f6f5f0', [90, 0, 0]), peca('caixa', [0.26, 0.07, 0.012], [0.06, 2.45, 0.055], '#1d1e20'), peca('cone', [0.11, 0.17], [-0.13, 2.45, 0.05], '#1d1e20', [0, 0, 90])]),
    semaforo: semaforo(1), semaforoEsquerdo: semaforo(-1),
    pare: juntar([barra([0, 0, 0], [0, 2.7, 0], 0.03, '#9aa0a3'), chapa(8, 0.4, 0.03, '#f6f5f0'), chapa(8, 0.35, 0.04, '#c22a24')]),
    preferencia: juntar([barra([0, 0, 0], [0, 2.7, 0], 0.03, '#9aa0a3'), chapa(3, 0.46, 0.03, '#c22a24'), chapa(3, 0.29, 0.04, '#f6f5f0')]),
    caixaDagua: juntar([peca('cilindro', [0.62, 0.52, 0.85], [0, 0.62, 0], '#3f78a8'), peca('cilindro', [0.2, 0.66, 0.16], [0, 1.12, 0], '#356a96'), peca('caixa', [1.2, 0.2, 1.2], [0, 0.1, 0], '#a9a298'), barra([1.1, 0, 0.3], [1.1, 2.2, 0.3], 0.02, '#9aa0a3'), ...[0, 1, 2, 3].map(i => barra([0.75 + i * 0.05, 1.9 + i * 0.08, 0.3], [1.45 - i * 0.05, 1.9 + i * 0.08, 0.3], 0.012, '#9aa0a3'))]),
  } };
}

function mobiliar({ cena, mapa, moveis: { mat, matFio, modelos }, terreno, malha, sorte, telhados, somem, perto }) {
  const por = Object.fromEntries(Object.keys(modelos).map(k => [k, []])), fios = [], vago = (x, z) => !(terreno.em(x, z) & (RUA | SOLIDO | AGUA)), faixas = pares(mapa.faixas);
  por.caixaDagua = telhados;
  const cruzes = malha.filter(n => n.viz.length > 2), esquina = (x, z, d) => cruzes.some(n => Math.hypot(n.x - x, n.z - z) < d);
  for (const r of mapa.ruas) {
    if (!deCarro(r) || r.c === 'service') continue;
    const { lado } = r;
    let ultimo, metros = 8 - 30;
    for (const { x, z, ux, uz } of andar({ p: r.fio }, 30, 8)) {
      metros += 30;
      if (metros > r.comp + 30) break;
      const o = (r.l / 2 + 0.5) * lado, p = { x: x - uz * o, z: z + ux * o, g: Math.atan2(uz * lado, -ux * lado), px: -uz, pz: ux };
      if (!vago(p.x, p.z)) { ultimo = null; continue; }
      if (metros < r.comp) por[sorte() < 0.14 ? 'posteCarregado' : 'poste'].push(p); // o que passa do trecho é só para o fio chegar lá
      if (ultimo) for (const [d, y, barriga] of [[-0.85, 8.1, 0.5], [0.35, 8.1, 0.55], [0.85, 8.1, 0.5], [0.1, 6.1, 0.8], [0.16, 5.9, 0.95]]) {
        let antes;
        for (let k = 0; k <= 8; k++) { // o fio pende entre os postes
          const t = k / 8, q = [ultimo.x + (p.x - ultimo.x) * t + (ultimo.px + (p.px - ultimo.px) * t) * d, y - 4 * barriga * t * (1 - t), ultimo.z + (p.z - ultimo.z) * t + (ultimo.pz + (p.pz - ultimo.pz) * t) * d];
          if (antes) fios.push(...antes, ...q);
          antes = q;
        }
      }
      ultimo = p;
    }
    if (r.m) for (const { x, z, ux, uz } of andar(r, 60, 13)) { // na calçada da direita, virada para a rua
      const o = r.l / 2 + 0.6, px = x - uz * o, pz = z + ux * o;
      if (vago(px, pz) && !esquina(x, z, r.l / 2 + 4)) por.maoUnica.push({ x: px, z: pz, g: Math.atan2(uz, -ux) });
    }
    if (AVENIDA.has(r.c)) for (const { x, z, ux, uz } of andar(r, 13, 5)) {
      const s = sorte(), k = sorte() < 0.5 ? 1 : -1, o = (r.l / 2 + 0.55) * k, px = x - uz * o, pz = z + ux * o, tipo = s < 0.2 ? 'lixeira' : s < 0.36 ? 'jardineira' : s < 0.46 ? 'banco' : s < 0.5 ? 'orelhao' : null;
      if (!tipo || !vago(px, pz) || esquina(x, z, r.l / 2 + 5) || faixas.some(f => Math.hypot(f[0] - px, f[1] - pz) < 6)) continue;
      por[tipo].push({ x: px, z: pz, g: Math.atan2(-uz * -k, ux * -k) + (tipo === 'orelhao' || tipo === 'banco' ? Math.PI : 0) });
    }
  }
  for (const p of mapa.paradas) { const b = posteDe(p, terreno); if (b) por[p.tipo === 'semaforo' && b.lado < 0 ? 'semaforoEsquerdo' : p.tipo].push(b); }
  // Placa de pedestre em cada faixa, na calçada mais próxima
  for (const [x, z] of faixas) for (let d = 3; d < 9; d += 0.5) {
    const i = [0, 1, 2, 3, 4, 5, 6, 7].find(i => terreno.em(x + Math.cos(i * 0.785) * d, z + Math.sin(i * 0.785) * d) === CALCADA);
    if (i !== undefined) { por.placa.push({ x: x + Math.cos(i * 0.785) * d, z: z + Math.sin(i * 0.785) * d, g: Math.round(sorte() * 4) * Math.PI / 2 }); break; }
  }
  for (const [k, l] of Object.entries(por)) if (l.length) espalhar(cena, modelos[k], l, mat, /^(poste|semaforo)/.test(k) ? null : somem, perto);
  if (fios.length) cena.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(fios, 3)), matFio));
}

// Prédios distantes fora da área jogável, para a cidade não acabar no vazio.
function horizonte(cena, raio, mats, sorte, vazios) {
  const m = new Malha();
  const parte = () => m;
  for (let i = 0; i < 420; i++) {
    const a = sorte() * 6.283, d = 30 + sorte() ** 1.5 * 480, k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const x = Math.cos(a) * (raio / k + d), z = Math.sin(a) * (raio / k + d), l = 5 + sorte() * 8, f = 5 + sorte() * 8, h = sorte() < 0.09 ? 30 + sorte() * 50 : 4 + sorte() * 7;
    const v = orientar([[x - l, z - f], [x + l, z - f], [x + l, z + f], [x - l, z + f]]), tom = PAREDES[Math.floor(sorte() * PAREDES.length)];
    if (vazios.some(q => dentro(q, x, z))) continue; // nem no mar nem na praia
    v.forEach((p, j) => parede(parte, '', p, v[(j + 1) % 4], 0, h, 3.8, 3.1, tom));
    const c = rgb('#b9a99a'); m.quad(v.map(([X, Z]) => [X, h, Z]), CIMA, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], [c, c, c, c]);
  }
  cena.add(new T.Mesh(m.geometria(), mats.casaAndar));
}
