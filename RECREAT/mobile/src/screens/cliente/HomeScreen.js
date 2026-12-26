import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { CartaoVendedor, Carregando, EstadoVazio } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';

export default function HomeScreen({ navigation }) {
  const { usuario } = useAuth();
  const [vendedores, setVendedores] = useState([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async (termo = '') => {
    try {
      setErro(null);
      const dados = await api.get(`vendedores${termo ? `?busca=${encodeURIComponent(termo)}` : ''}`);
      setVendedores(dados.vendedores || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregar(busca);
    }, [carregar, busca])
  );

  const atualizar = () => {
    setAtualizando(true);
    carregar(busca);
  };

  const primeiroNome = String(usuario?.nome || '').split(' ')[0];

  const cabecalho = (
    <View>
      <Text style={estilos.saudacao}>Oi, {primeiroNome}</Text>
      <Text style={estilos.titulo}>O que voce vai levar hoje?</Text>

      <View style={estilos.busca}>
        <Ionicons name="search" size={18} color={cores.tintaFraca} />
        <TextInput
          style={estilos.buscaEntrada}
          placeholder="Buscar ponto de venda"
          placeholderTextColor={cores.tintaFraca}
          value={busca}
          onChangeText={setBusca}
          returnKeyType="search"
        />
        {busca ? (
          <Pressable onPress={() => setBusca('')} hitSlop={8}>
            <Ionicons name="close-circle" size={17} color={cores.tintaFraca} />
          </Pressable>
        ) : null}
      </View>

      <Pressable style={estilos.faixaMapa} onPress={() => navigation.navigate('Mapa')}>
        <View style={estilos.faixaIcone}>
          <Ionicons name="map" size={19} color={cores.marcaEscura} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={estilos.faixaTitulo}>Ver no mapa</Text>
          <Text style={estilos.faixaTexto}>Descubra quem esta vendendo perto de voce</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={cores.marcaEscura} />
      </Pressable>

      <Text style={estilos.secao}>
        {busca ? 'Resultados da busca' : 'Pontos de venda'}
        {vendedores.length > 0 ? ` (${vendedores.length})` : ''}
      </Text>
    </View>
  );

  if (carregando) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Carregando texto="Buscando os pontos de venda..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <FlatList
        data={vendedores}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={cabecalho}
        contentContainerStyle={estilos.lista}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={atualizar} tintColor={cores.marca} />}
        renderItem={({ item }) => (
          <CartaoVendedor
            vendedor={item}
            onPress={() => navigation.navigate('VendedorPerfil', { id: item.id })}
          />
        )}
        ListEmptyComponent={
          erro ? (
            <EstadoVazio
              icone="cloud-offline-outline"
              titulo="Nao foi possivel carregar"
              descricao={erro}
              acao="Tentar de novo"
              onAcao={() => { setCarregando(true); carregar(busca); }}
            />
          ) : (
            <EstadoVazio
              icone="storefront-outline"
              titulo={busca ? 'Nenhum ponto encontrado' : 'Nenhum vendedor cadastrado'}
              descricao={
                busca
                  ? 'Tente escrever o nome de outro jeito.'
                  : 'Assim que alguem cadastrar um ponto de venda ele aparece aqui.'
              }
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  lista: { padding: espaco.lg, paddingBottom: espaco.xxl },
  saudacao: { ...tipo.etiqueta, marginTop: espaco.sm },
  titulo: { ...tipo.titulo, marginBottom: espaco.lg },
  busca: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.sm,
    backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.contorno,
    borderRadius: raio.md, paddingHorizontal: espaco.md, height: 48, marginBottom: espaco.md,
  },
  buscaEntrada: { flex: 1, fontSize: 15, color: cores.tinta },
  faixaMapa: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.marcaFraca, borderRadius: raio.lg,
    padding: espaco.md, marginBottom: espaco.xl,
  },
  faixaIcone: {
    width: 38, height: 38, borderRadius: raio.redondo, backgroundColor: cores.superficie,
    alignItems: 'center', justifyContent: 'center',
  },
  faixaTitulo: { fontSize: 15, fontWeight: '800', color: cores.tinta },
  faixaTexto: { fontSize: 12.5, color: cores.marcaEscura },
  secao: { ...tipo.etiqueta, marginBottom: espaco.md },
});
