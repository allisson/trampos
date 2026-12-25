// Texturas desenhadas na hora: nenhuma imagem para baixar.
import * as T from 'three';
import { sorteio } from './entrega.js';

function tela(l, a, desenhar) {
  const c = document.createElement('canvas');
  c.width = l; c.height = a;
  desenhar(c.getContext('2d'), l, a, sorteio(l * 7 + a));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function granulado(x, l, a, r, base, cores, qtd, tam) {
  x.fillStyle = base; x.fillRect(0, 0, l, a);
  for (let i = 0; i < qtd; i++) {
    x.fillStyle = cores[Math.floor(r() * cores.length)];
    const t = tam * (0.4 + r());
    x.fillRect(r() * l, r() * a, t, t);
  }
}
function reboco(x, l, a, r) {
  granulado(x, l, a, r, '#f1eee6', ['#0000000a', '#ffffff30', '#00000006'], 2500, 2.5);
  for (let i = 0; i < 14; i++) manchar(x, r() * l, r() * a, 20 + r() * 50, r() < 0.6 ? '#6b5f4a' : '#ffffff', 0.05);
}
function manchar(x, X, Y, R, hex, forca) {
  const g = x.createRadialGradient(X, Y, 0, X, Y, R), f = v => hex + Math.round(v * 255).toString(16).padStart(2, '0');
  g.addColorStop(0, f(forca)); g.addColorStop(1, f(0));
  x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2);
}
// Risco torto que se abre em galhos, para rachadura
function rachar(x, X, Y, rumo, passos, r, grosso) {
  for (let k = 0; k < passos; k++) {
    x.lineWidth = grosso * (1 - k / passos * 0.7) * (0.6 + r() * 0.8);
    x.beginPath(); x.moveTo(X, Y);
    rumo += (r() - 0.5) * 0.9; X += Math.cos(rumo) * 13; Y += Math.sin(rumo) * 9;
    x.lineTo(X, Y); x.stroke();
    if (passos > 6 && r() < 0.14) rachar(x, X, Y, rumo + (r() < 0.5 ? 1 : -1), 5, r, grosso * 0.6);
  }
}
function janela(x, X, Y, L, A, grade) {
  x.fillStyle = '#00000038'; x.fillRect(X - 5, Y - 2, L + 14, A + 12);
  x.fillStyle = '#fbfaf5'; x.fillRect(X - 7, Y - 7, L + 14, A + 14);
  const g = x.createLinearGradient(X, Y, X + L, Y + A);
  g.addColorStop(0, '#8fb3c4'); g.addColorStop(0.45, '#3d5b6c'); g.addColorStop(1, '#22333f');
  x.fillStyle = g; x.fillRect(X, Y, L, A);
  x.fillStyle = '#fbfaf5'; x.fillRect(X + L / 2 - 2, Y, 4, A);
  if (grade) { x.fillStyle = '#e9e6dc'; for (let i = 1; i < 8; i++) x.fillRect(X + L * i / 8 - 1, Y, 2, A); x.fillRect(X, Y + A * 0.3, L, 3); x.fillRect(X, Y + A * 0.7, L, 3); }
  x.fillStyle = '#d8d3c6'; x.fillRect(X - 11, Y + A + 7, L + 22, 7);
}

