import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { Avatar, Carregando, EstadoVazio, EtiquetaPagamento, CORES_PAGAMENTO } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';
import { moeda, dataCurta, horaCurta } from '../../utils/formato';

const FILTROS = [
  { chave: 'todos',         rotulo: 'Todos',        cor: null },
  { chave: 'azul',          rotulo: 'Na retirada',  cor: 'azul' },
  { chave: 'amarelo',       rotulo: 'Pix pendente', cor: 'amarelo' },
  { chave: 'verde',         rotulo: 'Pagos',        cor: 'verde' },
];

/**
 * Lista de quem comprou do vendedor, colorida pela situacao do pagamento:
 *   azul    = vai pagar na retirada
 *   amarelo = escolheu Pix e ainda nao foi confirmado
 *   verde   = pagamento confirmado
 */
export default function ClientesScreen({ navigation }) {
  const [pedidos, setPedidos] = useState([]);
  const [filtro, setFiltro] = useState('todos');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get('pedidos?como=vendedor');
      setPedidos(dados.pedidos || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const contagem = useMemo(() => {
    const c = { azul: 0, amarelo: 0, verde: 0 };
    pedidos.forEach((p) => { if (c[p.pagamento_cor] !== undefined) c[p.pagamento_cor] += 1; });
    return c;
  }, [pedidos]);

  const aReceber = useMemo(
    () => pedidos
      .filter((p) => !p.pago && !['cancelado', 'recusado'].includes(p.status))
      .reduce((soma, p) => soma + Number(p.total || 0), 0),
    [pedidos]
  );

  const lista = useMemo(
    () => (filtro === 'todos' ? pedidos : pedidos.filter((p) => p.pagamento_cor === filtro)),
    [pedidos, filtro]
  );

  if (carregando) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Carregando texto="Carregando clientes..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <View style={estilos.cabecalho}>
        <Text style={estilos.titulo}>Clientes</Text>
        <Text style={estilos.subtitulo}>Quem comprou de voce e como cada um vai pagar</Text>
      </View>

      <View style={estilos.resumo}>
        <Quadro cor="azul" valor={contagem.azul} rotulo="Na retirada" />
        <Quadro cor="amarelo" valor={contagem.amarelo} rotulo="Pix pendente" />
        <Quadro cor="verde" valor={contagem.verde} rotulo="Pagos" />
      </View>

      {aReceber > 0 ? (
        <View style={estilos.aReceber}>
          <Ionicons name="wallet-outline" size={16} color={cores.marcaEscura} />
          <Text style={estilos.aReceberTexto}>
            Ainda a receber: <Text style={estilos.aReceberValor}>{moeda(aReceber)}</Text>
          </Text>
        </View>
      ) : null}

      <View style={estilos.filtros}>
        {FILTROS.map((f) => {
          const ativo = filtro === f.chave;
          const c = f.cor ? CORES_PAGAMENTO[f.cor] : null;
          return (
            <Pressable
              key={f.chave}
              onPress={() => setFiltro(f.chave)}
              style={[estilos.filtro, ativo && (c ? { backgroundColor: c.ponto } : estilos.filtroAtivo)]}
            >
              {c ? <View style={[estilos.pontinho, { backgroundColor: ativo ? '#fff' : c.ponto }]} /> : null}
              <Text style={[estilos.filtroTexto, ativo && estilos.filtroTextoAtivo]}>{f.rotulo}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={lista}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={estilos.lista}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />
        }
        renderItem={({ item }) => {
          const c = CORES_PAGAMENTO[item.pagamento_cor] || CORES_PAGAMENTO.azul;
          return (
            <Pressable
              onPress={() => navigation.navigate('PedidoVendedorDetalhe', { id: item.id })}
              style={({ pressed }) => [estilos.item, pressed && { opacity: 0.85 }]}
            >
              <View style={[estilos.faixaCor, { backgroundColor: c.ponto }]} />

              <Avatar nome={item.cliente_nome} tamanho={42} />

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={estilos.nome} numberOfLines={1}>{item.cliente_nome}</Text>
                <Text style={estilos.detalhe}>
                  #{item.codigo} - {dataCurta(item.data_retirada)} as {horaCurta(item.horario_retirada)}
                </Text>
                <EtiquetaPagamento cor={item.pagamento_cor} rotulo={item.pagamento_rotulo} />
              </View>

              <View style={estilos.direita}>
                <Text style={estilos.total}>{moeda(item.total)}</Text>
                {item.tem_chat ? (
                  <Ionicons name="chatbubble-ellipses-outline" size={15} color={cores.marcaEscura} />
                ) : null}
                <Text style={estilos.statusPedido} numberOfLines={1}>{item.status_rotulo}</Text>
              </View>
            </Pressable>
          );
        }}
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
              icone="people-outline"
              titulo={filtro === 'todos' ? 'Ninguem comprou ainda' : 'Nada nesse filtro'}
              descricao="Assim que alguem fizer um pedido no seu ponto, aparece aqui com a cor do pagamento."
            />
          )
        }
      />
    </SafeAreaView>
  );
}

function Quadro({ cor, valor, rotulo }) {
  const c = CORES_PAGAMENTO[cor];
  return (
    <View style={[estilos.quadro, { backgroundColor: c.fundo }]}>
      <View style={[estilos.quadroPonto, { backgroundColor: c.ponto }]} />
      <Text style={[estilos.quadroValor, { color: c.texto }]}>{valor}</Text>
      <Text style={[estilos.quadroRotulo, { color: c.texto }]}>{rotulo}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { paddingHorizontal: espaco.lg, paddingTop: espaco.sm, paddingBottom: espaco.md },
  titulo: { ...tipo.titulo, fontSize: 24 },
  subtitulo: { ...tipo.pequeno },
  resumo: { flexDirection: 'row', gap: espaco.sm, paddingHorizontal: espaco.lg, marginBottom: espaco.sm },
  quadro: { flex: 1, borderRadius: raio.md, padding: espaco.md, gap: 3 },
  quadroPonto: { width: 8, height: 8, borderRadius: 4 },
  quadroValor: { fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  quadroRotulo: { fontSize: 10.5, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.3 },
  aReceber: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    marginHorizontal: espaco.lg, marginBottom: espaco.sm,
    backgroundColor: cores.marcaFraca, borderRadius: raio.md, paddingHorizontal: espaco.md, paddingVertical: 9,
  },
  aReceberTexto: { fontSize: 13, color: cores.marcaEscura, fontWeight: '600' },
  aReceberValor: { fontWeight: '800' },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: espaco.lg, paddingVertical: espaco.sm },
  filtro: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: raio.redondo, backgroundColor: cores.fundoAlt,
  },
  filtroAtivo: { backgroundColor: cores.marca },
  pontinho: { width: 7, height: 7, borderRadius: 4 },
  filtroTexto: { fontSize: 12, fontWeight: '700', color: cores.tintaMedia },
  filtroTextoAtivo: { color: '#fff' },
  lista: { paddingHorizontal: espaco.lg, paddingBottom: espaco.xxl },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.md, paddingLeft: espaco.lg, marginBottom: espaco.sm, overflow: 'hidden',
  },
  faixaCor: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5 },
  nome: { fontSize: 15, fontWeight: '800', color: cores.tinta },
  detalhe: { ...tipo.pequeno, fontSize: 12 },
  direita: { alignItems: 'flex-end', gap: 3 },
  total: { ...tipo.preco, fontSize: 15 },
  statusPedido: { fontSize: 10.5, color: cores.tintaFraca, fontWeight: '700', maxWidth: 90, textAlign: 'right' },
});
