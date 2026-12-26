import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { Carregando, EstadoVazio, Etiqueta } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';
import { moeda, dataExtenso, dataCurta } from '../../utils/formato';

export default function AgendaScreen({ navigation }) {
  const [agenda, setAgenda] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get('pedidos/agenda');
      setAgenda(dados.agenda || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  if (carregando) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Carregando texto="Carregando a agenda..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <View style={estilos.cabecalho}>
        <Text style={estilos.titulo}>Agenda</Text>
        <Text style={estilos.subtitulo}>Retiradas marcadas por dia e horario</Text>
      </View>

      <ScrollView
        contentContainerStyle={estilos.rolagem}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />}
      >
        {agenda.length === 0 ? (
          erro ? (
            <EstadoVazio icone="cloud-offline-outline" titulo="Nao foi possivel carregar" descricao={erro} acao="Tentar de novo" onAcao={() => { setCarregando(true); carregar(); }} />
          ) : (
            <EstadoVazio
              icone="calendar-outline"
              titulo="Agenda livre"
              descricao="Quando os clientes marcarem retiradas, os horarios aparecem aqui."
            />
          )
        ) : (
          agenda.map((dia) => (
            <View key={dia.data} style={estilos.dia}>
              <View style={estilos.diaTopo}>
                <View style={estilos.diaSelo}>
                  <Text style={estilos.diaSeloTexto}>{dataCurta(dia.data)}</Text>
                </View>
                <Text style={estilos.diaData}>{dataExtenso(dia.data)}</Text>
                <Text style={estilos.diaQtd}>
                  {dia.pedidos.length} {dia.pedidos.length === 1 ? 'pedido' : 'pedidos'}
                </Text>
              </View>

              {dia.pedidos.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => navigation.navigate('PedidoVendedorDetalhe', { id: p.id })}
                  style={({ pressed }) => [estilos.linha, pressed && { opacity: 0.8 }]}
                >
                  <View style={estilos.horaCaixa}>
                    <Text style={estilos.hora}>{p.horario_retirada}</Text>
                  </View>

                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={estilos.cliente} numberOfLines={1}>{p.cliente_nome}</Text>
                    <Text style={estilos.detalhe}>
                      #{p.codigo} - {p.itens} {p.itens === 1 ? 'item' : 'itens'} - {moeda(p.total)}
                    </Text>
                    <Etiqueta status={p.status} rotulo={p.status_rotulo} />
                  </View>

                  <Ionicons name="chevron-forward" size={17} color={cores.contornoForte} />
                </Pressable>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { paddingHorizontal: espaco.lg, paddingTop: espaco.sm, paddingBottom: espaco.md },
  titulo: { ...tipo.titulo, fontSize: 24 },
  subtitulo: { ...tipo.pequeno },
  rolagem: { paddingHorizontal: espaco.lg, paddingBottom: espaco.xxl },
  dia: { marginBottom: espaco.xl },
  diaTopo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, marginBottom: espaco.md },
  diaSelo: { backgroundColor: cores.marca, paddingHorizontal: 10, paddingVertical: 4, borderRadius: raio.sm },
  diaSeloTexto: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
  diaData: { flex: 1, ...tipo.pequeno, fontSize: 12.5 },
  diaQtd: { ...tipo.etiqueta, fontSize: 10 },
  linha: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.md, marginBottom: espaco.sm,
  },
  horaCaixa: {
    backgroundColor: cores.fundoAlt, borderRadius: raio.sm,
    paddingHorizontal: 9, paddingVertical: 7, minWidth: 54, alignItems: 'center',
  },
  hora: { fontSize: 13.5, fontWeight: '800', color: cores.tinta },
  cliente: { fontSize: 14.5, fontWeight: '700', color: cores.tinta },
  detalhe: { ...tipo.pequeno, fontSize: 12 },
});
