import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { corDoStatus, raio } from '../theme';

/** Selo colorido do status do pedido. */
export default function Etiqueta({ status, rotulo, estilo }) {
  const c = corDoStatus(status);
  return (
    <View style={[estilos.caixa, { backgroundColor: c.fundo }, estilo]}>
      <View style={[estilos.ponto, { backgroundColor: c.texto }]} />
      <Text style={[estilos.texto, { color: c.texto }]} numberOfLines={1}>
        {rotulo || status}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: raio.redondo,
    gap: 5,
  },
  ponto: { width: 6, height: 6, borderRadius: 3 },
  texto: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.2 },
});
