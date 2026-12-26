import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { CartaoPedido, Carregando, EstadoVazio } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';

const FILTROS = [
  { chave: 'pendente', rotulo: 'Novos' },
  { chave: 'ativos', rotulo: 'Em andamento' },
  { chave: 'historico', rotulo: 'Finalizados' },
];

export default function PedidosVendedorScreen({ navigation }) {
  const [filtro, setFiltro] = useState('pendente');
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async (qual) => {
    try {
      setErro(null);
      const dados = await api.get(`pedidos?como=vendedor&filtro=${qual}`);
      setPedidos(dados.pedidos || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(filtro); }, [carregar, filtro]));

  const trocar = (novo) => {
    setFiltro(novo);
    setCarregando(true);
    carregar(novo);
  };

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <Text style={estilos.titulo}>Pedidos recebidos</Text>

      <View style={estilos.filtros}>
        {FILTROS.map((f) => (
          <Pressable key={f.chave} onPress={() => trocar(f.chave)} style={[estilos.filtro, filtro === f.chave && estilos.filtroAtivo]}>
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
            <RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(filtro); }} tintColor={cores.marca} />
          }
          renderItem={({ item }) => (
            <CartaoPedido
              pedido={item}
              mostrarCliente
              onPress={() => navigation.navigate('PedidoVendedorDetalhe', { id: item.id })}
            />
          )}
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
                titulo={
                  filtro === 'pendente' ? 'Nenhum pedido novo'
                  : filtro === 'ativos' ? 'Nada em andamento'
                  : 'Nenhum pedido finalizado'
                }
                descricao="Os pedidos dos clientes aparecem aqui assim que forem enviados."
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
  filtro: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: raio.redondo, backgroundColor: cores.fundoAlt },
  filtroAtivo: { backgroundColor: cores.marca },
  filtroTexto: { fontSize: 12.5, fontWeight: '700', color: cores.tintaMedia },
  filtroTextoAtivo: { color: '#fff' },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: espaco.xxl },
});
