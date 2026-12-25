// Monta a cidade em 3D a partir de mapa.json, marcos.json e dos lotes inventados.
import * as T from 'three';
import { criarTexturas, texturaPlacas, texturaTexto } from './texturas.js';
import { peca, barra, juntar } from './formas.js';
import { deCarro } from './rotas.js';
import { PASSEIO, RUA, AGUA, SOLIDO } from './terreno.js';

const BLOCO = 220; // lado dos pedaços da cidade, para desenhar só o que a câmera vê
const PAREDES = ['#f6efe0', '#f3d9a4', '#e9b98a', '#bfd8c9', '#a9cbd8', '#f0c6b5', '#e6e2d6', '#d9e3b8', '#f1b7a1', '#cfc4e0', '#ffffff', '#efd077'];
const TORRES = ['#f2f0ea', '#e8e1d2', '#cfd4d8', '#b98f78', '#a34f44', '#8f979d', '#e9dcc0'];
const LOJAS = ['Padaria Pão Quentinho', 'Armarinho Agulha', 'Sapataria Pé de Serra', 'Farmácia Sara Já', 'Livraria Cordel', 'Mercadinho Boa Feira', 'Brinquedos Pião', 'Sorvete da Serra', 'Barbearia Topete', 'Papelaria Lápis', 'Ótica Vê Bem', 'Flores do Agreste', 'Casa do Queijo', 'Bicicletaria Roda', 'Tecidos Chita', 'Discos & Sanfona'];

// Junta milhares de faces em poucas malhas.
class Malha {
  pos = []; nor = []; uv = []; cor = [];
  tri(pts, n, uvs, cores) {
    const [a, b, c] = pts;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const frente = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] >= 0;
    for (const i of frente ? [0, 1, 2] : [0, 2, 1]) {
      this.pos.push(...pts[i]); this.nor.push(...n); this.uv.push(...uvs[i]); this.cor.push(...cores[i]);
    }
  }
  quad(p, n, uv, c) { this.tri([p[0], p[1], p[2]], n, [uv[0], uv[1], uv[2]], [c[0], c[1], c[2]]); this.tri([p[0], p[2], p[3]], n, [uv[0], uv[2], uv[3]], [c[0], c[2], c[3]]); }
  geometria() {
    const g = new T.BufferGeometry();
    for (const [k, v, t] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.cor, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(v, t));
    return g;
  }
}
const _c = new T.Color();
const rgb = (hex, f = 1) => { _c.set(hex); return [_c.r * f, _c.g * f, _c.b * f]; };
const BRANCO = [1, 1, 1], CIMA = [0, 1, 0];

