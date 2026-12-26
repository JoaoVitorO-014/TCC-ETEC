import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores, raio } from '../theme';

/**
 * Etiqueta colorida do pagamento. As cores sao as combinadas com o vendedor:
 *   azul    = o cliente vai pagar na hora da retirada
 *   amarelo = escolheu Pix e ainda nao foi confirmado
 *   verde   = pagamento ja confirmado
 */
export const CORES_PAGAMENTO = {
  azul:    { fundo: '#E3EEFB', texto: '#1B5FA8', ponto: '#2D7DD2', icone: 'cash-outline' },
  amarelo: { fundo: '#FDF0D2', texto: '#8A6100', ponto: '#E9A400', icone: 'time-outline' },
  verde:   { fundo: '#DDF3E7', texto: '#186E47', ponto: '#1E8E5A', icone: 'checkmark-circle-outline' },
};

export default function EtiquetaPagamento({ cor = 'azul', rotulo, compacta = false, estilo }) {
  const c = CORES_PAGAMENTO[cor] || CORES_PAGAMENTO.azul;

  if (compacta) {
    return <View style={[estilos.ponto, { backgroundColor: c.ponto }, estilo]} />;
  }

  return (
    <View style={[estilos.caixa, { backgroundColor: c.fundo }, estilo]}>
      <Ionicons name={c.icone} size={13} color={c.texto} />
      <Text style={[estilos.texto, { color: c.texto }]} numberOfLines={1}>{rotulo}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 9, paddingVertical: 5,
    borderRadius: raio.redondo, alignSelf: 'flex-start',
  },
  texto: { fontSize: 11.5, fontWeight: '800' },
  ponto: { width: 9, height: 9, borderRadius: 5 },
});
