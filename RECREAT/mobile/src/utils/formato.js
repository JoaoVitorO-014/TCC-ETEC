/** Formatacoes usadas em varias telas. */

export const moeda = (valor) =>
  `R$ ${Number(valor || 0).toFixed(2).replace('.', ',')}`;

/** '2026-08-26' -> '26/08/2026' */
export const dataBr = (iso) => {
  if (!iso) return '';
  const [a, m, d] = String(iso).split('-');
  if (!d) return iso;
  return `${d}/${m}/${a}`;
};

/** '2026-08-26' -> 'quarta-feira, 26 de agosto' */
const DIAS = ['domingo', 'segunda-feira', 'terca-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sabado'];
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const dataExtenso = (iso) => {
  if (!iso) return '';
  const [a, m, d] = String(iso).split('-').map(Number);
  const data = new Date(a, m - 1, d);
  const texto = `${DIAS[data.getDay()]}, ${d} de ${MESES[m - 1]}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1); // so a 1a letra maiuscula: "Quarta-feira, 18 de novembro"
};

/** Rotulo curto: Hoje / Amanha / 28/08 */
export const dataCurta = (iso) => {
  const hoje = hojeISO();
  if (iso === hoje) return 'Hoje';
  if (iso === somarDiasISO(1)) return 'Amanha';
  const [, m, d] = String(iso).split('-');
  return `${d}/${m}`;
};

export const horaCurta = (hora) => String(hora || '').slice(0, 5);

export const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const somarDiasISO = (dias) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** '26/08/2026 14:30' a partir de um DATETIME do MySQL. */
export const dataHoraBr = (dt) => {
  if (!dt) return '';
  const [data, hora] = String(dt).split(' ');
  return `${dataBr(data)}${hora ? ' as ' + hora.slice(0, 5) : ''}`;
};

export const telefoneBr = (v) => {
  const n = String(v || '').replace(/\D/g, '').slice(0, 11);
  if (n.length <= 2) return n;
  if (n.length <= 6) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
  if (n.length <= 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
};

export const iniciais = (nome) =>
  String(nome || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
