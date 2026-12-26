import * as T from 'three';
import { criarMalha, caminhosAte, caminhosAPe, ateAPorta, trajeto, noMaisPerto, deCarro, idaEVolta, partida, projecao, rumoCerto } from './rotas.js';
import { criarTransito, corDoSinal } from './transito.js';
import { estrelas, lugaresDe, sorteio } from './entrega.js';
import { CORES, PRECOS, comprar, gorjeta, lerProgresso, pagamento, velocidadeMaxima } from './ganhos.js';
import { criarConversa } from './curiosidades.js';
import { TRABALHOS, criarCelular, levas, podeAbrir, sortearCorrida, sortearEntrega } from './ofertas.js';
import { ANDAR, caminhoLivre, encostar, podeDescer, podeSubir, desembarque, chegou, parouPerto, voltaAoVeiculo } from './pessoa.js';
import { PESSOA, VEICULOS, ajeitar, batida, cabe, corpo, raspar } from './veiculos.js';
import { criarTerreno, preencherLotes, casasDoMapa, semMarco, prediosDe, RUA, VERDE, AGUA } from './terreno.js';
import { criarMundo, NEVOA, SOL, MOTO_VISTA } from './mundo.js';
import { criarMoto, criarCarro, criarCarroDoJogador, criarPessoa, criarJogador, CLIENTES, criarBarraca, criarContatos, refletir } from './personagens.js';
import { texturaTexto } from './texturas.js';

const $ = id => document.getElementById(id);
const ler = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
const NOMES = Object.keys(CLIENTES);
const toque = matchMedia('(pointer: coarse)').matches;
// O jogador escolhe, e a escolha fica salva. `gira`: a vista acompanha a moto; sem isso, o norte fica sempre em cima, como no GTA 1.
// `emPe`: distância com a tela em pé; de cima chega mais perto, para a moto não sumir no celular.
const CAMERAS = [
  { nome: 'Câmera da rua' },
  { nome: 'Câmera inclinada', alto: 34, atras: 21, fov: 42, frente: 7, emPe: 1, gira: true },
  { nome: 'Câmera de cima', alto: 52, atras: 0, fov: 40, frente: 6, emPe: 0.88, gira: false },
];

// ---- Tela inicial: escolher o trabalho e a cidade ----
let trabalho;
for (const b of $('trabalhos').children) b.onclick = () => {
  trabalho = b.dataset.app;
  for (const x of $('trabalhos').children) x.setAttribute('aria-pressed', x === b);
  $('lugares').hidden = false; $('lugares').scrollIntoView({ block: 'end' });
};
for (const id of await ler('cidades/indice.json')) {
  const c = await ler(`cidades/${id}/cidade.json`), b = document.createElement('button'), n = document.createElement('strong'), l = document.createElement('span');
  n.textContent = `${c.nome} · ${c.uf}`; l.textContent = c.lugar;
  b.append(n, l); b.className = 'cidade';
  b.onclick = async () => {
    const botoes = document.querySelectorAll('#inicio button');
    for (const x of botoes) x.disabled = true;
    l.textContent = 'Montando a cidade…';
    await new Promise(r => setTimeout(r, 50)); // deixa o texto aparecer antes do trabalho pesado
    try { await jogar(id, c, trabalho); $('inicio').hidden = true; $('hud').hidden = false; } catch (e) {
      console.error(e);
      l.textContent = 'Não deu para abrir. Toque para tentar de novo.';
      for (const x of botoes) x.disabled = false;
    }
  };
  $('cidades').append(b); $('espera').hidden = true;
}

