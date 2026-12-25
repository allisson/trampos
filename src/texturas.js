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
function reboco(x, l, a, r) { granulado(x, l, a, r, '#f4f1ea', ['#0000000a', '#ffffff30', '#00000006'], 900, 5); }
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
    asfalto: tela(512, 512, (x, l, a, r) => {
      granulado(x, l, a, r, '#5c5e63', ['#6a6c71', '#505257', '#777a7e', '#484a4f'], 9000, 3);
      x.strokeStyle = '#46484c80'; x.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { x.beginPath(); let px = r() * l, py = r() * a; x.moveTo(px, py); for (let k = 0; k < 7; k++) x.lineTo(px += (r() - 0.5) * 70, py += r() * 45); x.stroke(); }
    }),
    calcada: tela(512, 512, (x, l, a, r) => {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        x.fillStyle = `hsl(${28 + r() * 10} ${12 + r() * 8}% ${72 + r() * 8}%)`; x.fillRect(i * 64, j * 64, 64, 64);
        x.strokeStyle = '#8c847a90'; x.lineWidth = 2; x.strokeRect(i * 64, j * 64, 64, 64);
      }
      for (let i = 0; i < 2500; i++) { x.fillStyle = r() < 0.5 ? '#00000012' : '#ffffff18'; x.fillRect(r() * l, r() * a, 3, 3); }
    }),
    grama: tela(512, 512, (x, l, a, r) => {
      granulado(x, l, a, r, '#75994a', ['#6a8f41', '#84a855', '#5f833a', '#93b160'], 7000, 5);
    }),
    piso: tela(512, 512, (x, l, a, r) => granulado(x, l, a, r, '#b9ac98', ['#b5a793', '#beb19e', '#b1a38e', '#bcae99'], 6000, 6)),
    telha: tela(256, 256, (x, l, a, r) => {
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
        const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0), L = 46 + r() * 9;
        g.addColorStop(0, `hsl(14 48% ${L - 20}%)`); g.addColorStop(0.5, `hsl(17 55% ${L + 6}%)`); g.addColorStop(1, `hsl(14 48% ${L - 20}%)`);
        x.fillStyle = g; x.fillRect(i * 32, j * 64, 32, 64);
        x.fillStyle = '#3a160c66'; x.fillRect(i * 32, j * 64 + 58, 32, 6);
      }
    }),
    liso: tela(256, 256, reboco),
    casaTerreo: tela(512, 256, (x, l, a, r) => {
      reboco(x, l, a, r);
      x.fillStyle = '#00000030'; x.fillRect(76, 54, 94, 202);
      x.fillStyle = '#6d4528'; x.fillRect(70, 58, 90, 198);
      x.fillStyle = '#85572f'; for (const Y of [72, 134, 196]) { x.fillRect(80, Y, 32, 48); x.fillRect(118, Y, 32, 48); }
      x.fillStyle = '#e6c052'; x.beginPath(); x.arc(150, 164, 5, 0, 7); x.fill();
      janela(x, 290, 82, 140, 88, true);
      x.fillStyle = '#0000001c'; x.fillRect(0, 226, 70, 30); x.fillRect(160, 226, 352, 30);
    }),
    casaAndar: tela(256, 256, (x, l, a, r) => { reboco(x, l, a, r); janela(x, 72, 74, 112, 96, false); x.fillStyle = '#00000012'; x.fillRect(0, 0, l, 8); }),
    lojaTerreo: tela(512, 256, (x, l, a, r) => {
      reboco(x, l, a, r);
      const g = x.createLinearGradient(0, 80, 300, 256);
      g.addColorStop(0, '#a9c8d2'); g.addColorStop(0.5, '#4b6976'); g.addColorStop(1, '#2c4049');
      x.fillStyle = '#fbfaf5'; x.fillRect(26, 70, 318, 186); x.fillStyle = g; x.fillRect(36, 80, 298, 166);
      x.fillStyle = '#fbfaf5'; x.fillRect(182, 80, 6, 166);
      for (let i = 0; i < 9; i++) { x.fillStyle = `hsl(${r() * 360} 55% 60%)`; x.fillRect(48 + i * 31, 196 - r() * 30, 22, 50); }
      for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#b9bcbd' : '#d3d5d5'; x.fillRect(372, 74 + i * 14, 112, 14); }
      for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#f7f3ea' : '#d9543f'; x.fillRect(16 + i * 21, 44, 21, 40); }
      x.fillStyle = '#0000002e'; x.fillRect(16, 84, 336, 10);
    }),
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
