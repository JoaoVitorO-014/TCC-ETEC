import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { cores, raio } from '../theme';
import { iniciais } from '../utils/formato';

export default function Avatar({ nome, uri, tamanho = 48, estilo }) {
  const estiloBase = {
    width: tamanho,
    height: tamanho,
    borderRadius: raio.redondo,
  };

  if (uri) {
    return <Image source={{ uri }} style={[estiloBase, estilos.imagem, estilo]} />;
  }

  return (
    <View style={[estiloBase, estilos.letra, estilo]}>
      <Text style={{ color: cores.marcaEscura, fontWeight: '800', fontSize: tamanho * 0.36 }}>
        {iniciais(nome)}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  imagem: { borderWidth: 1, borderColor: cores.contorno, backgroundColor: cores.fundoAlt },
  letra: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: cores.marcaFraca, borderWidth: 1, borderColor: cores.contorno,
  },
});