async function jogar(id, cidade, app) {
  const meu = TRABALHOS[app].veiculo, V = VEICULOS[meu], corrida = app === 'corridas';
  const [mapa, marcos] = await Promise.all([ler(`cidades/${id}/mapa.json`), ler(`cidades/${id}/marcos.json`)]);
  const sorte = sorteio(2024), raio = cidade.raio;
  const projetar = projecao(cidade.centro);

  const render = new T.WebGLRenderer({ canvas: $('jogo'), antialias: true, powerPreference: 'high-performance' });
  render.setPixelRatio(Math.min(devicePixelRatio, toque ? 1.5 : 2));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFShadowMap;
  render.toneMapping = T.NeutralToneMapping; // segura o branco estourado sem lavar as cores
  const cena = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, 0.3, 1800);
  cena.fog = new T.Fog(NEVOA, 260, 1250);
  cena.add(new T.HemisphereLight('#cfe3ff', '#d0ae88', 2.5));
  const sol = new T.DirectionalLight('#ffe0b0', 3.4);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(toque ? 1024 : 2048);
  Object.assign(sol.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 420 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.12; sol.shadow.radius = 1.5;
  cena.add(sol, sol.target);
  const medir = () => { render.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', medir); medir();

  const malha = criarMalha(mapa.ruas), terreno = criarTerreno(mapa, raio), casas = mapa.casas ? semMarco(casasDoMapa(mapa, terreno), marcos, projetar) : preencherLotes(mapa, terreno, sorte);
  $('credito').textContent = `© OpenStreetMap${mapa.casas ? ', Overture Maps, Google, Microsoft' : ''}${mapa.chao ? ', ESA WorldCover' : ''}${mapa.foto ? ', INPE' : ''}`;
  // Carros estacionados: parados, sem conta a refazer por quadro
  const vazio = new T.Object3D();
  const estacionar = v => {
    const c = criarCarro(sorte, toque ? 22 : 45).addLevel(vazio.clone(), toque ? 110 : 190);
    c.traverse(o => { if (o.geometry) o.geometry.deFora = true; }); // a forma é a mesma dos carros do trânsito: não some com a quadra
    c.position.set(v.x, 0, v.z); c.rotation.y = v.h;
    c.updateMatrixWorld(true); c.traverse(o => { o.matrixAutoUpdate = false; });
    return c;
  };
  const transito = criarTransito(malha, mapa);
  const mundo = criarMundo(cena, { paradas: transito.paradas, corDoSinal, render, mapa, marcos, casas, terreno, raio, projetar, malha, sorte, toque, estacionar });
  refletir(mundo.ceu);

  const circula = idaEVolta(malha), lugares = lugaresDe({ mapa, cidade, malha, circula, casas, terreno, sorte });

  // ---- Veículo e jogador a pé ----
  // `eu` é quem o jogador controla: o veículo ou, com `eu.pe`, a pessoa. `veiculo` é onde o veículo ficou.
  const modelo = corrida ? criarCarroDoJogador() : criarMoto(), jogador = criarJogador();
  jogador.visible = false;
  cena.add(modelo.objeto, jogador);
  let veiculo = null;
  const eu = { ...partida(malha, circula, ...projetar(cidade.inicio ?? cidade.centro)), v: 0, giro: 0, sobra: V.sobra };

  // ---- Trânsito e pedestres ----
  const pessoas = [], carros = [];
  const beirada = a => { const A = malha[a.de], B = malha[a.para], o = (a.via.rua.l / 2 + 1.2) * a.lado; return [-(B.z - A.z) / a.via.d * o, (B.x - A.x) / a.via.d * o]; };
  // Quem não achar lugar fica longe e tenta de novo a cada quadro, em vez de surgir no centro da cidade
  const nascer = a => {
    for (let i = 0; i < 40; i++) {
      const no = Math.floor(Math.random() * malha.length), n = malha[no], v = n.viz[0], d = Math.hypot(n.x - eu.x, n.z - eu.z);
      if (d < 15 || d > 170) continue;
      Object.assign(a, { de: no, para: v.no, via: v, x: n.x, z: n.z, h: Math.atan2(malha[v.no].x - n.x, malha[v.no].z - n.z), v: 0 });
      const o = beirada(a); a.x += o[0]; a.z += o[1];
      return;
    }
  };
  for (let i = 0; i < (toque ? 18 : 36); i++) carros.push({ objeto: criarCarro(sorte, toque ? 22 : 45), ritmo: 0.9 + sorte() * 0.2, faixa: Math.random(), fora: true, x: 1e6, z: 0, h: 0, v: 0 });
  for (let i = 0; i < (toque ? 18 : 34); i++) pessoas.push({ objeto: criarPessoa(sorte, false, toque ? 14 : 28), pe: true, ritmo: 1 + sorte() * 0.6, lado: Math.random() < 0.5 ? 1 : -1, de: 0, para: malha[0].viz[0].no, via: malha[0].viz[0], x: 1e6, z: 0, h: 0, v: 0 });
  const andantes = [...carros, ...pessoas];
  for (const a of andantes) cena.add(a.objeto);
  for (const a of pessoas) nascer(a);

  function mostrar(a, t) { a.objeto.position.set(a.x, 0, a.z); a.objeto.rotation.y = a.h; a.objeto.userData.animar(t, a.v); }
  let cabem = transito.lotacao(eu);
  function dirigir(dt, t) {
    if (quadros % 60 === 0) cabem = transito.lotacao(eu); // avenida enche, rua de bairro fica calma
    let n = 0;
    for (const a of carros) {
      if (!a.fora && Math.hypot(a.x - eu.x, a.z - eu.z) > 380) { a.fora = true; a.x = 1e6; }
      if (!a.fora) { n++; transito.andar(a, dt, t, andantes, eu); }
      else if (n < cabem) { transito.nascer(a, andantes, eu); if (!a.fora) n++; }
      a.objeto.visible = !a.fora;
      if (!a.fora) mostrar(a, t);
    }
  }
  function caminhar(a, dt, t) {
    if (Math.hypot(a.x - eu.x, a.z - eu.z) > 200) nascer(a);
    const [ox, oz] = beirada(a), B = malha[a.para], dx = B.x + ox - a.x, dz = B.z + oz - a.z;
    if (Math.hypot(dx, dz) < 0.6) {
      const saidas = B.viz.filter(v => v.no !== a.de), via = saidas[Math.floor(Math.random() * saidas.length)] ?? B.viz[0];
      a.de = a.para; a.para = via.no; a.via = via;
      return;
    }
    const alvo = Math.atan2(dx, dz), dif = Math.atan2(Math.sin(alvo - a.h), Math.cos(alvo - a.h));
    a.h += dif * Math.min(1, dt * 8);
    const sx = Math.sin(a.h), sz = Math.cos(a.h), x = eu.x - a.x, z = eu.z - a.z, f = x * sx + z * sz, parado = f > 0 && f < 1.6 && Math.abs(x * sz - z * sx) < 0.9; // espera a moto sair da frente
    a.v += ((parado ? 0 : a.ritmo * (Math.abs(dif) > 0.6 ? 0.5 : 1)) - a.v) * Math.min(1, dt * (parado ? 6 : 1.5));
    // Anda direto para o alvo quando já está quase alinhado, para não orbitar o nó
    const h = Math.abs(dif) < 0.9 ? alvo : a.h;
    a.x += Math.sin(h) * a.v * dt; a.z += Math.cos(h) * a.v * dt;
    mostrar(a, t);
  }

  const MAX_VAGAS = 150, vagasPerto = () => [...mundo.quadras.values()].filter(q => q.grupo && Math.hypot(q.x - eu.x, q.z - eu.z) < 260).flatMap(q => q.vagas).slice(0, MAX_VAGAS);
  const contatos = criarContatos(andantes.length + 4 + MAX_VAGAS);
  cena.add(contatos);
  const pousar = () => contatos.userData.pousar([
    { x: eu.x, z: eu.z, h: eu.h, larg: eu.pe ? 0.75 : V.larg, comp: eu.pe ? 0.75 : V.comp }, ...(eu.pe ? [{ x: modelo.objeto.position.x, z: modelo.objeto.position.z, h: modelo.objeto.rotation.y, larg: V.larg, comp: V.comp }] : []), ...vagasPerto().map(v => ({ ...v, larg: 2.5, comp: 5 })), ...andantes.map(a => ({ x: a.x, z: a.z, h: a.h, larg: a.pe ? 0.75 : 2.5, comp: a.pe ? 0.75 : 5 })),
    ...fila.filter(f => f.visible).map(f => ({ x: f.position.x, z: f.position.z, h: 0, larg: 0.75, comp: 0.75 })),
  ]);

  // ---- Trabalhos ----
  const barraca = criarBarraca(), fila = NOMES.map(n => criarPessoa(sorte, true, 28, CLIENTES[n])), feixe = criarFeixe();
  for (const o of [barraca, ...fila, feixe]) { o.visible = false; cena.add(o); }
  const setas = new T.InstancedMesh(formaSeta(), new T.MeshBasicMaterial({ color: '#19c3ae', transparent: true, opacity: 0.9, depthWrite: false }), 40);
  setas.frustumCulled = false; setas.renderOrder = -30; cena.add(setas);
  const placar = guardado();
  modelo.pintar(placar.veiculos[meu].cor);
  const pedido = {}; // sem Trabalho aceito, `etapa` fica vazia; `vez` é a leva da parada atual
  const fone = criarCelular(anterior => (corrida ? sortearCorrida : sortearEntrega)({ malha, lugares, comidas: cidade.comidas, clientes: NOMES, eu, anterior, espaco: placar.veiculos[meu].espaco }));
  const conversa = criarConversa(cidade.curiosidades.map(({ texto, em }) => { if (!em) return { texto }; const [x, z] = projetar(em); return { texto, x, z }; }));
  let guia = {}, rota = [], inicio = 0;
  const boneco = leva => fila[NOMES.indexOf(leva.cliente)];

  function novaEtapa(etapa, vez = 0) {
    const todas = levas(fone.trabalho), t = todas[vez], lugar = etapa === 'buscar' ? fone.trabalho.origem : t.destino;
    pedido.etapa = etapa; pedido.lugar = lugar; pedido.ativo = true; pedido.vez = vez;
    if (!vez) inicio = relogio; // o tempo do segundo destino conta desde a retirada
    pedido.dica = false; guia = {};
    pedido.comida = t.comida; pedido.cliente = t.cliente;
    barraca.visible = !corrida && etapa === 'buscar';
    // Quem já foi atendido continua na calçada até a próxima retirada
    if (etapa === 'buscar') { pedido.passeio = null; fila.forEach(f => { f.visible = false; }); }
    barraca.position.set(lugar.x, 0, lugar.z); barraca.rotation.y = lugar.h;
    // Na Entrega o Cliente espera no destino; na Corrida o Passageiro espera na origem
    if (corrida === (etapa === 'buscar')) (corrida ? todas : [t]).forEach((leva, i) => {
      const f = boneco(leva), ao = d => ({ x: lugar.x + Math.cos(lugar.h) * d, z: lugar.z - Math.sin(lugar.h) * d, h: 0 }), p = ao(i && ([0.9, -0.9].find(d => cabe(terreno, PESSOA, ao(d))) ?? 0.9)); // dois esperam lado a lado
      f.visible = true; f.position.set(p.x, 0, p.z); f.rotation.y = lugar.h;
    });
    feixe.position.set(lugar.x, 0, lugar.z); feixe.visible = true;
    feixe.userData.mostrar(corrida ? etapa === 'buscar' ? '🙋' : '📍' : etapa === 'buscar' ? pedido.comida.emoji : '🏠');
    cartao();
  }
  function cartao() {
    const { etapa, comida, cliente, lugar, vez } = pedido, todas = levas(fone.trabalho), dois = etapa === 'buscar' && todas.length > 1, quem = dois ? '2 passageiros' : cliente, que = dois ? '2 pedidos' : comida?.nome;
    const [icone, titulo, onde] = !etapa ? ['📱', 'Atenda o celular', 'Tem trabalho novo'] : guia.volta ? [V.icone, `Volte para ${V.nome}`, corrida ? `Depois ${etapa === 'buscar' ? 'busque' : 'leve'} ${quem}` : etapa === 'buscar' ? `Depois pegue: ${que}` : `Depois leve para ${cliente}`]
      : corrida ? etapa === 'buscar' ? ['🙋', `Busque ${quem}`, lugar.rua ?? 'Siga as setas'] : ['📍', `Leve ${cliente}`, lugar.rua ?? 'Siga as setas']
      : etapa === 'buscar' ? [comida.emoji, `Pegue: ${que}`, lugar.nome] : ['🏠', `Entregue para ${cliente}`, lugar.rua ?? 'Siga as setas'];
    $('icone').textContent = icone; $('titulo').textContent = titulo; $('onde').textContent = onde;
    const faltam = etapa && todas.length > 1 ? todas.length - vez + (etapa === 'buscar') : 0;
    $('paradas').hidden = !faltam; $('paradas').textContent = '📍'.repeat(faltam); $('paradas').setAttribute('aria-label', faltam > 1 ? `Faltam ${faltam} paradas` : 'Falta 1 parada');
  }
  function chegar() {
    const todas = levas(fone.trabalho), { vez } = pedido, leva = todas[vez], resta = vez < todas.length - 1;
    pedido.ativo = false; feixe.visible = false; setas.count = 0; rota = []; conversa.calar();
    if (corrida && pedido.etapa === 'buscar') { som.notas([523, 784]); return passear(1); }
    if (pedido.etapa === 'buscar') { pedido.levando = true; jogador.userData.segurar(true); som.notas([523, 784]); avisar(...resta ? [`${todas.map(l => l.comida.emoji).join('')} Pegou os 2 pedidos!`, 'Agora leve para os clientes'] : [`${pedido.comida.emoji} Pegou o pedido!`, 'Agora leve para o cliente']); setTimeout(novaEtapa, 1500, 'entregar'); return; }
    if (corrida) passear(-1);
    pedido.levando = resta; jogador.userData.segurar(!corrida && resta);
    const n = estrelas(relogio - inicio, leva.percurso, TRABALHOS[app].parada * (vez + 1));
    const ganho = pagamento(app, leva.metros) + gorjeta(n);
    placar.trabalhos++; placar.estrelas += n; placar.dinheiro += ganho; salvar(placar); mostrarPlacar();
    som.notas([523, 659, 784, 1047]);
    avisar(`${'⭐'.repeat(n)} +R$ ${ganho}`, `${pedido.cliente}: “${um(corrida ? cidade.falasDePassageiro : cidade.falas)}”`);
    if (resta) return setTimeout(novaEtapa, 1500, 'entregar', vez + 1);
    fone.concluir();
    setTimeout(tocar, 3200);
  }

  // O Passageiro vai da calçada até a porta do carro (1) ou da porta até a calçada (-1). O carro espera só o embarque.
  function passear(rumo) {
    const todas = levas(fone.trabalho), quem = (rumo > 0 ? todas : [todas[pedido.vez]]).map(boneco), porta = [V.lado, -V.lado].map(d => ({ x: eu.x + Math.cos(eu.h) * d, z: eu.z - Math.sin(eu.h) * d })).sort((a, b) => Math.hypot(a.x - pedido.lugar.x, a.z - pedido.lugar.z) - Math.hypot(b.x - pedido.lugar.x, b.z - pedido.lugar.z))[0];
    if (rumo < 0) { quem[0].position.set(porta.x, 0, porta.z); quem[0].visible = true; }
    const { x, z } = rumo > 0 ? porta : pedido.lugar;
    pedido.passeio = { quem, x, z, v: Math.max(1.8, ...quem.map(p => Math.hypot(x - p.position.x, z - p.position.z) / 2.5)), espera: rumo > 0 };
  }
  function levarPassageiro(dt) {
    const c = pedido.passeio;
    if (c) {
      let andando = false;
      for (const p of c.quem) {
        const dx = c.x - p.position.x, dz = c.z - p.position.z, d = Math.hypot(dx, dz), k = d > c.v * dt ? c.v * dt / d : 1; // quem chegou à porta espera o outro
        p.position.x += dx * k; p.position.z += dz * k;
        if (d > 0.05) p.rotation.y = Math.atan2(dx, dz);
        if (k < 1) andando = true;
      }
      if (!andando) {
        pedido.passeio = null;
        if (c.espera) {
          for (const p of c.quem) p.visible = false;
          pedido.levando = true; conversa.embarcar(); som.notas([392, 330]); avisar(c.quem.length > 1 ? '🙋🙋 Os 2 entraram!' : `🙋 ${pedido.cliente} entrou!`, 'Agora leve até o destino', 1800); novaEtapa('entregar');
        }
      }
    }
    for (const f of fila) if (f.visible) f.userData.animar(relogio, c?.quem.includes(f) ? c.v : 0);
  }

  // A pé, o jogador não ouve o Passageiro: a conversa espera ele voltar ao volante
  function conversar(dt) {
    const texto = corrida && pedido.ativo && pedido.etapa === 'entregar' && !eu.pe ? conversa.passar(dt, eu, Math.hypot(pedido.lugar.x - eu.x, pedido.lugar.z - eu.z) < 120) : null;
    $('fala').classList.toggle('ver', !!texto);
    if (texto && $('dito').textContent !== texto) { $('quem').textContent = `🙋 ${pedido.cliente}:`; $('dito').textContent = texto; }
  }

  // ---- Celular ----
  const tela = $('celular'), garagem = $('garagem'), pausado = () => tela.open || garagem.open;
  function tocar() {
    fone.tocar();
    pedido.etapa = null; $('falta').textContent = ''; cartao();
    som.notas([880, 988, 880, 988]);
    chamar();
  }
  // Avisa que há Oferta; andando, pede para parar antes
  function chamar() {
    const parado = podeAbrir(eu);
    $('atender').hidden = !fone.oferta;
    $('oficina').setAttribute('aria-disabled', aBordo());
    $('atender').classList.toggle('anda', !parado);
    $('toque').textContent = parado ? 'Atender' : 'Pare para atender';
  }
  function abrir() {
    if (tela.open) return tela.close();
    if (garagem.open || !fone.oferta && !fone.trabalho) return;
    if (!podeAbrir(eu)) return avisar('✋ Pare primeiro', `Celular só com ${V.parado}`, 1500);
    soltar(); som.motor(0); mostrarOferta(); tela.showModal();
  }
  function mostrarOferta() {
    const o = fone.oferta ?? fone.trabalho, nova = !!fone.oferta;
    const todas = levas(o).slice(nova ? 0 : pedido.vez), [a, b] = todas; // só o que falta levar
    $('chamada').textContent = nova ? b ? 'Quer levar os dois?' : 'Quer levar?' : `${pedido.levando ? 'Leve' : corrida ? 'Busque' : 'Pegue'} ${b ? 'os 2' : 'o'} ${corrida ? 'passageiro' : 'pedido'}${b ? 's' : ''}`;
    const vai = l => corrida ? b ? ['📍', l.cliente, l.destino.rua ?? 'Siga as setas'] : ['📍', l.destino.rua ?? 'Siga as setas', 'Destino'] : [b ? l.comida.emoji : '🏠', l.cliente, l.destino.rua ?? ''];
    const linhas = [...corrida ? ['🙋', b ? '2 passageiros' : a.cliente, o.origem.rua ?? ''] : [b ? '🛍️' : a.comida.emoji, b ? '2 pedidos' : a.comida.nome, o.origem.nome], ...vai(a), ...b ? vai(b) : []];
    ['deIcone', 'deNome', 'deLugar', 'ateIcone', 'ateNome', 'ateLugar', 'maisIcone', 'maisNome', 'maisLugar'].forEach((id, i) => { $(id).textContent = linhas[i] ?? ''; });
    $('mais').hidden = !b;
    $('oMetros').textContent = `${Math.floor(todas.at(-1).percurso / 10) * 10} m de viagem`; // para baixo, para bater com o pagamento por 100 m completos
    $('oPaga').textContent = `R$ ${todas.reduce((s, l) => s + pagamento(app, l.metros), 0)} + gorjeta${b ? 's' : ''}`;
    $('aceitar').textContent = nova ? '✅ Aceitar' : '👍 Continuar'; $('outra').hidden = !nova;
  }
  $('aceitar').onclick = () => { if (fone.oferta) { fone.aceitar(); som.notas([523, 784]); novaEtapa('buscar'); chamar(); } tela.close(); };
  $('outra').onclick = () => { fone.outra(); mostrarOferta(); som.notas([660]); };
  $('guardar').onclick = () => tela.close();
  $('trocar').onclick = () => location.reload(); // volta ao início; o progresso já está salvo
  $('app').className = `app ${app}`; $('app').textContent = TRABALHOS[app].icone; $('nomeDoApp').textContent = TRABALHOS[app].nome;
  for (const id of ['atender', 'telefone']) $(id).onclick = () => { $(id).blur(); abrir(); };

  // ---- Garagem ----
  const aBordo = () => !!(pedido.levando || pedido.passeio?.espera);
  let tinta; // a cor escolhida na paleta, ainda não comprada
  function abrirGaragem() {
    if (garagem.open) return garagem.close();
    if (tela.open) return;
    if (aBordo()) return avisar('🔧 Garagem fechada', 'Termine o trabalho primeiro', 1800);
    soltar(); som.motor(0); tinta = placar.veiculos[meu].cor; mostrarGaragem(); garagem.showModal();
  }
  function mostrarGaragem() {
    const { velocidade, espaco, cor } = placar.veiculos[meu];
    $('cofre').textContent = `R$ ${placar.dinheiro}`;
    for (const b of $('cores').children) b.setAttribute('aria-pressed', b.dataset.cor === tinta);
    const botao = (id, item, tem, verbo) => {
      const falta = PRECOS[item][meu] - placar.dinheiro;
      $(id).textContent = tem || (falta > 0 ? `R$ ${PRECOS[item][meu]} · falta${falta > 1 ? 'm' : ''} R$ ${falta}` : `${verbo} por R$ ${PRECOS[item][meu]}`);
      $(id).setAttribute('aria-disabled', !!tem || falta > 0);
    };
    botao('turbinar', 'velocidade', velocidade && '✅ Já tem', 'Comprar');
    botao('ampliar', 'espaco', espaco && '✅ Já tem', 'Comprar');
    botao('pintar', 'cor', tinta === cor && '✅ Cor de agora', `Pintar de ${CORES[tinta]}`);
  }
  function levar(item, valor) {
    if (!comprar(placar, meu, item, valor)) return som.notas([220]);
    if (item === 'espaco') fone.outra(); // a Oferta que já tocava era de um só
    salvar(placar); modelo.pintar(placar.veiculos[meu].cor);
    mostrarPlacar(); mostrarGaragem(); som.notas([523, 659, 784]);
  }
  $('cores').replaceChildren(...Object.entries(CORES).map(([cor, nome]) => {
    const b = document.createElement('button');
    b.dataset.cor = b.style.background = cor; b.setAttribute('aria-label', nome);
    b.onclick = () => { tinta = cor; mostrarGaragem(); };
    return b;
  }));
  $('nomeDaGaragem').textContent = `Garagem d${V.nome}`;
  $('leva').textContent = `Leva dois ${corrida ? 'passageiros' : 'pedidos'}`;
  $('turbinar').onclick = () => levar('velocidade');
  $('ampliar').onclick = () => levar('espaco');
  $('pintar').onclick = () => levar('cor', tinta);
  $('sair').onclick = () => garagem.close();
  $('oficina').onclick = () => { $('oficina').blur(); abrirGaragem(); };

  const mostrarPlacar = () => { $('dinheiro').textContent = placar.dinheiro; $('entregas').textContent = placar.trabalhos; $('estrelas').textContent = placar.estrelas; };

  // ---- Controles ----
  const tecla = {}, MAPA = { ArrowUp: 'cima', KeyW: 'cima', ArrowDown: 'baixo', KeyS: 'baixo', Space: 'baixo', ArrowLeft: 'esq', KeyA: 'esq', ArrowRight: 'dir', KeyD: 'dir' };
  for (const [tipo, v] of [['keydown', true], ['keyup', false]]) addEventListener(tipo, e => { if (!pausado() && MAPA[e.code] && document.activeElement !== $('som')) { tecla[MAPA[e.code]] = v; e.preventDefault(); } });
  const soltar = () => { for (const k in tecla) tecla[k] = false; };
  addEventListener('blur', soltar);
  document.addEventListener('visibilitychange', () => { soltar(); if (document.hidden) som.motor(0); });
  for (const b of document.querySelectorAll('[data-tecla]')) {
    b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); tecla[b.dataset.tecla] = true; };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { tecla[b.dataset.tecla] = false; };
  }
  const som = criarSom();
  $('som').onclick = () => { const l = som.alternar(); $('som').textContent = l ? '🔊' : '🔇'; $('som').setAttribute('aria-pressed', l); $('som').blur(); };

  const vago = (x, z) => cabe(terreno, eu.pe ? PESSOA : V, { x, z, h: eu.h });
  let susto = 0, vaga = null;

  // ---- Descer e subir ----
  function descer() {
    vaga = encostar(malha, terreno, eu, pedido.ativo ? [pedido.lugar] : [], V);
    if (!podeDescer(eu, vaga) || pedido.passeio?.espera) return;
    veiculo = vaga;
    const p = desembarque(terreno, veiculo, carros, V), l = pedido.lugar, perto = pedido.ativo && Math.hypot(l.x - p.x, l.z - p.z) < 25;
    Object.assign(eu, p, { v: 0, giro: 0, pe: true, h: perto ? Math.atan2(l.x - p.x, l.z - p.z) : veiculo.h });
    trocarCorpo();
  }
  function subir() {
    if (!podeSubir(eu, veiculo, V)) return;
    Object.assign(eu, veiculo, { v: 0, giro: 0, pe: false });
    trocarCorpo();
  }
  function trocarCorpo() {
    jogador.visible = eu.pe; if (modelo.piloto) modelo.piloto.visible = !eu.pe;
    jogador.userData.segurar(!corrida && !!pedido.levando);
    som.notas(eu.pe ? [440, 392] : [392, 440]); som.motor(0);
    oferecer(true);
  }
  // O botão só aparece quando dá para usar
  function oferecer(ja) {
    if (!ja && quadros % 6) return;
    chamar();
    vaga = eu.pe || Math.abs(eu.v) >= 1 ? null : encostar(malha, terreno, eu, pedido.ativo ? [pedido.lugar] : [], V);
    $('descer').hidden = pedido.passeio?.espera || !(podeDescer(eu, vaga) || podeSubir(eu, veiculo, V));
    $('acao').textContent = eu.pe ? `${V.icone} Subir` : '🚶 Descer';
  }
  const trocar = () => eu.pe ? subir() : descer();
  $('descer').onclick = () => { trocar(); $('descer').blur(); };
  addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'KeyT') abrir(); if (e.code === 'KeyM') abrirGaragem(); if (e.code === 'KeyE' && !pausado()) trocar(); });

  function andar(dt) {
    const alvo = tecla.cima ? ANDAR : tecla.baixo ? -1.6 : 0;
    eu.v += Math.sign(alvo - eu.v) * Math.min(Math.abs(alvo - eu.v), 14 * dt);
    eu.giro += ((tecla.esq ? 1 : 0) - (tecla.dir ? 1 : 0) - eu.giro) * Math.min(1, dt * 10);
    eu.h += eu.giro * dt * 2.8;
    const nx = eu.x + Math.sin(eu.h) * eu.v * dt, nz = eu.z + Math.cos(eu.h) * eu.v * dt;
    if (vago(nx, nz)) { eu.x = nx; eu.z = nz; } else if (vago(nx, eu.z)) eu.x = nx; else if (vago(eu.x, nz)) eu.z = nz;
    else { const l = raspar(terreno, PESSOA, eu, eu.v * dt); if (l) Object.assign(eu, l); else eu.v = 0; }
    susto -= dt;
    const parados = [...corpo(V, veiculo).map(p => ({ ...p, r: corrida ? 1.2 : 0.6 })), ...(barraca.visible ? [{ ...barraca.position, r: 1.1 }] : []), ...fila.filter(f => f.visible).map(f => ({ ...f.position, r: 0.6 }))];
    for (const a of [...parados, ...andantes]) {
      const x = eu.x - a.x, z = eu.z - a.z, d = Math.hypot(x, z) || 1, min = a.r ?? (a.pe ? 0.6 : 1.9);
      if (d >= min) continue;
      if (a.pe) { a.x -= x / d * (min - d); a.z -= z / d * (min - d); continue; }
      const px = eu.x + x / d * (min - d), pz = eu.z + z / d * (min - d);
      if (vago(px, pz)) { eu.x = px; eu.z = pz; }
      if (a.r || a.v < 1) continue;
      a.v = 0; // o carro para na hora, e ninguém se machuca
      if (susto <= 0) { susto = 2.5; som.buzina(); avisar('Opa! 😅', 'Olhe antes de atravessar', 1300); }
    }
    jogador.position.set(eu.x, 0, eu.z); jogador.rotation.y = eu.h;
    jogador.userData.animar(relogio, eu.v);
    // O veículo desliza até a beira da rua, e a moto fica apoiada no pé
    const o = modelo.objeto, k = Math.min(1, dt * 9);
    o.position.x += (veiculo.x - o.position.x) * k; o.position.z += (veiculo.z - o.position.z) * k;
    o.rotation.y += Math.atan2(Math.sin(veiculo.h - o.rotation.y), Math.cos(veiculo.h - o.rotation.y)) * k;
    modelo.casco.rotation.z += (V.apoio - modelo.casco.rotation.z) * k;
  }
  function pilotar(dt) {
    const ch = terreno.em(eu.x, eu.z), max = ch & RUA ? velocidadeMaxima(meu, placar.veiculos[meu]) : ch & VERDE ? 7 : 9, acelera = tecla.cima ? 1 : 0;
    if (pedido.passeio?.espera) eu.v = 0; // o passageiro está entrando
    else if (tecla.baixo) eu.v = Math.max(-3.5, eu.v - (eu.v > 0 ? 20 : 6) * dt);
    else if (acelera && eu.v < max) eu.v = Math.min(max, eu.v + (eu.v < 0 ? 20 : V.acelera) * dt);
    else eu.v -= Math.sign(eu.v) * Math.min(Math.abs(eu.v), (eu.v > max ? 12 : 4) * dt);
    const vira = (tecla.esq ? 1 : 0) - (tecla.dir ? 1 : 0);
    eu.giro += (vira - eu.giro) * Math.min(1, dt * 7);
    const manobra = acelera ? 0.45 : 0; // acelerando contra a parede ainda dá para virar e sair
    const lugar = pedido.passeio?.espera ? null : ajeitar(terreno, V, { x: eu.x, z: eu.z, h: eu.h + eu.giro * dt * (eu.v < 0 && !acelera ? -1 : 1) * Math.max(manobra, Math.min(1, Math.abs(eu.v) / 4)) * (V.vira - Math.abs(eu.v) * 0.055) });
    if (lugar) Object.assign(eu, lugar);
    const nx = eu.x + Math.sin(eu.h) * eu.v * dt, nz = eu.z + Math.cos(eu.h) * eu.v * dt;
    if (vago(nx, nz)) { eu.x = nx; eu.z = nz; }
    else if (vago(nx, eu.z)) { eu.x = nx; eu.v *= 1 - 2.5 * dt; }
    else if (vago(eu.x, nz)) { eu.z = nz; eu.v *= 1 - 2.5 * dt; }
    else {
      const l = raspar(terreno, V, eu, eu.v * dt);
      if (l) { Object.assign(eu, l); eu.v *= 1 - 2.5 * dt; } else eu.v *= -0.25;
    }
    susto -= dt;
    for (const a of andantes) {
      const b = batida(V, eu, a);
      if (!b) continue;
      if (a.pe) { a.x -= b.x * b.falta; a.z -= b.z * b.falta; eu.v *= 1 - 4 * dt; continue; } // a pessoa dá um passo para o lado
      const px = eu.x + b.x * b.falta, pz = eu.z + b.z * b.falta;
      if (vago(px, pz)) { eu.x = px; eu.z = pz; }
      eu.v *= 0.4;
      if (susto <= 0) { susto = 2.5; som.buzina(); avisar('Opa! 😅', 'Cuidado com os carros', 1300); }
    }
    modelo.objeto.position.set(eu.x, 0, eu.z); modelo.objeto.rotation.y = eu.h;
    modelo.casco.rotation.z = -eu.giro * Math.min(1, Math.abs(eu.v) / 10) * V.inclina;
    for (const r of modelo.rodas) r.rotation.x += eu.v * dt / 0.34;
    som.motor(1 + Math.abs(eu.v));
  }

  const olho = new T.Vector3(), mira = new T.Vector3();
  let hCam = eu.h, vista = placar.camera, corte = true; // corte: a câmera pula para o lugar em vez de deslizar
  const verDe = i => { vista = placar.camera = i; corte = true; salvar(placar); avisar(`🎥 ${CAMERAS[i].nome}`, CAMERAS[i].alto && !toque ? 'G gira ou trava a vista' : '', 1500); };
  const girar = () => { const c = CAMERAS[vista]; if (!c.alto) return; c.gira = !c.gira; avisar('🧭', c.gira ? `A vista gira com ${V.nome}` : 'Norte sempre em cima', 1500); };
  $('camera').onclick = () => { verDe((vista + 1) % CAMERAS.length); $('camera').blur(); };
  addEventListener('keydown', e => { if (e.repeat || pausado()) return; if (e.code === 'KeyC') verDe((vista + 1) % CAMERAS.length); if (e.code === 'KeyG') girar(); });
  function filmar(dt) {
    const c = CAMERAS[vista], rumo = c.alto && !c.gira ? Math.PI : eu.h;
    hCam += Math.atan2(Math.sin(rumo - hCam), Math.cos(rumo - hCam)) * (corte ? 1 : Math.min(1, dt * 3.2));
    if (c.alto) filmarDeCima(c, dt); else filmarDaRua(corte ? 0 : dt);
    corte = false;
    const passo = 170 / sol.shadow.mapSize.x * 8, s = c.alto ? 0 : 40; // anda em degraus para a sombra não tremer
    sol.target.position.set(Math.round((eu.x + Math.sin(hCam) * s) / passo) * passo, 0, Math.round((eu.z + Math.cos(hCam) * s) / passo) * passo);
    sol.position.copy(sol.target.position).addScaledVector(SOL, 220);
  }
  function filmarDeCima(c, dt) {
    const sx = Math.sin(hCam), sz = Math.cos(hCam), adiante = c.frente * Math.max(0, eu.v) / 15;
    const zoom = (camera.aspect < 1 ? c.emPe : 1) * (eu.pe ? 0.55 : V.camera.zoom) * (1 + Math.abs(eu.v) / 15 * 0.18); // corre mais, vê mais longe
    olho.set(eu.x + Math.sin(eu.h) * adiante, 0, eu.z + Math.cos(eu.h) * adiante);
    const baixo = (camera.aspect < 1 ? 7 : 4) * (eu.pe ? 0.55 : 1); // moto abaixo do meio da tela: em pé, mais, para ver o semáforo a tempo
    if (c.atras) olho.set(olho.x + sx * baixo, 0, olho.z + sz * baixo);
    mira.lerp(olho, corte ? 1 : Math.min(1, dt * 6));
    altura += (zoom - altura) * (corte ? 1 : Math.min(1, dt * 2));
    camera.position.set(mira.x - sx * c.atras * altura, c.alto * altura, mira.z - sz * c.atras * altura);
    camera.up.set(sx, 0, sz); camera.lookAt(mira);
    camera.fov = c.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    MOTO_VISTA.value.set(eu.x, 0.8, eu.z).applyMatrix4(camera.matrixWorldInverse);
  }
  let altura = 1;
  function filmarDaRua(dt) {
    MOTO_VISTA.value.set(0, 0, 0); camera.up.set(0, 1, 0);
    const sx = Math.sin(hCam), sz = Math.cos(hCam);
    let d = 2;
    const max = eu.pe ? 4.2 : V.camera.longe;
    while (d < max && !(terreno.em(eu.x - sx * (d + 0.6), eu.z - sz * (d + 0.6)) & 8)) d += 0.3; // não entra em parede
    olho.set(eu.x - sx * d, (eu.pe ? 2.5 : V.camera.alto) + (max - d) * 0.25, eu.z - sz * d);
    camera.position.lerp(olho, dt ? Math.min(1, dt * 9) : 1);
    camera.lookAt(mira.set(eu.x + sx * 5, 1.5, eu.z + sz * 5));
    camera.fov += (60 + Math.abs(eu.v) * 0.7 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix();
  }

  const mini = criarMiniMapa(mapa, casas, raio, mundo.lugares, V.icone), m4 = new T.Matrix4(), q4 = new T.Quaternion(), UM = new T.Vector3(1, 1, 1), MEIO = new T.Vector3(0.45, 1, 0.45);
  function guiar(t) {
    if (!pedido.ativo) return;
    // A pé e longe do lugar, o próximo passo é voltar para o veículo. Corrida só se faz no carro.
    const volta = corrida ? !!eu.pe : voltaAoVeiculo(eu, pedido.lugar, veiculo), alvo = volta ? veiculo : pedido.lugar;
    if (guia.alvo !== alvo || guia.pe !== !!eu.pe) {
      guia = { alvo, volta, pe: !!eu.pe, campo: eu.pe ? caminhosAPe(malha, volta ? noMaisPerto(malha, alvo.x, alvo.z) : alvo.no) : caminhosAte(malha, alvo.no) };
      cartao();
    }
    const d = Math.hypot(alvo.x - eu.x, alvo.z - eu.z), reto = d < (eu.pe ? 25 : 18) && caminhoLivre(terreno, eu, alvo);
    rota = reto ? [[eu.x, eu.z], [alvo.x, alvo.z]] : ateAPorta(trajeto(malha, guia.campo, eu.x, eu.z), alvo);
    if (reto && !eu.pe && !pedido.dica) { pedido.dica = true; if (corrida) avisar('✋ Pare perto', pedido.etapa === 'buscar' ? fone.trabalho.segundo ? 'Os 2 passageiros vão entrar' : `${pedido.cliente} vai entrar` : `${pedido.cliente} vai descer`, 2200); else avisar('🚶 Pare e desça', toque ? 'Toque em Descer' : 'Aperte E', 2200); }
    let n = 0, total = 0;
    for (let i = 1; i < rota.length; i++) total += Math.hypot(rota[i][0] - rota[i - 1][0], rota[i][1] - rota[i - 1][1]);
    const vao = eu.pe ? 2.4 : 7; // a pé, setas menores e mais juntas
    let resto = (eu.pe ? 0.8 : 3) + (total + t * (eu.pe ? 2 : 5)) % vao; // contado do destino: as setas não andam junto com a moto
    for (let i = 1; i < rota.length && n < 14; i++) {
      const [ax, az] = rota[i - 1], [bx, bz] = rota[i], l = Math.hypot(bx - ax, bz - az);
      for (; resto < l && n < 14; resto += vao) if (resto >= 0) setas.setMatrixAt(n++, m4.compose(new T.Vector3(ax + (bx - ax) * resto / l, 0, az + (bz - az) * resto / l), q4.setFromAxisAngle(T.Object3D.DEFAULT_UP, Math.atan2(bx - ax, bz - az)), eu.pe ? MEIO : UM));
      resto -= l;
    }
    setas.count = n; setas.instanceMatrix.needsUpdate = true;
    $('falta').textContent = `${d < 30 ? Math.round(d) : Math.round(d / 10) * 10} m`;
    if (corrida ? parouPerto(terreno, eu, pedido.lugar) : chegou(eu, pedido.lugar)) chegar();
  }
  // Contramão não é punida: depois de um instante aparece uma placa com o sentido certo
  let contra = 0;
  function conferirMao(dt) {
    const certo = !eu.pe && Math.abs(eu.v) > 1 ? rumoCerto(malha, eu.x, eu.z, eu.v < 0 ? eu.h + Math.PI : eu.h) : null;
    contra = certo === null ? Math.max(0, contra - dt * 2) : Math.min(1.6, contra + dt);
    if (certo !== null && contra > 1) { $('mao').hidden = false; $('sentido').style.transform = `rotate(${hCam - certo}rad)`; }
    if (!contra) $('mao').hidden = true;
  }
  const ruas = mapa.ruas.filter(r => r.n && deCarro(r));
  function nomeDaRua() {
    let nome = '', melhor = 9;
    for (const r of ruas) for (let i = 2; i < r.p.length; i += 2) {
      const ax = r.p[i - 2], az = r.p[i - 1], dx = r.p[i] - ax, dz = r.p[i + 1] - az, t = Math.max(0, Math.min(1, ((eu.x - ax) * dx + (eu.z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - eu.x, az + dz * t - eu.z);
      if (d < melhor) { melhor = d; nome = r.n; }
    }
    const marco = mundo.lugares.map(l => [Math.hypot(l.x - eu.x, l.z - eu.z) / l.perto, l]).filter(([d]) => d < 1).sort((a, b) => a[0] - b[0])[0]?.[1];
    $('rua').textContent = marco ? `📍 ${marco.nome}` : nome || cidade.lugar;
  }

  let relogio = 0, antes = performance.now(), quadros = 0;
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    if (pausado()) return render.render(cena, camera); // com o celular na mão ou na Garagem, o jogo e o tempo param
    relogio += dt;
    if (eu.pe) andar(dt); else pilotar(dt);
    oferecer();
    dirigir(dt, relogio);
    for (const a of pessoas) caminhar(a, dt, relogio);
    filmar(dt); guiar(relogio); conferirMao(dt);
    levarPassageiro(dt); conversar(dt);
    pousar();
    feixe.userData.animar(relogio);
    mundo.construir(eu, toque ? 5 : 4);
    mundo.animar(relogio, eu);
    if (quadros++ % 3 === 0) mini(eu, rota, pedido.ativo && pedido.lugar, fone.trabalho?.segundo && pedido.ativo ? levas(fone.trabalho).map(l => l.destino) : [], eu.pe && veiculo, CAMERAS[vista].alto ? hCam : eu.h);
    if (quadros % 20 === 0) nomeDaRua();
    render.render(cena, camera);
  }
  mostrarPlacar(); tocar(); filmar(0);
  mundo.construir(eu, 700); // a rua em volta já aparece pronta; o resto chega durante o jogo
  render.compile(cena, camera); // prepara também o que ainda não está à vista: a primeira pessoa a aparecer travava o quadro
  render.setAnimationLoop(quadro);
  globalThis.trampos = { eu, app, terreno, cena, pedido, malha, render, camera, tecla, trocar, fone, get rota() { return rota; }, get veiculo() { return veiculo; }, verDe, girar, carros, transito, quadras: mundo.quadras, lugares: mundo.lugares }; // para inspecionar pelo console
}

const um = l => l[Math.floor(Math.random() * l.length)];
let sumir;
function avisar(grande, pequeno, ms = 2600) {
  $('grande').textContent = grande; $('pequeno').textContent = pequeno; $('aviso').classList.add('ver');
  clearTimeout(sumir); sumir = setTimeout(() => $('aviso').classList.remove('ver'), ms);
}
function guardado() { try { return lerProgresso(localStorage.getItem('trampos')); } catch { return lerProgresso(null); } } // sem armazenamento: joga sem salvar
function salvar(p) { try { localStorage.setItem('trampos', JSON.stringify(p)); } catch { /* idem */ } }

function formaSeta() {
  const s = new T.Shape([[0, 1.1], [0.62, 0.1], [0.62, -0.65], [0, 0.35], [-0.62, -0.65], [-0.62, 0.1]].map(p => new T.Vector2(...p)));
  return new T.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI);
}
function criarFeixe() {
  const g = new T.Group(), alto = 26;
  const luz = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, alto, 32, 1, true).translate(0, alto / 2, 0), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: 'varying float a; void main(){ a=1.-position.y/26.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(1.,.72,.12,a*a*.6); }',
  }));
  const aro = new T.Mesh(new T.RingGeometry(2.4, 3.1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffc42e', depthWrite: false }));
  aro.renderOrder = -29;
  const icone = new T.Sprite(new T.SpriteMaterial({ transparent: true, fog: false }));
  icone.scale.setScalar(2.6);
  g.add(luz, aro, icone);
  g.userData.mostrar = e => { icone.material.map?.dispose(); icone.material.map = texturaTexto(e, 128, 128, '#fff'); icone.material.needsUpdate = true; };
  g.userData.animar = t => { icone.position.y = 5.4 + Math.sin(t * 2.4) * 0.35; aro.scale.setScalar(1 + Math.sin(t * 4) * 0.08); };
  return g;
}

function criarMiniMapa(mapa, casas, raio, lugares, icone) {
  const fundo = document.createElement('canvas'), E = Math.min(1.5, 1500 / raio); // pixels por metro
  fundo.width = fundo.height = raio * 2 * E;
  const f = fundo.getContext('2d');
  f.fillStyle = '#e9dfcb'; f.fillRect(0, 0, fundo.width, fundo.width);
  f.scale(E, E); f.translate(raio, raio); f.lineCap = f.lineJoin = 'round';
  const caminho = p => { f.beginPath(); for (let i = 0; i < p.length; i += 2) f.lineTo(p[i], p[i + 1]); };
  const cheio = (p, c) => { caminho(p); f.fillStyle = c; f.fill(); };
  for (const v of mapa.verde) cheio(v.p, { quadra: '#dba06d', areia: '#f6e3b0' }[v.t] ?? '#a9cf83');
  for (const p of mapa.patios ?? []) if (p.t === 'vagas') cheio(p.p, '#d6d0c5');
  for (const a of [...mapa.agua, ...mapa.canais ?? [], ...mapa.mar ?? []]) cheio(a, '#5fb7dc');
  for (const c of [...casas, ...prediosDe(mapa)]) cheio(c.p, '#cfc0a6');
  for (const [cor, mais] of [['#b8a88c', 2], ['#ffffff', 0]]) for (const r of mapa.ruas) if (deCarro(r)) { caminho(r.p); f.strokeStyle = cor; f.lineWidth = r.l + mais; f.stroke(); }
  f.font = '22px sans-serif'; f.textAlign = 'center';
  const c = $('mini'), x = c.getContext('2d'), R = c.width / 2;
  return (eu, rota, alvo, destinos, veiculo, giro) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.width);
    x.save(); x.beginPath(); x.arc(R, R, R - 5, 0, 7); x.clip();
    x.fillStyle = '#d8cbb0'; x.fillRect(0, 0, c.width, c.width);
    x.translate(R, R); x.scale(1.25, 1.25); x.rotate(giro + Math.PI); x.translate(-eu.x, -eu.z);
    x.drawImage(fundo, -raio, -raio, raio * 2, raio * 2);
    if (rota.length) { x.beginPath(); x.moveTo(eu.x, eu.z); for (const p of rota) x.lineTo(...p); x.strokeStyle = '#12b3a0'; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke(); }
    x.fillStyle = '#8e5ea2';
    for (const l of lugares) { x.beginPath(); x.arc(l.x, l.z, 6, 0, 7); x.fill(); }
    // Com dois destinos, cada um leva o número da sua vez; o que já foi feito some, e a parada atual fica por cima
    const n = destinos.indexOf(alvo), depois = destinos.map((d, i) => [d, '#ffe7a8', i + 1]).slice(n + 1).reverse();
    for (const [p, cor, emoji] of [...depois, [alvo, '#ffb400', n < 0 ? '' : n + 1], [veiculo, '#fff6e0', icone]]) if (p) { // fica preso na borda quando está longe
      const dx = p.x - eu.x, dz = p.z - eu.z, d = Math.hypot(dx, dz), k = Math.min(1, (R / 1.25 - 16) / (d || 1));
      x.save(); x.translate(eu.x + dx * k, eu.z + dz * k); x.rotate(-giro - Math.PI);
      x.beginPath(); x.arc(0, 0, emoji ? 15 : 9, 0, 7); x.fillStyle = cor; x.fill(); x.lineWidth = 3; x.strokeStyle = emoji === icone ? '#d8322a' : emoji ? '#3b2415' : '#fff'; x.stroke();
      if (emoji) { x.fillStyle = '#3b2415'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 0, 1); }
      x.restore();
    }
    x.restore();
    x.translate(R, R); x.rotate(giro - eu.h);
    x.beginPath(); x.moveTo(0, -15); x.lineTo(10, 11); x.lineTo(0, 5); x.lineTo(-10, 11); x.closePath(); x.fillStyle = '#d8322a'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke();
  };
}

