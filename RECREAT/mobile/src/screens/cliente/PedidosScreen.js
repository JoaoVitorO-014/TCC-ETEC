import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { CartaoPedido, Carregando, EstadoVazio } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';

const FILTROS = [
  { chave: 'ativos', rotulo: 'Em andamento' },
  { chave: 'historico', rotulo: 'Historico' },
];

export default function PedidosScreen({ navigation }) {
  const [filtro, setFiltro] = useState('ativos');
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async (qual) => {
    try {
      setErro(null);
      const dados = await api.get(`pedidos?como=cliente&filtro=${qual}`);
      setPedidos(dados.pedidos || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(filtro); }, [carregar, filtro]));

  const trocarFiltro = (novo) => {
    setFiltro(novo);
    setCarregando(true);
    carregar(novo);
  };

  const abrir = (pedido) => {
    if (pedido.status === 'retirado' && !pedido.avaliado) {
      navigation.navigate('Avaliacao', { pedidoId: pedido.id, nomePonto: pedido.nome_ponto });
      return;
    }
    navigation.navigate('PedidoDetalhe', { id: pedido.id });
  };

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <Text style={estilos.titulo}>Meus pedidos</Text>

      <View style={estilos.filtros}>
        {FILTROS.map((f) => (
          <Pressable
            key={f.chave}
            onPress={() => trocarFiltro(f.chave)}
            style={[estilos.filtro, filtro === f.chave && estilos.filtroAtivo]}
          >
            <Text style={[estilos.filtroTexto, filtro === f.chave && estilos.filtroTextoAtivo]}>{f.rotulo}</Text>
          </Pressable>
        ))}
      </View>

      {carregando ? (
        <Carregando texto="Carregando pedidos..." />
      ) : (
        <FlatList
          data={pedidos}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={estilos.lista}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={() => { setAtualizando(true); carregar(filtro); }}
              tintColor={cores.marca}
            />
          }
          renderItem={({ item }) => <CartaoPedido pedido={item} onPress={() => abrir(item)} />}
          ListEmptyComponent={
            erro ? (
              <EstadoVazio
                icone="cloud-offline-outline"
                titulo="Nao foi possivel carregar"
                descricao={erro}
                acao="Tentar de novo"
                onAcao={() => { setCarregando(true); carregar(filtro); }}
              />
            ) : (
              <EstadoVazio
                icone="receipt-outline"
                titulo={filtro === 'ativos' ? 'Nenhum pedido em andamento' : 'Historico vazio'}
                descricao={
                  filtro === 'ativos'
                    ? 'Escolha um ponto de venda e agende a sua retirada.'
                    : 'Os pedidos finalizados vao aparecer aqui.'
                }
                acao={filtro === 'ativos' ? 'Ver pontos de venda' : undefined}
                onAcao={() => navigation.navigate('Inicio')}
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
  titulo: { ...tipo.titulo, fontSize: 24, paddingHorizontal: espaco.lg, paddingTop: espaco.sm },
  filtros: { flexDirection: 'row', gap: espaco.sm, padding: espaco.lg, paddingBottom: espaco.md },
  filtro: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: raio.redondo, backgroundColor: cores.fundoAlt },
  filtroAtivo: { backgroundColor: cores.marca },
  filtroTexto: { fontSize: 13, fontWeight: '700', color: cores.tintaMedia },
  filtroTextoAtivo: { color: '#fff' },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: espaco.xxl },
});
