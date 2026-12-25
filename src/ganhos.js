import { TRABALHOS } from './ofertas.js';
import { VEICULOS } from './veiculos.js';

// O Dinheiro e o progresso salvo. Sem tela. Valores sempre em reais inteiros.
export const pagamento = (app, metros) => TRABALHOS[app].fixo + Math.floor(metros / 100) * TRABALHOS[app].por100m;
export const gorjeta = estrelas => estrelas; // R$ 1 por Estrela

export const progressoInicial = () => ({
  versao: 1, dinheiro: 0, trabalhos: 0, estrelas: 0, camera: 1,
  veiculos: Object.fromEntries(Object.keys(VEICULOS).map(v => [v, { velocidade: false, espaco: false, cor: '#d8322a' }])),
});

const conta = n => Number.isSafeInteger(n) && n >= 0;
const camera = n => [0, 1, 2].includes(n);
const veiculo = v => typeof v?.velocidade === 'boolean' && typeof v.espaco === 'boolean' && /^#[0-9a-f]{6}$/i.test(v.cor);
const valido = p => p?.versao === 1 && [p.dinheiro, p.trabalhos, p.estrelas].every(conta) && camera(p.camera)
  && Object.keys(p.veiculos ?? {}).sort().join() === Object.keys(VEICULOS).sort().join() && Object.values(p.veiculos).every(veiculo);

// Recebe o texto guardado no aparelho. Qualquer dado inválido volta tudo ao início.
export function lerProgresso(texto) {
  let p = null;
  try { p = JSON.parse(texto); } catch { /* corrompido */ }
  if (valido(p)) return p;
  // Antes do Dinheiro, o formato não tinha versão: dele só fica a câmera
  return { ...progressoInicial(), ...(p && p.versao === undefined && camera(p.camera) && { camera: p.camera }) };
}
