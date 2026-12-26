import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores, raio, espaco, tipo } from '../theme';

export default function CampoTexto({
  rotulo,
  erro,
  icone,
  senha = false,
  ajuda,
  estilo,
  ...resto
}) {
  const [visivel, setVisivel] = useState(!senha);
  const [focado, setFocado] = useState(false);

  return (
    <View style={[{ marginBottom: espaco.lg }, estilo]}>
      {rotulo ? <Text style={estilos.rotulo}>{rotulo}</Text> : null}

      <View
        style={[
          estilos.caixa,
          focado && estilos.caixaFocada,
          !!erro && estilos.caixaErro,
        ]}
      >
        {icone ? (
          <Ionicons name={icone} size={18} color={focado ? cores.marca : cores.tintaFraca} style={{ marginRight: 8 }} />
        ) : null}

        <TextInput
          style={estilos.entrada}
          placeholderTextColor={cores.tintaFraca}
          secureTextEntry={senha && !visivel}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          {...resto}
        />

        {senha ? (
          <Pressable onPress={() => setVisivel((v) => !v)} hitSlop={10}>
            <Ionicons name={visivel ? 'eye-off-outline' : 'eye-outline'} size={19} color={cores.tintaFraca} />
          </Pressable>
        ) : null}
      </View>

      {erro ? (
        <Text style={estilos.erro}>{erro}</Text>
      ) : ajuda ? (
        <Text style={estilos.ajuda}>{ajuda}</Text>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  rotulo: { ...tipo.etiqueta, marginBottom: 6 },
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.superficie,
    borderWidth: 1.5,
    borderColor: cores.contorno,
    borderRadius: raio.md,
    paddingHorizontal: espaco.md,
    minHeight: 52,
  },
  caixaFocada: { borderColor: cores.marca, backgroundColor: '#FFFDFA' },
  caixaErro: { borderColor: cores.erro, backgroundColor: cores.erroFraco },
  entrada: { flex: 1, fontSize: 15.5, color: cores.tinta, paddingVertical: 12 },
  erro: { color: cores.erro, fontSize: 12.5, marginTop: 5, fontWeight: '600' },
  ajuda: { ...tipo.pequeno, marginTop: 5 },
});
