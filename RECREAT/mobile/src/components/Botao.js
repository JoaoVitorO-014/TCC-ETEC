import React from 'react';
import { Text, Pressable, ActivityIndicator, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores, raio, espaco } from '../theme';

/**
 * Botao principal do app.
 * variante: 'principal' | 'contorno' | 'suave' | 'perigo' | 'plano'
 */
export default function Botao({
  titulo,
  onPress,
  variante = 'principal',
  icone,
  carregando = false,
  desabilitado = false,
  pequeno = false,
  estilo,
}) {
  const inativo = desabilitado || carregando;
  const v = estilos[variante] || estilos.principal;
  const corTexto =
    variante === 'principal' || variante === 'perigo'
      ? '#FFFFFF'
      : variante === 'contorno' || variante === 'plano'
      ? cores.marcaEscura
      : cores.tinta;

  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      style={({ pressed }) => [
        estilos.base,
        v,
        pequeno && estilos.pequeno,
        pressed && !inativo && estilos.pressionado,
        inativo && estilos.inativo,
        estilo,
      ]}
      accessibilityRole="button"
      accessibilityLabel={titulo}
    >
      {carregando ? (
        <ActivityIndicator color={corTexto} size="small" />
      ) : (
        <View style={estilos.conteudo}>
          {icone ? <Ionicons name={icone} size={pequeno ? 15 : 18} color={corTexto} /> : null}
          <Text style={[estilos.texto, pequeno && estilos.textoPequeno, { color: corTexto }]}>{titulo}</Text>
        </View>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: raio.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espaco.lg,
  },
  pequeno: { minHeight: 38, paddingHorizontal: espaco.md, borderRadius: raio.sm },
  conteudo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  texto: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  textoPequeno: { fontSize: 13.5 },
  pressionado: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  inativo: { opacity: 0.5 },

  principal: { backgroundColor: cores.marca },
  contorno: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: cores.marca },
  suave: { backgroundColor: cores.marcaFraca },
  perigo: { backgroundColor: cores.erro },
  plano: { backgroundColor: 'transparent', minHeight: 40 },
});
