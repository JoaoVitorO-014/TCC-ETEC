import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores, raio } from '../theme';

export default function ContadorQuantidade({ valor, onMenos, onMais, compacto = false }) {
  const t = compacto ? 28 : 34;
  return (
    <View style={[estilos.caixa, { height: t + 4 }]}>
      <Pressable onPress={onMenos} style={[estilos.botao, { width: t, height: t }]} hitSlop={4}>
        <Ionicons name={valor <= 1 ? 'trash-outline' : 'remove'} size={compacto ? 14 : 17} color={cores.marcaEscura} />
      </Pressable>
      <Text style={[estilos.valor, compacto && { fontSize: 14, minWidth: 20 }]}>{valor}</Text>
      <Pressable onPress={onMais} style={[estilos.botao, { width: t, height: t }]} hitSlop={4}>
        <Ionicons name="add" size={compacto ? 14 : 17} color={cores.marcaEscura} />
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: cores.marcaFraca, borderRadius: raio.redondo, padding: 2,
  },
  botao: { alignItems: 'center', justifyContent: 'center', borderRadius: raio.redondo, backgroundColor: cores.superficie },
  valor: { minWidth: 26, textAlign: 'center', fontWeight: '800', color: cores.tinta, fontSize: 15 },
});