export function criarMundo(cena, { render, mapa, marcos, casas, terreno, raio, projetar, malha, sorte }) {
  const tex = criarTexturas(), partes = new Map(), mats = {};
  for (const [k, map] of Object.entries(tex)) mats[k] = new T.MeshLambertMaterial({ map, vertexColors: true });
  mats.placa = new T.MeshLambertMaterial({ map: texturaPlacas(LOJAS), vertexColors: true });
  mats.tinta = new T.MeshLambertMaterial({ vertexColors: true });
  const parte = (mat, x, z) => {
    const k = `${mat}|${Math.floor(x / BLOCO)}|${Math.floor(z / BLOCO)}`;
    if (!partes.has(k)) partes.set(k, new Malha());
    return partes.get(k);
  };

  // ---- Chão: camadas pintadas em ordem, sem disputar profundidade ----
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
    };
  };
  const G = raio + 1400;
  camada(-60, 'piso', 9).quad([-G, -G], [G, -G], [G, G], [-G, G]);
  const grama = camada(-55, 'grama', 7), quadra = camada(-54, 'tinta', 1, '#c98a52');
  for (const v of mapa.verde) (v.t === 'quadra' ? quadra : grama).poligono(v.p);
  const orla = camada(-53, 'calcada', 5, '#f1d9c4');
  for (const a of mapa.agua) orla.fita([...a, a[0], a[1]], 7);
  const calcada = camada(-48, 'calcada', 4), meioFio = camada(-47, 'tinta', 1, '#d9d5ca'), trilha = camada(-46, 'calcada', 4, '#f0dcc8'), asfalto = camada(-45, 'asfalto', 7);
  for (const r of mapa.ruas) {
    if (!deCarro(r)) { trilha.fita(r.p, r.l / 2); continue; }
    calcada.fita(r.p, r.l / 2 + PASSEIO); meioFio.fita(r.p, r.l / 2 + 0.22); asfalto.fita(r.p, r.l / 2);
  }
  pintarFaixas(camada(-40, 'tinta', 1, '#f1efe6'), camada(-41, 'tinta', 1, '#e9b93a'), mapa, malha);
  for (const [ordem, { m, mat }] of chao) {
    if (!m.pos.length) continue;
    const o = new T.Mesh(m.geometria(), mats[mat].clone());
    o.material.depthWrite = false;
    o.renderOrder = ordem; o.receiveShadow = true; o.frustumCulled = false;
    cena.add(o);
  }

  // ---- Água ----
  const reflexo = fotografarCeu(render);
  const tempo = { value: 0 };
  const agua = new T.ShaderMaterial({
    depthWrite: false,
    uniforms: { tempo, sol: { value: SOL }, nevoa: { value: new T.Color(NEVOA) }, reflexo: { value: reflexo } },
    vertexShader: 'varying vec3 p; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 p; uniform float tempo; uniform vec3 sol, nevoa; uniform samplerCube reflexo; ${RUIDO}
      void main(){ vec3 d=p-cameraPosition; float L=length(d); d/=L; float f=1./(1.+L*.012);
        vec2 q=p.xz*.55; float e=.12;
        #define H(v) (ruido((v)+tempo*vec2(.35,.22))+.5*ruido((v)*2.3-tempo*vec2(.5,.3)))
        float h=H(q); vec3 n=normalize(vec3((h-H(q+vec2(e,0.)))*f*.9,e*2.2,(h-H(q+vec2(0.,e)))*f*.9));
        vec3 r=reflect(d,n); r.y=abs(r.y);
        float fr=.08+.92*pow(1.-max(dot(-d,n),0.),4.);
        // Olha um pouco acima do casario, que na água viraria manchas
        vec3 ceu=min(textureCube(reflexo,r+vec3(0.,.12,0.)).rgb,vec3(.8));
        vec3 c=mix(vec3(.02,.16,.18)+.03*h,ceu,fr*.85);
        c+=vec3(1.,.9,.7)*pow(max(dot(r,sol),0.),220.)*1.6;
        gl_FragColor=vec4(mix(c,nevoa,smoothstep(350.,1300.,L)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (const a of mapa.agua) {
    const m = new Malha(), v = pares(a);
    for (const f of T.ShapeUtils.triangulateShape(v.map(q => new T.Vector2(...q)), [])) m.tri(f.map(i => [v[i][0], 0, v[i][1]]), CIMA, [[0, 0], [0, 0], [0, 0]], [BRANCO, BRANCO, BRANCO]);
    const o = new T.Mesh(m.geometria(), agua);
    o.renderOrder = -50; cena.add(o);
    mureta(parte, v, terreno);
  }

  // ---- Prédios do mapa e lotes inventados ----
  const escondidos = new Set(marcos.flatMap(m => m.substitui ?? []));
  for (const p of mapa.predios) if (!escondidos.has(p.id)) predio(parte, p, sorte);
  for (const c of casas) casa(parte, c, sorte);
  for (const [k, m] of partes) {
    const o = new T.Mesh(m.geometria(), mats[k.split('|')[0]]);
    o.castShadow = o.receiveShadow = true;
    cena.add(o);
  }

  // ---- Marcos feitos à mão ----
  const matMarco = new T.MeshLambertMaterial({ vertexColors: true });
  const lugares = marcos.map(m => {
    const [x, z] = projetar(m.em), g = new T.Group();
    const o = new T.Mesh(juntar(m.pecas.map(p => peca(p.forma, p.tam, p.pos, p.cor, p.giro))), matMarco);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    for (const t of m.textos ?? []) {
      const l = new T.Mesh(new T.PlaneGeometry(...t.tam), new T.MeshLambertMaterial({ map: texturaTexto(t.texto, 1024, Math.round(1024 * t.tam[1] / t.tam[0]), t.cor), transparent: true, side: T.DoubleSide }));
      l.position.set(...t.pos); g.add(l);
    }
    g.position.set(x, 0, z); g.rotation.y = T.MathUtils.degToRad(m.giro ?? 0);
    cena.add(g);
    if (m.solido) { const r = m.solido, c = []; for (let i = 0; i < 12; i++) c.push(x + Math.cos(i * Math.PI / 6) * r, z + Math.sin(i * Math.PI / 6) * r); terreno.poligono(c, SOLIDO); }
    return { nome: m.nome, x, z };
  });

  plantar(cena, mapa, terreno, malha, sorte, lugares, raio);
  horizonte(cena, raio, mats, sorte);
  cena.add(criarCeu());
  return { lugares, ceu: new T.PMREMGenerator(render).fromCubemap(reflexo).texture, animar: t => { tempo.value = t; } };
}

export const NEVOA = '#c5dbe6';
export const SOL = new T.Vector3(0.55, 0.62, 0.42).normalize();
const RUIDO = `float al(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(al(i),al(i+vec2(1,0)),f.x),mix(al(i+vec2(0,1)),al(i+vec2(1,1)),f.x),f.y); }`;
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
  for (const { r, ax, az, l, ux, uz } of segmentos) {
    if (r.l < 6.5) continue;
    const pistas = Math.max(2, Math.round(r.l / 3.4));
    for (let s = 2; s < l; s += 6) {
      const x = ax + ux * s, z = az + uz * s;
      if (perto(x, z, r.l / 2 + 6)) continue;
      for (let k = 1; k < pistas; k++) { const o = -r.l / 2 + r.l * k / pistas; risco(!r.m && k * 2 === pistas ? amarela : branca, x - uz * o, z + ux * o, ux, uz, Math.min(3, l), 0.13); }
    }
  }
  for (const [x, z] of pares(mapa.faixas)) {
    let m = null, d = 6;
    for (const s of segmentos) { const t = Math.max(0, Math.min(s.l, (x - s.ax) * s.ux + (z - s.az) * s.uz)), k = Math.hypot(s.ax + s.ux * t - x, s.az + s.uz * t - z); if (k < d) { d = k; m = { ...s, x: s.ax + s.ux * t, z: s.az + s.uz * t }; } }
    if (m) for (let o = -m.r.l / 2 + 0.6; o < m.r.l / 2 - 0.2; o += 0.95) risco(branca, m.x - m.uz * o, m.z + m.ux * o, m.ux, m.uz, 3, 0.48);
  }
}

function mureta(parte, v, terreno) {
  const cor = rgb('#e8e2d2'), sombra = rgb('#c9c1ae'), z4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  v.forEach((a, i) => {
    const b = v[(i + 1) % v.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.3 || terreno.em((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) & RUA) return;
    const m = parte('tinta', a[0], a[1]), nx = -(b[1] - a[1]) / l * 0.17, nz = (b[0] - a[0]) / l * 0.17, H = 0.5;
    for (const s of [1, -1]) m.quad([[a[0] + nx * s, 0, a[1] + nz * s], [b[0] + nx * s, 0, b[1] + nz * s], [b[0] + nx * s, H, b[1] + nz * s], [a[0] + nx * s, H, a[1] + nz * s]], [nx * s * 6, 0, nz * s * 6], z4, [sombra, sombra, cor, cor]);
    m.quad([[a[0] + nx, H, a[1] + nz], [b[0] + nx, H, b[1] + nz], [b[0] - nx, H, b[1] - nz], [a[0] - nx, H, a[1] - nz]], CIMA, z4, [cor, cor, cor, cor]);
  });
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

function predio(parte, p, sorte) {
  const v = orientar(pares(p.p)), base = p.b ?? 0, comum = sorte() < 0.5 ? 1 : 2;
  const area = Math.abs(T.ShapeUtils.area(v.map(q => new T.Vector2(...q))));
  const h = p.h ?? (p.t === 'roof' ? 4.5 : area < 60 ? 3.4 : area > 900 ? 7 : comum * 3.2 + 0.4), torre = h > 14;
  const tom = (torre ? TORRES : PAREDES)[Math.floor(sorte() * (torre ? TORRES : PAREDES).length)];
  if (p.t === 'roof') { // cobertura sem paredes
    for (const [i, a] of v.entries()) { parede(parte, 'liso', a, v[(i + 1) % v.length], h - 0.5, h, 0, 0, '#e9e6de'); if (i % 3 === 0) parede(parte, 'liso', a, [a[0] + 0.3, a[1]], 0, h - 0.5, 0, 0, '#cfcabd'); }
    laje(parte, v, h, '#d5d2c8'); laje(parte, v, h - 0.5, '#a9a59b', [0, -1, 0]);
    return;
  }
  const casinha = p.t === 'house' || p.t === 'residential' || area < 60, terreo = base ? 0 : 3.3;
  v.forEach((a, i) => {
    const b = v[(i + 1) % v.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), cheia = l > 3.2;
    const faixa = torre && i % 4 === 0 ? (sorte() < 0.5 ? '#a34f44' : '#5f676d') : tom;
    if (terreo) parede(parte, !cheia ? 'liso' : casinha ? 'casaTerreo' : 'lojaTerreo', a, b, 0, Math.min(terreo, h), cheia ? 8 : 0, 3.3, tom, 0.78);
    if (h - terreo > 1.5) parede(parte, !cheia ? 'liso' : torre ? 'apto' : 'casaAndar', a, b, base || terreo, h, cheia ? 3.8 : 0, 3.1, cheia ? tom : faixa);
    else if (h > terreo) parede(parte, 'liso', a, b, base || terreo, h, 0, 0, tom);
    parede(parte, 'liso', a, b, h, h + 0.7, 0, 0, torre ? '#f4f1ea' : tom);
  });
  laje(parte, v, h + 0.05, '#b9b5ab');
  if (base) laje(parte, v, base, '#8f8c84', [0, -1, 0]);
  if (torre) { // casa de máquinas no topo
    const cx = v.reduce((s, q) => s + q[0], 0) / v.length, cz = v.reduce((s, q) => s + q[1], 0) / v.length;
    const c = v.map(([x, z]) => [cx + (x - cx) * 0.42, cz + (z - cz) * 0.42]);
    c.forEach((a, i) => parede(parte, 'liso', a, c[(i + 1) % c.length], h, h + 5, 0, 0, tom));
    laje(parte, c, h + 5, '#b9b5ab');
  }
}

function casa(parte, { p, h, loja, porta, fora }, sorte) {
  // cantos: [0]-[1] é a frente, [2]-[3] o fundo
  const c = pares(p), tom = PAREDES[Math.floor(sorte() * PAREDES.length)], v = orientar([...c]), telhado = !loja && sorte() < 0.8, lateral = sorte() < 0.5;
  const frente = (a, b) => (a === c[0] && b === c[1]) || (a === c[1] && b === c[0]);
  const fundo = (a, b) => (a === c[2] && b === c[3]) || (a === c[3] && b === c[2]);
  v.forEach((a, i) => {
    const b = v[(i + 1) % 4], f = frente(a, b), abre = f || fundo(a, b) || lateral;
    parede(parte, f ? (loja ? 'lojaTerreo' : 'casaTerreo') : abre ? 'casaAndar' : 'liso', a, b, 0, 3.2, f ? 7.5 : abre ? 4 : 0, 3.2, tom, 0.78);
    if (h > 4) parede(parte, abre ? 'casaAndar' : 'liso', a, b, 3.2, h, abre ? 3.6 : 0, 3.2, tom);
    if (!telhado) parede(parte, 'liso', a, b, Math.min(h, h > 4 ? h : 3.2), h + 0.8, 0, 0, tom);
  });
  if (telhado) quatroAguas(parte, c, h > 4 ? h : 3.2);
  else laje(parte, v, h + 0.05, '#b5aea2');
  if (loja) {
    const [tx, tz] = [fora[1], -fora[0]], L = 2.1, i = Math.floor(sorte() * 16), u = (i % 2) / 2, w = 1 - Math.floor(i / 2) / 8, [x, z] = [porta[0] + fora[0] * 0.12, porta[1] + fora[1] * 0.12];
    parte('placa', x, z).quad([[x - tx * L, 2.72, z - tz * L], [x + tx * L, 2.72, z + tz * L], [x + tx * L, 3.72, z + tz * L], [x - tx * L, 3.72, z - tz * L]], [fora[0], 0, fora[1]], [[u, w - 0.125], [u + 0.5, w - 0.125], [u + 0.5, w], [u, w]], [BRANCO, BRANCO, BRANCO, BRANCO]);
  }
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
  lado(e, f, [t1, t2]); lado(g, i, [t2, t1]); lado(f, g, [t2]); lado(i, e, [t1]);
}

function folhagem(raio, centro, hex, sorte) {
  const g = new T.IcosahedronGeometry(raio, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // mesmo vértice, mesmo desvio
    const f = 1 + 0.16 * Math.sin(p.getX(i) * 5.1 + centro[0] * 9) * Math.cos(p.getZ(i) * 4.3 + p.getY(i) * 3.7);
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f);
  }
  const n = g.index ? g.toNonIndexed() : g, c = new Float32Array(p.count * 3), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) g.attributes.normal.setXYZ(i, ...v.fromBufferAttribute(p, i).normalize()); // sombreado suave, sem facetas
  for (let i = 0; i < p.count; i++) c.set(rgb(hex, 0.62 + 0.42 * (p.getY(i) / raio + 1) / 2 + sorte() * 0.08), i * 3);
  n.setAttribute('color', new T.BufferAttribute(c, 3));
  return n.translate(...centro);
}

function modelosDeArvore(sorte) {
  const copa = (hex, claro) => juntar([
    barra([0, 0, 0], [0.1, 2.4, 0], 0.2, '#6d5238', 0.14), barra([0.1, 2.2, 0], [1, 3.6, 0.3], 0.1, '#6d5238', 0.05), barra([0.1, 2.2, 0], [-0.9, 3.5, -0.4], 0.1, '#6d5238', 0.05),
    folhagem(1.6, [0, 4.6, 0], claro, sorte), folhagem(1.25, [1.3, 3.8, 0.4], hex, sorte), folhagem(1.3, [-1.2, 3.8, -0.5], hex, sorte), folhagem(1.15, [0.1, 3.7, 1.3], hex, sorte), folhagem(1.15, [0.1, 3.8, -1.3], hex, sorte),
  ]);
  const palmeira = [barra([0, 0, 0], [0, 3.2, 0], 0.26, '#a39a89', 0.2), barra([0, 3.2, 0], [0, 7.2, 0], 0.2, '#aaa18f', 0.15), barra([0, 7.2, 0], [0, 8.2, 0], 0.17, '#6f9a4b', 0.1)];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, sobe = i < 5 ? 1.3 : 0.45, q = [];
    for (let k = 0; k < 5; k++) { const t = k / 4; q.push([Math.cos(a) * t * 2.7, 8.1 + sobe * Math.sin(t * 2.4) - t * t * (i < 5 ? 0.9 : 1.7), Math.sin(a) * t * 2.7]); }
    for (let k = 1; k < 5; k++) {
      const l = 0.36 * (1.15 - Math.abs(k - 2.2) / 3), g = new T.BufferGeometry(), A = q[k - 1], B = q[k], sx = -Math.sin(a) * l, sz = Math.cos(a) * l, cai = 0.16;
      const f = [A, B, [B[0] + sx, B[1] - cai, B[2] + sz], A, [B[0] + sx, B[1] - cai, B[2] + sz], [A[0] + sx, A[1] - cai, A[2] + sz], B, A, [A[0] - sx, A[1] - cai, A[2] - sz], B, [A[0] - sx, A[1] - cai, A[2] - sz], [B[0] - sx, B[1] - cai, B[2] - sz]];
      g.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(f.flatMap(() => CIMA), 3));
      g.setAttribute('color', new T.Float32BufferAttribute(f.flatMap(() => rgb(i % 2 ? '#4f7d34' : '#659544')), 3));
      palmeira.push(g);
    }
  }
  return [copa('#4c7a34', '#6b9a44'), copa('#3f6b35', '#5a8a45'), copa('#e3a81f', '#f7cf3f'), copa('#d0679a', '#ee9cc0'), juntar(palmeira)];
}

function espalhar(cena, geo, lista) {
  const blocos = new Map(), m = new T.Matrix4(), q = new T.Quaternion(), mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.onBeforeCompile = s => { // manchas de folhas
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vLocal;\nvoid main() { vLocal = position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vLocal;\n${RUIDO}\nvoid main() {`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat folha = ruido(vLocal.xy*7.+vLocal.z*5.)*.6+ruido(vLocal.zy*13.+vLocal.x*9.)*.4;\nif (vLocal.y > 2.6) diffuseColor.rgb *= .62+.76*folha;');
  };
  for (const a of lista) { const k = `${Math.floor(a.x / BLOCO)}|${Math.floor(a.z / BLOCO)}`; if (!blocos.has(k)) blocos.set(k, []); blocos.get(k).push(a); }
  for (const l of blocos.values()) {
    const o = new T.InstancedMesh(geo, mat, l.length);
    l.forEach((a, i) => o.setMatrixAt(i, m.compose(new T.Vector3(a.x, 0, a.z), q.setFromEuler(new T.Euler(0, a.g, 0)), new T.Vector3().setScalar(a.s))));
    o.castShadow = o.receiveShadow = true;
    cena.add(o);
  }
}

function plantar(cena, mapa, terreno, malha, sorte, lugares, raio) {
  const agua = mapa.agua.flatMap(a => pares(a)), modelos = modelosDeArvore(sorte), por = modelos.map(() => []);
  for (const [x, z] of pares(mapa.arvores)) {
    if (terreno.em(x, z) & (RUA | SOLIDO) || lugares.some(l => Math.hypot(l.x - x, l.z - z) < 8)) continue; // não esconde os marcos
    const beira = agua.some(a => Math.hypot(a[0] - x, a[1] - z) < 22), s = sorte();
    const tipo = s < (beira ? 0.42 : 0.12) ? 4 : s < 0.62 ? 0 : s < 0.86 ? 1 : s < 0.95 ? 2 : 3;
    por[tipo].push({ x, z, g: sorte() * 6.3, s: 0.8 + sorte() * 0.5 });
  }
  // Quintais: árvores inventadas nos vazios das quadras
  for (let i = 0; i < 1500; i++) {
    const x = (sorte() * 2 - 1) * raio, z = (sorte() * 2 - 1) * raio;
    if ([[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => terreno.em(x + a, z + b) === 0)) por[sorte() < 0.12 ? 4 : sorte() < 0.6 ? 0 : 1].push({ x, z, g: sorte() * 6.3, s: 0.7 + sorte() * 0.4 });
  }
  por.forEach((l, i) => l.length && espalhar(cena, modelos[i], l));
  // Postes nas calçadas das avenidas
  const poste = juntar([barra([0, 0, 0], [0, 7, 0], 0.1, '#8b8f92', 0.06), barra([0, 6.9, 0], [0, 7.4, 1.9], 0.05, '#8b8f92'), peca('caixa', [0.26, 0.09, 0.62], [0, 7.42, 2.05], '#e9ecec')]), postes = [];
  malha.forEach((n, i) => {
    const r = n.viz[0].rua;
    if (n.viz.length !== 2 || i % 2 || r.l < 7) return;
    const v = malha[n.viz[0].no], d = n.viz[0].d, ux = (v.x - n.x) / d, uz = (v.z - n.z) / d, o = r.l / 2 + 0.7, x = n.x - uz * o, z = n.z + ux * o;
    if (!(terreno.em(x, z) & (RUA | SOLIDO | AGUA))) postes.push({ x, z, g: Math.atan2(uz, -ux), s: 1 });
  });
  espalhar(cena, poste, postes);
}

// Prédios distantes fora da área jogável, para a cidade não acabar no vazio.
function horizonte(cena, raio, mats, sorte) {
  const m = new Malha();
  const parte = () => m;
  for (let i = 0; i < 420; i++) {
    const a = sorte() * 6.283, d = 30 + sorte() ** 1.5 * 480, k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const x = Math.cos(a) * (raio / k + d), z = Math.sin(a) * (raio / k + d), l = 5 + sorte() * 8, f = 5 + sorte() * 8, h = sorte() < 0.09 ? 30 + sorte() * 50 : 4 + sorte() * 7;
    const v = orientar([[x - l, z - f], [x + l, z - f], [x + l, z + f], [x - l, z + f]]), tom = PAREDES[Math.floor(sorte() * PAREDES.length)];
    v.forEach((p, j) => parede(parte, '', p, v[(j + 1) % 4], 0, h, 3.8, 3.1, tom));
    const c = rgb('#b9a99a'); m.quad(v.map(([X, Z]) => [X, h, Z]), CIMA, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], [c, c, c, c]);
  }
  cena.add(new T.Mesh(m.geometria(), mats.casaAndar));
}