export function criarTexturas() {
  return {
    asfalto: tela(1024, 1024, (x, l, a, r) => {
      granulado(x, l, a, r, '#55565a', ['#5e6064', '#4c4d51', '#66676b', '#45464a'], 60000, 2.2);
      for (let i = 0; i < 26; i++) { const X = r() * l, Y = r() * a, R = 60 + r() * 130, c = r() < 0.55 ? '#2e2f33' : '#85837d'; for (const dx of [-l, 0, l]) for (const dy of [-a, 0, a]) manchar(x, X + dx, Y + dy, R, c, 0.13); }
    }),
    pedra: tela(1024, 1024, (x, l, a, r) => { // paralelepípedo: fileiras desencontradas de granito, 32 por 4 m
      granulado(x, l, a, r, '#4d463d', ['#5a5247', '#423c34'], 6000, 3);
      for (let j = 0; j < 32; j++) for (let i = -1; i < 20; i++) {
        const X = (i + (j % 2) / 2) * l / 20, k = i < 0 ? 19 : i, L = 40 + ((k * 7 + j * 13) * 37 % 17), Y = j * 32; // a pedra cortada na borda continua igual do outro lado
        x.fillStyle = `hsl(${25 + L % 12} 6% ${L}%)`; x.beginPath(); x.roundRect(X + 3, Y + 3, l / 20 - 5, 27, 7); x.fill();
        x.fillStyle = '#ffffff26'; x.fillRect(X + 8, Y + 5, l / 20 - 16, 5); x.fillStyle = '#0000002e'; x.fillRect(X + 6, Y + 23, l / 20 - 12, 5);
      }
      for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? '#00000018' : '#ffffff18'; x.fillRect(r() * l, r() * a, 2, 2); }
    }),
    bloco: tela(512, 512, (x, l, a, r) => { // bloco de concreto em espinha de peixe: peças de 2 x 1 em grade 16 x 16
      const q = l / 16;
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
        const k = ((i - j) % 4 + 4) % 4; if (k === 1 || k === 2) continue; // só o começo de cada peça
        const L = 58 + r() * 9, deitada = k === 0;
        for (const dx of [0, -l]) for (const dy of [0, -a]) { x.fillStyle = '#6a645b'; x.fillRect(i * q + dx, j * q + dy, deitada ? q * 2 : q, deitada ? q : q * 2); x.fillStyle = `hsl(28 7% ${L}%)`; x.fillRect(i * q + dx + 1.5, j * q + dy + 1.5, (deitada ? q * 2 : q) - 3, (deitada ? q : q * 2) - 3); }
      }
      for (let i = 0; i < 5000; i++) { x.fillStyle = r() < 0.5 ? '#00000016' : '#ffffff16'; x.fillRect(r() * l, r() * a, 2, 2); }
    }),
    calcada: tela(1024, 1024, (x, l, a, r) => {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        x.fillStyle = `hsl(${32 + r() * 8} ${7 + r() * 6}% ${66 + r() * 9}%)`; x.fillRect(i * 128, j * 128, 128, 128);
        if (r() < 0.3) manchar(x, i * 128 + 64, j * 128 + 64, 62, '#4a4238', 0.16);
        x.strokeStyle = '#ffffff40'; x.lineWidth = 2; x.strokeRect(i * 128 + 4, j * 128 + 4, 121, 121);
        x.strokeStyle = '#5f594f'; x.lineWidth = 3; x.strokeRect(i * 128, j * 128, 128, 128);
      }
      for (let i = 0; i < 16000; i++) { x.fillStyle = r() < 0.5 ? '#00000014' : '#ffffff1c'; x.fillRect(r() * l, r() * a, 2, 2); }
      x.strokeStyle = '#4a443c90'; for (let i = 0; i < 4; i++) rachar(x, 100 + r() * 800, 100 + r() * 800, r() * 6, 9, r, 2);
    }),
    meioFio: tela(512, 64, (x, l, a, r) => { // em cima fica o lado da calçada
      granulado(x, l, a, r, '#bdb8ac', ['#aba698', '#cbc7bc', '#9d988b'], 2600, 3);
      x.fillStyle = '#ffffff45'; x.fillRect(0, 26, l, 6); x.fillStyle = '#00000038'; x.fillRect(0, 34, l, 22); x.fillStyle = '#00000070'; x.fillRect(0, 56, l, 8);
      for (const X of [0, 256]) { x.fillStyle = '#4d483fb0'; x.fillRect(X, 0, 4, a); }
    }),
    tatil: tela(128, 128, (x, l) => {
      x.fillStyle = '#c9a23c'; x.fillRect(0, 0, l, l); x.strokeStyle = '#86691f'; x.lineWidth = 3; x.strokeRect(0, 0, l, l);
      for (const Y of [20, 50, 80, 110]) { x.fillStyle = '#7d611c80'; x.fillRect(10, Y - 5, 108, 13); x.fillStyle = '#e3c05c'; x.fillRect(10, Y - 7, 108, 10); }
    }),
    grama: tela(1024, 1024, (x, l, a, r) => {
      x.fillStyle = '#6d8a45'; x.fillRect(0, 0, l, a);
      for (let i = 0; i < 24; i++) manchar(x, r() * l, r() * a, 50 + r() * 90, r() < 0.5 ? '#4d6a30' : '#a59a58', 0.25);
      for (let i = 0; i < 26000; i++) { x.fillStyle = `hsl(${72 + r() * 30} ${28 + r() * 20}% ${27 + r() * 24}%)`; x.fillRect(r() * l, r() * a, 1.6, 4 + r() * 7); }
    }),
    piso: tela(1024, 1024, (x, l, a, r) => { granulado(x, l, a, r, '#a89a84', ['#a09279', '#b1a48f', '#988a72', '#b9ad98'], 26000, 3); for (let i = 0; i < 24; i++) manchar(x, r() * l, r() * a, 40 + r() * 90, r() < 0.5 ? '#6f7d45' : '#7a6750', 0.22); }),
    telha: tela(512, 512, (x, l, a, r) => {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) {
        const w = l / 12, X = i * w, Y = j * 64, L = 40 + r() * 13, H = 12 + r() * 7, g = x.createLinearGradient(X, 0, X + w, 0);
        g.addColorStop(0, `hsl(${H} 38% ${L - 24}%)`); g.addColorStop(0.35, `hsl(${H + 3} 46% ${L + 8}%)`); g.addColorStop(0.7, `hsl(${H} 42% ${L - 2}%)`); g.addColorStop(1, `hsl(${H} 38% ${L - 26}%)`);
        x.fillStyle = g; x.fillRect(X, Y, w, 64);
        x.fillStyle = '#2a120a90'; x.beginPath(); x.ellipse(X + w / 2, Y + 64, w / 2, 9, 0, Math.PI, 0); x.fill();
      }
      for (let i = 0; i < 30; i++) manchar(x, r() * l, r() * a, 14 + r() * 40, '#2c2a22', 0.2);
    }),
    liso: tela(256, 256, reboco),
    casaAndar: tela(256, 256, (x, l, a, r) => { reboco(x, l, a, r); janela(x, 72, 74, 112, 96, false); x.fillStyle = '#00000012'; x.fillRect(0, 0, l, 8); }),
    apto: tela(256, 256, (x, l, a, r) => {
      reboco(x, l, a, r);
      x.fillStyle = '#2e4453'; x.fillRect(34, 34, 188, 176);
      const g = x.createLinearGradient(34, 34, 222, 210);
      g.addColorStop(0, '#9dbccb'); g.addColorStop(0.5, '#48687a'); g.addColorStop(1, '#2b414e');
      x.fillStyle = g; x.fillRect(40, 40, 84, 170); x.fillRect(130, 40, 86, 170);
      x.fillStyle = '#00000050'; x.fillRect(34, 34, 188, 20);
      x.fillStyle = '#ffffff'; x.fillRect(22, 158, 212, 60); x.fillStyle = '#00000022'; x.fillRect(22, 206, 212, 12);
      x.fillStyle = '#00000018'; x.fillRect(0, 0, l, 7);
    }),
  };
}

