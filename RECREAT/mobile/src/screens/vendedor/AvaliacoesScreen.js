import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { Avatar, Carregando, EstadoVazio, Estrelas } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';
import { dataHoraBr } from '../../utils/formato';

export default function AvaliacoesScreen() {
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get('avaliacoes/minhas');
      setAvaliacoes(dados.avaliacoes || []);
      setResumo(dados.resumo);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  if (carregando) return <Carregando texto="Carregando avaliacoes..." />;

  if (erro) {
    return (
      <EstadoVazio icone="cloud-offline-outline" titulo="Nao foi possivel carregar" descricao={erro} acao="Tentar de novo" onAcao={() => { setCarregando(true); carregar(); }} />
    );
  }

  const total = resumo?.total || 0;

  return (
    <ScrollView
      style={estilos.tela}
      contentContainerStyle={estilos.rolagem}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />}
    >
      <View style={estilos.resumo}>
        <View style={estilos.notaLado}>
          <Text style={estilos.notaGrande}>
            {Number(resumo?.media || 0).toFixed(1).replace('.', ',')}
          </Text>
          <Estrelas nota={resumo?.media || 0} tamanho={15} />
          <Text style={estilos.notaTexto}>
            {total} {total === 1 ? 'avaliacao' : 'avaliacoes'}
          </Text>
        </View>

        <View style={estilos.barras}>
          {[5, 4, 3, 2, 1].map((n) => {
            const qtd = resumo?.distribuicao?.[String(n)] || 0;
            const pct = total > 0 ? (qtd / total) * 100 : 0;
            return (
              <View key={n} style={estilos.barraLinha}>
                <Text style={estilos.barraNumero}>{n}</Text>
                <View style={estilos.barraFundo}>
                  <View style={[estilos.barraValor, { width: `${pct}%` }]} />
                </View>
                <Text style={estilos.barraQtd}>{qtd}</Text>
              </View>
            );
          })}
        </View>
      </View>

      {avaliacoes.length === 0 ? (
        <EstadoVazio
          icone="star-outline"
          titulo="Nenhuma avaliacao ainda"
          descricao="Depois que os clientes retirarem os pedidos, eles podem avaliar o seu ponto."
        />
      ) : (
        avaliacoes.map((a) => (
          <View key={a.id} style={estilos.item}>
            <View style={estilos.itemTopo}>
              <Avatar nome={a.cliente_nome} uri={a.cliente_foto} tamanho={36} />
              <View style={{ flex: 1 }}>
                <Text style={estilos.nome}>{a.cliente_nome}</Text>
                <Text style={estilos.data}>{dataHoraBr(a.criado_em)}</Text>
              </View>
              <Estrelas nota={a.nota} tamanho={13} />
            </View>
            {a.comentario ? <Text style={estilos.comentario}>{a.comentario}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  resumo: {
    flexDirection: 'row', gap: espaco.xl, alignItems: 'center',
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.lg,
  },
  notaLado: { alignItems: 'center', gap: 4 },
  notaGrande: { fontSize: 38, fontWeight: '800', color: cores.tinta, letterSpacing: -1.5 },
  notaTexto: { ...tipo.pequeno, fontSize: 11.5 },
  barras: { flex: 1, gap: 5 },
  barraLinha: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  barraNumero: { fontSize: 11.5, color: cores.tintaFraca, fontWeight: '700', width: 8 },
  barraFundo: { flex: 1, height: 7, backgroundColor: cores.fundoAlt, borderRadius: 4, overflow: 'hidden' },
  barraValor: { height: '100%', backgroundColor: cores.marca, borderRadius: 4 },
  barraQtd: { fontSize: 11, color: cores.tintaFraca, width: 16, textAlign: 'right' },
  item: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.md, marginBottom: espaco.sm,
  },
  itemTopo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  nome: { fontSize: 14, fontWeight: '700', color: cores.tinta },
  data: { ...tipo.pequeno, fontSize: 11.5 },
  comentario: { ...tipo.corpo, fontSize: 13.5, marginTop: 8 },
});
