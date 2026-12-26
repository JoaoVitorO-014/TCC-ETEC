import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Botao, CampoTexto, Estrelas } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';

const TEXTOS = {
  1: 'Muito ruim',
  2: 'Ruim',
  3: 'Razoavel',
  4: 'Bom',
  5: 'Excelente',
};

export default function AvaliacaoScreen({ route, navigation }) {
  const { pedidoId, nomePonto } = route.params;
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    if (nota < 1) {
      Alert.alert('Escolha uma nota', 'Toque nas estrelas para dar a sua nota.');
      return;
    }
    setEnviando(true);
    try {
      await api.post('avaliacoes', { pedido_id: pedidoId, nota, comentario: comentario.trim() });
      Alert.alert('Avaliacao enviada', 'Obrigado por ajudar outros alunos a escolherem.', [
        { text: 'Fechar', onPress: () => navigation.goBack() },
      ]);
    } catch (erro) {
      Alert.alert('Nao deu para enviar', erro.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ScrollView style={estilos.tela} contentContainerStyle={estilos.rolagem} keyboardShouldPersistTaps="handled">
      <View style={estilos.topo}>
        <View style={estilos.circulo}>
          <Ionicons name="star" size={26} color={cores.marca} />
        </View>
        <Text style={estilos.titulo}>Como foi o seu pedido?</Text>
        <Text style={estilos.subtitulo}>{nomePonto}</Text>
      </View>

      <View style={estilos.caixaEstrelas}>
        <Estrelas nota={nota} tamanho={38} editavel onChange={setNota} />
        <Text style={estilos.notaTexto}>{nota > 0 ? TEXTOS[nota] : 'Toque para dar a nota'}</Text>
      </View>

      <CampoTexto
        rotulo="Comentario (opcional)"
        placeholder="Conte como foi o atendimento, o sabor, o horario..."
        value={comentario}
        onChangeText={setComentario}
        multiline
        numberOfLines={4}
        maxLength={400}
        ajuda={`${comentario.length}/400`}
      />

      <Botao titulo="Enviar avaliacao" onPress={enviar} carregando={enviando} icone="send-outline" />
      <Botao titulo="Agora nao" variante="plano" onPress={() => navigation.goBack()} estilo={{ marginTop: espaco.sm }} />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.xl },
  topo: { alignItems: 'center', marginBottom: espaco.xl },
  circulo: {
    width: 60, height: 60, borderRadius: raio.redondo, backgroundColor: cores.marcaFraca,
    alignItems: 'center', justifyContent: 'center', marginBottom: espaco.md,
  },
  titulo: { ...tipo.titulo, fontSize: 22, textAlign: 'center' },
  subtitulo: { ...tipo.corpo, marginTop: 2 },
  caixaEstrelas: {
    alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    paddingVertical: espaco.xl, marginBottom: espaco.xl,
  },
  notaTexto: { ...tipo.subtitulo, fontSize: 15, color: cores.marcaEscura },
});