// Portas, janelas, portões e vitrines: quatro modelos de cada, em grade 4 x 4.
export const texturaAberturas = () => tela(1024, 1024, (x, _l, _a, r) => {
  const celula = (i, j, f) => { x.save(); x.beginPath(); x.rect(i * 256, j * 256, 256, 256); x.clip(); x.translate(i * 256, j * 256); f(); // o vão fica fundo: sombra em cima e à esquerda
    const s = x.createLinearGradient(0, 0, 0, 42); s.addColorStop(0, '#000000a0'); s.addColorStop(1, '#00000000'); x.fillStyle = s; x.fillRect(0, 0, 256, 42); x.fillStyle = '#00000050'; x.fillRect(0, 0, 9, 256); x.restore(); };
  const cheio = (c, X = 0, Y = 0, L = 256, A = 256) => { x.fillStyle = c; x.fillRect(X, Y, L, A); };
  const vidro = (X, Y, L, A) => {
    const g = x.createLinearGradient(X, Y, X + L * 0.6, Y + A); g.addColorStop(0, '#a5c0cc'); g.addColorStop(0.42, '#4d6876'); g.addColorStop(0.55, '#344a56'); g.addColorStop(1, '#1f2e37');
    cheio(g, X, Y, L, A); x.fillStyle = '#ffffff24'; x.beginPath(); x.moveTo(X + L * 0.55, Y); x.lineTo(X + L * 0.8, Y); x.lineTo(X + L * 0.35, Y + A); x.lineTo(X + L * 0.1, Y + A); x.fill();
  };
  const relevo = (c, X, Y, L, A) => { cheio('#00000070', X - 4, Y - 4, L + 8, A + 8); cheio(c, X, Y, L, A); cheio('#ffffff30', X, Y, L, 4); cheio('#00000030', X, Y + A - 4, L, 4); };
  const ripas = (c, X, Y, L, A, passo) => { cheio(c, X, Y, L, A); for (let y = Y; y < Y + A; y += passo) { cheio('#00000058', X, y, L, passo * 0.3); cheio('#ffffff30', X, y + passo * 0.4, L, 2); } };
  // portas
  celula(0, 0, () => { cheio('#6b4327'); for (const X of [28, 140]) for (const [Y, A] of [[24, 92], [130, 104]]) relevo('#7f5130', X, Y, 88, A); cheio('#d9b650', 226, 128, 14, 26); });
  celula(1, 0, () => { cheio('#33586e'); for (const X of [16, 134]) ripas('#3f6b85', X, 14, 106, 226, 13); cheio('#d5d5cc', 124, 122, 8, 28); });
  celula(2, 0, () => { cheio('#e8e6df'); vidro(22, 16, 212, 224); for (let X = 22; X < 236; X += 30) cheio('#e8e6df', X, 16, 7, 224); for (const Y of [84, 160]) cheio('#e8e6df', 16, Y, 224, 9); });
  celula(3, 0, () => { cheio('#5b6b4e'); for (let X = 10; X < 250; X += 34) { cheio('#6c7d5d', X, 8, 28, 240); cheio('#00000050', X + 28, 8, 5, 240); } vidro(76, 34, 104, 62); });
  // janelas
  celula(0, 1, () => { cheio('#ecebe6'); vidro(14, 14, 108, 226); vidro(134, 14, 108, 226); });
  celula(1, 1, () => { cheio('#6b4327'); vidro(76, 14, 104, 228); ripas('#84532f', 8, 10, 64, 236, 15); ripas('#84532f', 184, 10, 64, 236, 15); cheio('#84532f', 124, 14, 8, 228); });
  celula(2, 1, () => { cheio('#ecebe6'); vidro(12, 12, 232, 232); cheio('#ecebe6', 124, 12, 8, 232); for (let X = 20; X < 250; X += 27) cheio('#f7f5ee', X, 0, 6, 256); for (const Y of [60, 186]) cheio('#f7f5ee', 0, Y, 256, 7); });
  celula(3, 1, () => { cheio('#3d6d7c'); for (const X of [16, 134]) for (const Y of [14, 132]) vidro(X, Y, 106, 108); });
  // portões
  celula(0, 2, () => { cheio('#77808a'); for (let X = 0; X < 256; X += 18) { cheio('#8d969f', X, 0, 9, 256); cheio('#00000040', X + 14, 0, 4, 256); } cheio('#5c646c', 124, 0, 8, 256); cheio('#5c646c', 0, 120, 256, 8); });
  celula(1, 2, () => { cheio('#2a2d2c'); cheio('#4d4a42', 0, 170, 256, 86); for (let X = 6; X < 256; X += 21) { cheio('#f0eee6', X, 0, 8, 256); } for (const Y of [24, 128, 232]) cheio('#f0eee6', 0, Y, 256, 10); });
  celula(2, 2, () => { cheio('#8a5a36'); ripas('#8a5a36', 6, 0, 244, 256, 21); cheio('#5a3920', 124, 0, 7, 256); });
  celula(3, 2, () => { cheio('#4a6b60'); for (const X of [10, 134]) { relevo('#587c70', X, 12, 112, 120); relevo('#587c70', X, 144, 112, 100); } });
  // vitrines e porta de enrolar
  for (const i of [0, 1, 2]) celula(i, 3, () => {
    cheio(['#f1eee6', '#3b4146', '#7a4b2c'][i]); vidro(12, 12, 232, 200); cheio('#00000040', 12, 146, 232, 66);
    for (let k = 0; k < 7; k++) { const A = 24 + r() * 46; cheio(`hsl(${r() * 360} 38% ${46 + r() * 20}%)`, 20 + k * 32, 210 - A, 25, A); cheio('#ffffff28', 20 + k * 32, 210 - A, 6, A); }
    cheio('#c9b48c', 12, 92, 232, 5); for (let k = 0; k < 9; k++) cheio(`hsl(${r() * 360} 35% 58%)`, 20 + k * 25, 92 - 18 - r() * 14, 17, 20);
    cheio(['#f1eee6', '#3b4146', '#7a4b2c'][i], 125, 0, 6, 256);
  });
  celula(3, 3, () => ripas('#a9adaf', 0, 0, 256, 256, 15));
});

