import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { cores, espaco, tipo } from '../theme';

export default function Carregando({ texto = 'Carregando...', estilo }) {
  return (
    <View style={[estilos.caixa, estilo]}>
      <ActivityIndicator size="large" color={cores.marca} />
      <Text style={estilos.texto}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espaco.xl, gap: espaco.md },
  texto: { ...tipo.pequeno },
});
