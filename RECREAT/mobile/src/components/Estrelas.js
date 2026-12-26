import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme';

/** Mostra (ou permite escolher) uma nota de 1 a 5. */
export default function Estrelas({ nota = 0, tamanho = 15, editavel = false, onChange, mostrarNumero = false, total }) {
  const cheias = Math.round(Number(nota) || 0);

  return (
    <View style={estilos.linha}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icone = n <= cheias ? 'star' : 'star-outline';
        const estrela = (
          <Ionicons
            key={n}
            name={icone}
            size={tamanho}
            color={n <= cheias ? '#E8A317' : cores.contornoForte}
            style={{ marginRight: editavel ? 6 : 1.5 }}
          />
        );
        if (!editavel) return estrela;
        return (
          <Pressable key={n} onPress={() => onChange && onChange(n)} hitSlop={6} accessibilityLabel={`Nota ${n}`}>
            {estrela}
          </Pressable>
        );
      })}

      {mostrarNumero ? (
        <Text style={[estilos.numero, { fontSize: tamanho - 1 }]}>
          {Number(nota || 0).toFixed(1).replace('.', ',')}
          {total !== undefined ? ` (${total})` : ''}
        </Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center' },
  numero: { marginLeft: 5, color: cores.tintaMedia, fontWeight: '700' },
});