// Marcas do chão com fundo transparente, em grade 4 x 2: rachaduras (2 casas cada), remendo, mancha, bueiro e grelha.
export const texturaMarcas = () => tela(1024, 512, (x, _l, _a, r) => {
  x.strokeStyle = '#1d1d20c0'; x.lineCap = 'round';
  for (const X of [30, 542]) rachar(x, X, 128, 0, 32, r, 4);
  x.save(); x.translate(0, 256);
  x.fillStyle = '#3a3b3ecc'; x.beginPath(); x.moveTo(14, 20); x.lineTo(236, 10); x.lineTo(246, 230); x.lineTo(24, 244); x.fill(); x.strokeStyle = '#1f1f21c0'; x.lineWidth = 5; x.stroke();
  manchar(x, 384, 128, 110, '#1a1a1c', 0.5); manchar(x, 414, 100, 60, '#1a1a1c', 0.4);
  x.fillStyle = '#2b2c2e'; x.beginPath(); x.arc(640, 128, 118, 0, 7); x.fill(); x.fillStyle = '#5b5d5f'; x.beginPath(); x.arc(640, 128, 106, 0, 7); x.fill();
  x.fillStyle = '#3a3c3e'; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i * i + j * j < 18) x.fillRect(640 + i * 20 - 7, 128 + j * 20 - 7, 14, 14);
  x.fillStyle = '#6d6f70'; x.fillRect(780, 40, 232, 176); x.fillStyle = '#121314'; for (let i = 0; i < 9; i++) x.fillRect(794 + i * 24, 54, 13, 148);
  x.restore();
});

