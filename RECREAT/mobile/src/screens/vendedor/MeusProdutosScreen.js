import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert, RefreshControl, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { Carregando, EstadoVazio } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';
import { moeda } from '../../utils/formato';

export default function MeusProdutosScreen({ navigation }) {
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get('produtos/meus');
      setProdutos(dados.produtos || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const alternar = async (produto) => {
    try {
      const dados = await api.put(`produtos/${produto.id}/disponibilidade`, { disponivel: !produto.disponivel });
      setProdutos((lista) => lista.map((p) => (p.id === produto.id ? dados.produto : p)));
    } catch (e) {
      Alert.alert('Nao deu para alterar', e.message);
    }
  };

  const excluir = (produto) => {
    Alert.alert('Remover produto', `Remover "${produto.nome}" do cardapio?`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`produtos/${produto.id}`);
            setProdutos((lista) => lista.filter((p) => p.id !== produto.id));
          } catch (e) {
            Alert.alert('Nao deu para remover', e.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <View style={estilos.cabecalho}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo}>Cardapio</Text>
          <Text style={estilos.subtitulo}>
            {produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'} -{' '}
            {produtos.filter((p) => p.disponivel).length} disponiveis
          </Text>
        </View>
        <Pressable style={estilos.novo} onPress={() => navigation.navigate('ProdutoForm', {})} hitSlop={8}>
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      {carregando ? (
        <Carregando texto="Carregando o cardapio..." />
      ) : (
        <FlatList
          data={produtos}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={estilos.lista}
          refreshControl={
            <RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />
          }
          renderItem={({ item }) => (
            <View style={[estilos.item, !item.disponivel && estilos.itemPausado]}>
              {item.imagem_url ? (
                <Image source={{ uri: item.imagem_url }} style={estilos.foto} />
              ) : (
                <View style={[estilos.foto, estilos.fotoVazia]}>
                  <Ionicons name="fast-food-outline" size={20} color={cores.contornoForte} />
                </View>
              )}

              <View style={{ flex: 1, gap: 2 }}>
                <Text style={estilos.nome} numberOfLines={1}>{item.nome}</Text>
                <Text style={estilos.preco}>{moeda(item.preco)}</Text>
                {item.categoria_nome ? <Text style={estilos.categoria}>{item.categoria_nome}</Text> : null}
              </View>

              <View style={estilos.acoes}>
                <Pressable onPress={() => alternar(item)} hitSlop={6} style={[estilos.acao, item.disponivel ? estilos.acaoOk : estilos.acaoPausa]}>
                  <Ionicons
                    name={item.disponivel ? 'checkmark-circle' : 'pause-circle'}
                    size={17}
                    color={item.disponivel ? cores.ok : cores.tintaFraca}
                  />
                </Pressable>
                <Pressable onPress={() => navigation.navigate('ProdutoForm', { produto: item })} hitSlop={6} style={estilos.acao}>
                  <Ionicons name="create-outline" size={17} color={cores.marcaEscura} />
                </Pressable>
                <Pressable onPress={() => excluir(item)} hitSlop={6} style={[estilos.acao, estilos.acaoRemover]}>
                  <Ionicons name="trash-outline" size={16} color={cores.erro} />
                </Pressable>
              </View>
            </View>
          )}
          ListEmptyComponent={
            erro ? (
              <EstadoVazio
                icone="cloud-offline-outline"
                titulo="Nao foi possivel carregar"
                descricao={erro}
                acao="Tentar de novo"
                onAcao={() => { setCarregando(true); carregar(); }}
              />
            ) : (
              <EstadoVazio
                icone="restaurant-outline"
                titulo="Cardapio vazio"
                descricao="Cadastre o seu primeiro salgado para comecar a receber pedidos."
                acao="Cadastrar produto"
                onAcao={() => navigation.navigate('ProdutoForm', {})}
              />
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    paddingHorizontal: espaco.lg, paddingTop: espaco.sm, paddingBottom: espaco.md,
  },
  titulo: { ...tipo.titulo, fontSize: 24 },
  subtitulo: { ...tipo.pequeno },
  novo: {
    width: 42, height: 42, borderRadius: raio.redondo, backgroundColor: cores.marca,
    alignItems: 'center', justifyContent: 'center',
  },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: espaco.xxl },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1, borderColor: cores.contorno, padding: espaco.md, marginBottom: espaco.sm,
  },
  itemPausado: { opacity: 0.65 },
  foto: { width: 52, height: 52, borderRadius: raio.md, backgroundColor: cores.fundoAlt },
  fotoVazia: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: cores.contorno },
  nome: { ...tipo.subtitulo, fontSize: 15 },
  preco: { ...tipo.preco, fontSize: 15 },
  categoria: { ...tipo.pequeno, fontSize: 11 },
  acoes: { gap: 5 },
  acao: {
    width: 30, height: 30, borderRadius: raio.sm, backgroundColor: cores.fundoAlt,
    alignItems: 'center', justifyContent: 'center',
  },
  acaoOk: { backgroundColor: cores.okFraco },
  acaoPausa: { backgroundColor: cores.fundoAlt },
  acaoRemover: { backgroundColor: cores.erroFraco },
});
