import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Botao from './Botao';
import { cores, espaco, tipo, raio } from '../theme';

/** Tela vazia: sempre diz o que fazer em seguida. */
export default function EstadoVazio({ icone = 'fast-food-outline', titulo, descricao, acao, onAcao }) {
  return (
    <View style={estilos.caixa}>
      <View style={estilos.circulo}>
        <Ionicons name={icone} size={30} color={cores.marca} />
      </View>
      <Text style={estilos.titulo}>{titulo}</Text>
      {descricao ? <Text style={estilos.descricao}>{descricao}</Text> : null}
      {acao && onAcao ? <Botao titulo={acao} onPress={onAcao} variante="contorno" estilo={{ marginTop: espaco.lg }} /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: { alignItems: 'center', justifyContent: 'center', padding: espaco.xl, paddingVertical: 48 },
  circulo: {
    width: 66, height: 66, borderRadius: raio.redondo,
    backgroundColor: cores.marcaFraca, alignItems: 'center', justifyContent: 'center',
    marginBottom: espaco.lg,
  },
  titulo: { ...tipo.subtitulo, textAlign: 'center' },
  descricao: { ...tipo.corpo, textAlign: 'center', marginTop: 6, maxWidth: 300 },
});
