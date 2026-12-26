import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, Pressable, Image,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { Carregando } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';
import { moeda } from '../../utils/formato';

/**
 * Conversa entre cliente e vendedor dentro de um pedido.
 * E aqui que o cliente envia o comprovante do Pix e o vendedor responde.
 *
 * Nao usa servico de mensagem externo: o app pergunta ao proprio servidor
 * a cada 4 segundos se chegou mensagem nova (custo zero).
 */
export default function ChatScreen({ route, navigation }) {
  const { pedidoId, titulo } = route.params;
  const { usuario } = useAuth();

  const [mensagens, setMensagens] = useState([]);
  const [pedido, setPedido] = useState(null);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const listaRef = useRef(null);
  const ultimoId = useRef(0);

  const carregar = useCallback(async (incremental = false) => {
    try {
      const dados = await api.get(`pedidos/${pedidoId}/mensagens?depois=${incremental ? ultimoId.current : 0}`);
      setPedido(dados.pedido);
      setErro(null);

      const novas = dados.mensagens || [];
      if (novas.length > 0) {
        ultimoId.current = novas[novas.length - 1].id;
        setMensagens((atuais) => (incremental ? [...atuais, ...novas] : novas));
      } else if (!incremental) {
        setMensagens([]);
      }
    } catch (e) {
      if (!incremental) setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, [pedidoId]);

  useEffect(() => {
    navigation.setOptions({ title: titulo || 'Conversa' });
    carregar(false);

    // busca mensagens novas de tempos em tempos
    const relogio = setInterval(() => carregar(true), 4000);
    return () => clearInterval(relogio);
  }, [carregar, navigation, titulo]);

  const enviar = async (corpo, aviso) => {
    setEnviando(true);
    try {
      const dados = await api.post(`pedidos/${pedidoId}/mensagens`, corpo);
      setMensagens((atuais) => [...atuais, dados.mensagem]);
      ultimoId.current = dados.mensagem.id;
      setTexto('');
      if (aviso) Alert.alert('Pronto', aviso);
    } catch (e) {
      Alert.alert('Nao deu para enviar', e.message);
    } finally {
      setEnviando(false);
    }
  };

  const enviarTexto = () => {
    const limpo = texto.trim();
    if (!limpo) return;
    enviar({ texto: limpo });
  };

  const enviarComprovante = async () => {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      Alert.alert('Permissao necessaria', 'Libere o acesso as fotos para enviar o comprovante.');
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,   // a imagem viaja como texto no JSON (mais confiavel que multipart)
      allowsEditing: true,   // deixa o cliente cortar so a parte do comprovante
      quality: 0.35,         // comprime bastante: o comprovante continua legivel e sobe rapido
    });
    if (resultado.canceled) return;

    setEnviando(true);
    try {
      const envio = await api.enviarImagem('uploads/comprovante', resultado.assets[0]);
      await enviar(
        { imagem: envio.caminho, comprovante: true, texto: texto.trim() || null },
        'Comprovante enviado. Agora e so esperar o vendedor conferir.'
      );
    } catch (e) {
      Alert.alert('Nao deu para enviar o comprovante', e.message);
      setEnviando(false);
    }
  };

  if (carregando) return <Carregando texto="Abrindo a conversa..." />;

  return (
    <KeyboardAvoidingView
      style={estilos.tela}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {pedido ? (
        <View style={estilos.faixa}>
          <Ionicons name="receipt-outline" size={15} color={cores.marcaEscura} />
          <Text style={estilos.faixaTexto} numberOfLines={1}>
            Pedido #{pedido.codigo} - {moeda(pedido.total)}
          </Text>
          {pedido.tipo_pagamento === 'pix' ? (
            <Text style={estilos.faixaPix}>
              {pedido.pagamento_status === 'pago' ? 'Pix confirmado' : 'Pix pendente'}
            </Text>
          ) : null}
        </View>
      ) : null}

      <FlatList
        ref={listaRef}
        data={mensagens}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={estilos.lista}
        onContentSizeChange={() => listaRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => {
          const minha = item.remetente_id === usuario?.id;
          return (
            <View style={[estilos.balaoLinha, minha && estilos.balaoLinhaMinha]}>
              <View style={[estilos.balao, minha ? estilos.balaoMeu : estilos.balaoDele]}>
                {!minha ? <Text style={estilos.autor}>{item.remetente_nome}</Text> : null}

                {item.comprovante ? (
                  <View style={estilos.selo}>
                    <Ionicons name="shield-checkmark-outline" size={12} color={cores.ok} />
                    <Text style={estilos.seloTexto}>Comprovante do Pix</Text>
                  </View>
                ) : null}

                {item.imagem_url ? (
                  <Image source={{ uri: item.imagem_url }} style={estilos.imagem} resizeMode="cover" />
                ) : null}

                {item.texto ? (
                  <Text style={[estilos.texto, minha && estilos.textoMeu]}>{item.texto}</Text>
                ) : null}

                <Text style={[estilos.hora, minha && estilos.horaMinha]}>
                  {String(item.criado_em).slice(11, 16)}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={estilos.vazio}>
            <Ionicons name="chatbubbles-outline" size={30} color={cores.contornoForte} />
            <Text style={estilos.vazioTitulo}>Nenhuma mensagem ainda</Text>
            <Text style={estilos.vazioTexto}>
              {erro || 'Use esta conversa para combinar detalhes e enviar o comprovante do Pix.'}
            </Text>
          </View>
        }
      />

      <View style={estilos.barra}>
        <Pressable onPress={enviarComprovante} disabled={enviando} style={estilos.anexo} hitSlop={6}>
          <Ionicons name="image-outline" size={21} color={cores.marcaEscura} />
        </Pressable>

        <TextInput
          style={estilos.entrada}
          placeholder="Escreva uma mensagem"
          placeholderTextColor={cores.tintaFraca}
          value={texto}
          onChangeText={setTexto}
          multiline
          maxLength={600}
        />

        <Pressable
          onPress={enviarTexto}
          disabled={enviando || !texto.trim()}
          style={[estilos.enviar, (!texto.trim() || enviando) && estilos.enviarInativo]}
        >
          {enviando ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name="send" size={17} color="#fff" />}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  faixa: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: cores.marcaFraca, paddingHorizontal: espaco.lg, paddingVertical: 9,
  },
  faixaTexto: { flex: 1, fontSize: 12.5, fontWeight: '800', color: cores.marcaEscura },
  faixaPix: { fontSize: 11.5, fontWeight: '800', color: cores.marcaEscura },
  lista: { padding: espaco.lg, gap: espaco.sm, flexGrow: 1 },
  balaoLinha: { flexDirection: 'row', justifyContent: 'flex-start' },
  balaoLinhaMinha: { justifyContent: 'flex-end' },
  balao: { maxWidth: '82%', borderRadius: raio.lg, padding: espaco.md, gap: 5 },
  balaoDele: { backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.contorno, borderTopLeftRadius: 4 },
  balaoMeu: { backgroundColor: cores.marca, borderTopRightRadius: 4 },
  autor: { fontSize: 11.5, fontWeight: '800', color: cores.marcaEscura },
  selo: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: cores.okFraco, borderRadius: raio.sm,
    paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start',
  },
  seloTexto: { fontSize: 10.5, fontWeight: '800', color: cores.ok },
  imagem: { width: 200, height: 260, borderRadius: raio.md, backgroundColor: cores.fundoAlt },
  texto: { fontSize: 14.5, color: cores.tinta, lineHeight: 20 },
  textoMeu: { color: '#fff' },
  hora: { fontSize: 10.5, color: cores.tintaFraca, alignSelf: 'flex-end' },
  horaMinha: { color: 'rgba(255,255,255,.75)' },
  vazio: { alignItems: 'center', justifyContent: 'center', flex: 1, gap: 6, paddingHorizontal: espaco.xl },
  vazioTitulo: { ...tipo.subtitulo, fontSize: 15 },
  vazioTexto: { ...tipo.pequeno, textAlign: 'center', lineHeight: 19 },
  barra: {
    flexDirection: 'row', alignItems: 'flex-end', gap: espaco.sm,
    padding: espaco.md, borderTopWidth: 1, borderTopColor: cores.contorno,
    backgroundColor: cores.superficie,
  },
  anexo: {
    width: 40, height: 40, borderRadius: raio.redondo, backgroundColor: cores.marcaFraca,
    alignItems: 'center', justifyContent: 'center',
  },
  entrada: {
    flex: 1, maxHeight: 110, minHeight: 40,
    backgroundColor: cores.fundoAlt, borderRadius: raio.lg,
    paddingHorizontal: espaco.md, paddingTop: 10, paddingBottom: 10,
    fontSize: 14.5, color: cores.tinta,
  },
  enviar: {
    width: 40, height: 40, borderRadius: raio.redondo, backgroundColor: cores.marca,
    alignItems: 'center', justifyContent: 'center',
  },
  enviarInativo: { opacity: 0.45 },
});
