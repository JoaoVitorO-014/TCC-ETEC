import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { cores, raio, espaco, sombra } from '../theme';

export default function Cartao({ children, onPress, estilo, semPadding = false }) {
  const conteudo = (
    <View style={[estilos.cartao, semPadding && { padding: 0, overflow: 'hidden' }, estilo]}>{children}</View>
  );

  if (!onPress) return conteudo;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.85, transform: [{ scale: 0.995 }] }}>
      {conteudo}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    borderWidth: 1,
    borderColor: cores.contorno,
    padding: espaco.lg,
    ...sombra,
  },
});