function criarSom() {
  const c = new AudioContext(), geral = c.createGain(), ronco = c.createOscillator(), filtro = c.createBiquadFilter(), g = c.createGain();
  geral.connect(c.destination);
  ronco.type = 'sawtooth'; filtro.type = 'lowpass'; filtro.frequency.value = 260; g.gain.value = 0;
  ronco.connect(filtro).connect(g).connect(geral); ronco.start();
  let ligado = true;
  const nota = (f, em, dur, tipo = 'triangle', vol = 0.16) => {
    const o = c.createOscillator(), v = c.createGain(), t = c.currentTime + em;
    o.type = tipo; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(v).connect(geral); o.start(t); o.stop(t + dur);
  };
  return {
    motor: v => { ronco.frequency.setTargetAtTime(42 + v * 5.5, c.currentTime, 0.1); g.gain.setTargetAtTime(v ? 0.035 + v * 0.0015 : 0, c.currentTime, 0.1); },
    notas: l => l.forEach((f, i) => nota(f, i * 0.12, 0.4)),
    buzina: () => { nota(420, 0, 0.14, 'square', 0.05); nota(420, 0.2, 0.2, 'square', 0.05); },
    alternar: () => { ligado = !ligado; geral.gain.value = ligado ? 1 : 0; return ligado; },
  };
}