// Folhas em tons de cinza, que cada árvore colore: ramo, folha de palmeira, folhagem fechada e casca.
export const texturaPlantas = () => {
  const t = tela(1024, 512, (x, _l, _a, r) => {
    x.fillStyle = '#9a9a9a0c'; x.fillRect(0, 0, 1024, 512); // sem isto a borda das folhas escurece ao longe
    const folha = (X, Y, a, c) => { const L = 60 + r() * 30; x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = `hsl(0 0% ${L}%)`; x.beginPath(); x.ellipse(c / 2, 0, c / 2, c * 0.21, 0, 0, 7); x.fill(); x.fillStyle = '#00000030'; x.fillRect(0, 0, c, 1.5); x.restore(); };
    for (let i = 0; i < 520; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * (170 + 45 * Math.sin(a * 5 + 1)); folha(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, a + (r() - 0.5) * 2, 24 + r() * 18); }
    x.fillStyle = '#8a8a8a'; x.fillRect(516, 124, 500, 7);
    for (let X = 520; X < 1010; X += 7) for (const s of [-1, 1]) { const c = 112 * Math.sin(Math.min(1, (X - 505) / 160) * 1.57) * (1 - ((X - 512) / 520) ** 3); x.strokeStyle = `hsl(0 0% ${58 + r() * 32}%)`; x.lineWidth = 5; x.beginPath(); x.moveTo(X, 128); x.lineTo(Math.min(1020, X + c * 0.45), 128 + s * c); x.stroke(); }
    x.save(); x.beginPath(); x.rect(512, 256, 256, 256); x.clip(); x.fillStyle = '#555'; x.fillRect(512, 256, 256, 256); for (let i = 0; i < 500; i++) folha(512 + r() * 256, 256 + r() * 256, r() * 6.3, 24 + r() * 14); x.restore();
    x.fillStyle = '#b5b5b5'; x.fillRect(768, 256, 256, 256); for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.6 ? '#00000030' : '#ffffff30'; x.fillRect(768 + r() * 256, 256 + r() * 256, 3 + r() * 5, 20 + r() * 50); }
  });
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  return t;
};

export function texturaPlacas(nomes) {
  const t = tela(1024, 1024, x => {
    const cores = [['#c8402f', '#fff6df'], ['#1f6f78', '#fff6df'], ['#f2b632', '#4a2a12'], ['#2f5aa0', '#ffffff'], ['#3f7d3c', '#fffbe8'], ['#7a3b7f', '#ffeec7'], ['#f4efe2', '#b1361f'], ['#e0702a', '#fffaf0']];
    for (let i = 0; i < 16; i++) {
      const X = (i % 2) * 512, Y = Math.floor(i / 2) * 128, [f, c] = cores[(i * 3) % 8];
      x.fillStyle = f; x.fillRect(X, Y, 512, 128);
      x.strokeStyle = c; x.lineWidth = 6; x.strokeRect(X + 12, Y + 12, 488, 104);
      x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 50px "Trebuchet MS", sans-serif';
      x.fillText(nomes[i % nomes.length], X + 256, Y + 68, 450);
    }
  });
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  return t;
}

export function texturaTexto(texto, l, a, cor, fundo) {
  return tela(l, a, x => {
    if (fundo) { x.fillStyle = fundo; x.fillRect(0, 0, l, a); }
    x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${a * 0.72}px "Trebuchet MS", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    x.fillText(texto, l / 2, a * 0.54, l * 0.94);
  });
}
