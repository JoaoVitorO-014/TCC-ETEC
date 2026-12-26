/**
 * Identidade visual do RECREAT.
 * Paleta inspirada em salgado frito: massa dourada, papel de cantina,
 * tinta escura de cardapio escrito a mao.
 */

export const cores = {
  fundo: '#FDF7F0',
  fundoAlt: '#F7ECE0',
  superficie: '#FFFFFF',

  tinta: '#20160E',
  tintaMedia: '#5C4B3D',
  tintaFraca: '#8B7967',

  marca: '#F2701E',
  marcaEscura: '#C8560F',
  marcaFraca: '#FFE7D5',

  contorno: '#EDDFD0',
  contornoForte: '#DCC7B0',

  ok: '#1E8E5A',
  okFraco: '#DEF2E8',
  aviso: '#A9741A',
  avisoFraco: '#FBEFD6',
  erro: '#C0392B',
  erroFraco: '#FAE3E0',
  info: '#2C6E9B',
  infoFraco: '#DFEDF7',
};

export const espaco = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const raio = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  redondo: 999,
};

export const tipo = {
  titulo: { fontSize: 26, fontWeight: '800', color: cores.tinta, letterSpacing: -0.6 },
  subtitulo: { fontSize: 18, fontWeight: '700', color: cores.tinta, letterSpacing: -0.3 },
  corpo: { fontSize: 15, color: cores.tintaMedia, lineHeight: 21 },
  pequeno: { fontSize: 13, color: cores.tintaFraca },
  etiqueta: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: cores.tintaFraca,
  },
  preco: { fontSize: 17, fontWeight: '800', color: cores.marcaEscura, letterSpacing: -0.4 },
};

export const sombra = {
  shadowColor: '#3A2415',
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 8,
  elevation: 2,
};

/** Cores de cada status de pedido. */
export const corDoStatus = (status) => {
  switch (status) {
    case 'pendente':   return { fundo: cores.avisoFraco, texto: cores.aviso };
    case 'aceito':     return { fundo: cores.infoFraco,  texto: cores.info };
    case 'em_preparo': return { fundo: cores.marcaFraca, texto: cores.marcaEscura };
    case 'pronto':     return { fundo: cores.okFraco,    texto: cores.ok };
    case 'retirado':   return { fundo: '#E8E2DA',        texto: cores.tintaMedia };
    case 'cancelado':
    case 'recusado':   return { fundo: cores.erroFraco,  texto: cores.erro };
    default:           return { fundo: cores.fundoAlt,   texto: cores.tintaMedia };
  }
};

export default { cores, espaco, raio, tipo, sombra, corDoStatus };
