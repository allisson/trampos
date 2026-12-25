// Cobertura do solo da ESA WorldCover 2021 (CC BY 4.0), vista por satélite em quadrados de 10 m.
// Só o gerador usa isto. O jogo lê o resultado pronto em mapa.json.
import { inflateSync } from 'node:zlib';

// Classe do satélite → chão do jogo. O que não está aqui (construído, água) fica '0', o quintal comum.
const CHAO = { 10: '2', 20: '1', 30: '1', 40: '1', 90: '1', 60: '4' };
const TAMANHO = { 1: 1, 3: 2, 4: 4, 12: 8 };

// Linhas de norte a sul, com um algarismo por quadrado de `lado` metros. `coordenada(x, z)` dá [lat, lon].
export async function cobertura(raio, lado, coordenada) {
  const [lat0, lon0] = coordenada(0, 0), S = Math.floor(lat0 / 3) * 3, O = Math.floor(lon0 / 3) * 3, nome = (v, n, p, m) => (v < 0 ? m : p) + String(Math.abs(v)).padStart(n, '0');
  const url = `https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${nome(S, 2, 'N', 'S')}${nome(O, 3, 'E', 'W')}_Map.tif`;
  const ler = async (de, n) => { const r = await fetch(url, { headers: { Range: `bytes=${de}-${de + n - 1}` } }); if (r.status !== 206) throw new Error(`cobertura do solo: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
  const topo = await ler(0, 65536), ifd = topo.readUInt32LE(4), campos = new Map();
  for (let i = 0; i < topo.readUInt16LE(ifd); i++) { const e = ifd + 2 + i * 12; campos.set(topo.readUInt16LE(e), e); }
  const campo = async t => {
    const e = campos.get(t), tipo = topo.readUInt16LE(e + 2), n = topo.readUInt32LE(e + 4), T = TAMANHO[tipo], de = n * T > 4 ? topo.readUInt32LE(e + 8) : e + 8, b = de + n * T <= topo.length ? topo.subarray(de, de + n * T) : await ler(de, n * T);
    return Array.from({ length: n }, (_, i) => tipo === 3 ? b.readUInt16LE(i * 2) : tipo === 4 ? b.readUInt32LE(i * 4) : tipo === 12 ? b.readDoubleLE(i * 8) : b[i]);
  };
  const [[largura], [compressao], [bloco], de, tam, [grau]] = await Promise.all([256, 259, 322, 324, 325, 33550].map(campo));
  if (compressao !== 8) throw new Error('cobertura do solo: compressão desconhecida');
  const n = Math.round(raio * 2 / lado), blocos = new Map(), linhas = [];
  for (let j = 0; j < n; j++) {
    let linha = '';
    for (let i = 0; i < n; i++) {
      const [lat, lon] = coordenada((i + 0.5) * lado - raio, (j + 0.5) * lado - raio), c = Math.floor((lon - O) / grau), l = Math.floor((S + 3 - lat) / grau);
      // shortcut: um arquivo só, de 3 graus; juntar o vizinho quando uma cidade ficar na divisa
      if (c < 0 || l < 0 || c >= largura || l >= largura) throw new Error('cobertura do solo: a cidade passa da borda do arquivo');
      const k = Math.floor(l / bloco) * Math.ceil(largura / bloco) + Math.floor(c / bloco);
      if (!blocos.has(k)) blocos.set(k, inflateSync(await ler(de[k], tam[k])));
      linha += CHAO[blocos.get(k)[l % bloco * bloco + c % bloco]] ?? '0';
    }
    linhas.push(linha);
  }
  return linhas;
}
