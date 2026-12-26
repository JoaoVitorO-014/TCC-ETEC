import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Avatar, Botao, Carregando, CartaoProduto, EstadoVazio, Estrelas, MapaVendedores,
} from '../../components';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { cores, espaco, tipo, raio, sombra } from '../../theme';
import { moeda, dataHoraBr } from '../../utils/formato';

export default function VendedorPerfilScreen({ route, navigation }) {
  const { id } = route.params;
  const carrinho = useCart();
  const insets = useSafeAreaInsets(); // altura da barra do sistema do Android

  const [vendedor, setVendedor] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [aba, setAba] = useState('cardapio');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get(`vendedores/${id}`);
      setVendedor(dados.vendedor);
      setProdutos(dados.produtos || []);
      setAvaliacoes(dados.avaliacoes || []);
      navigation.setOptions({ title: dados.vendedor?.nome_ponto || '' });
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [id, navigation]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const adicionar = (produto) => {
    if (!vendedor.aceita_pedidos) {
      Alert.alert('Ponto pausado', 'Este vendedor nao esta aceitando pedidos agora.');
      return;
    }
    const trocou = carrinho.adicionar(produto, vendedor, 1);
    if (trocou) {
      Alert.alert('Carrinho reiniciado', 'Voce so pode pedir de um ponto de venda por vez. Comecamos um carrinho novo.');
    }
  };

  if (carregando) return <Carregando texto="Abrindo o perfil..." />;

  if (erro || !vendedor) {
    return (
      <EstadoVazio
        icone="cloud-offline-outline"
        titulo="Nao foi possivel abrir este ponto"
        descricao={erro}
        acao="Tentar de novo"
        onAcao={() => { setCarregando(true); carregar(); }}
      />
    );
  }

  const meuCarrinhoDaqui = carrinho.vendedor?.id === vendedor.id ? carrinho : null;

  return (
    <View style={estilos.tela}>
      <ScrollView
        contentContainerStyle={[estilos.rolagem, { paddingBottom: 120 + insets.bottom }]}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />
        }
      >
        <View style={estilos.topo}>
          <Avatar nome={vendedor.nome_ponto} uri={vendedor.capa_url || vendedor.foto_url} tamanho={72} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={estilos.nome}>{vendedor.nome_ponto}</Text>
            <Estrelas nota={vendedor.nota_media} tamanho={14} mostrarNumero total={vendedor.total_avaliacoes} />
            <View style={[estilos.selo, vendedor.aceita_pedidos ? estilos.seloAberto : estilos.seloFechado]}>
              <Text style={[estilos.seloTexto, { color: vendedor.aceita_pedidos ? cores.ok : cores.tintaMedia }]}>
                {vendedor.aceita_pedidos ? 'Aceitando pedidos' : 'Pedidos pausados'}
              </Text>
            </View>
          </View>
        </View>

        {vendedor.descricao ? <Text style={estilos.descricao}>{vendedor.descricao}</Text> : null}

        <View style={estilos.infos}>
          {vendedor.horario ? (
            <Linha icone="time-outline" texto={vendedor.horario} />
          ) : null}
          {vendedor.referencia ? (
            <Linha icone="location-outline" texto={vendedor.referencia} />
          ) : null}
          {vendedor.telefone ? (
            <Linha icone="call-outline" texto={vendedor.telefone} />
          ) : null}
          <Linha
            icone="wallet-outline"
            texto={
              vendedor.aceita_pix && vendedor.aceita_retirada
                ? 'Pix ou pagamento na retirada'
                : vendedor.aceita_pix
                  ? 'Somente Pix'
                  : 'Pagamento presencial na retirada'
            }
          />
        </View>

        <View style={estilos.abas}>
          {[
            { chave: 'cardapio', rotulo: `Cardapio (${produtos.length})` },
            { chave: 'sobre', rotulo: 'Onde fica' },
            { chave: 'avaliacoes', rotulo: `Avaliacoes (${vendedor.total_avaliacoes})` },
          ].map((a) => (
            <Pressable
              key={a.chave}
              onPress={() => setAba(a.chave)}
              style={[estilos.aba, aba === a.chave && estilos.abaAtiva]}
            >
              <Text style={[estilos.abaTexto, aba === a.chave && estilos.abaTextoAtivo]}>{a.rotulo}</Text>
            </Pressable>
          ))}
        </View>

        {aba === 'cardapio' ? (
          produtos.length === 0 ? (
            <EstadoVazio
              icone="fast-food-outline"
              titulo="Cardapio vazio"
              descricao="Este vendedor ainda nao cadastrou produtos."
            />
          ) : (
            produtos.map((p) => (
              <CartaoProduto
                key={p.id}
                produto={p}
                quantidade={meuCarrinhoDaqui ? carrinho.quantidadeDe(p.id) : 0}
                onAdicionar={() => adicionar(p)}
                onMais={() => carrinho.definirQuantidade(p.id, carrinho.quantidadeDe(p.id) + 1)}
                onMenos={() => carrinho.definirQuantidade(p.id, carrinho.quantidadeDe(p.id) - 1)}
                onPress={() => navigation.navigate('Produto', { produto: p, vendedor })}
              />
            ))
          )
        ) : null}

        {aba === 'sobre' ? (
          vendedor.latitude && vendedor.longitude ? (
            <View style={estilos.mapa}>
              <MapaVendedores pontos={[vendedor]} zoom={17} onSelecionar={() => {}} />
            </View>
          ) : (
            <EstadoVazio
              icone="location-outline"
              titulo="Sem localizacao"
              descricao="Este vendedor ainda nao marcou o ponto no mapa."
            />
          )
        ) : null}

        {aba === 'avaliacoes' ? (
          avaliacoes.length === 0 ? (
            <EstadoVazio
              icone="star-outline"
              titulo="Nenhuma avaliacao ainda"
              descricao="As avaliacoes aparecem depois que os clientes retiram os pedidos."
            />
          ) : (
            avaliacoes.map((a) => (
              <View key={a.id} style={estilos.avaliacao}>
                <View style={estilos.avaliacaoTopo}>
                  <Avatar nome={a.cliente_nome} uri={a.cliente_foto} tamanho={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.avaliacaoNome}>{a.cliente_nome}</Text>
                    <Text style={estilos.avaliacaoData}>{dataHoraBr(a.criado_em)}</Text>
                  </View>
                  <Estrelas nota={a.nota} tamanho={13} />
                </View>
                {a.comentario ? <Text style={estilos.avaliacaoTexto}>{a.comentario}</Text> : null}
              </View>
            ))
          )
        ) : null}
      </ScrollView>

      {meuCarrinhoDaqui && !carrinho.vazio ? (
        <View style={[estilos.barra, { paddingBottom: espaco.xl + insets.bottom }]}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.barraRotulo}>
              {carrinho.quantidadeTotal} {carrinho.quantidadeTotal === 1 ? 'item' : 'itens'}
            </Text>
            <Text style={estilos.barraTotal}>{moeda(carrinho.total)}</Text>
          </View>
          <Botao
            titulo="Ver carrinho"
            icone="bag-handle-outline"
            onPress={() => navigation.navigate('AbasCliente', { screen: 'Carrinho' })}
            estilo={{ flex: 1 }}
          />
        </View>
      ) : null}
    </View>
  );
}

function Linha({ icone, texto }) {
  return (
    <View style={estilos.linha}>
      <Ionicons name={icone} size={15} color={cores.tintaFraca} />
      <Text style={estilos.linhaTexto}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: 120 },
  topo: { flexDirection: 'row', gap: espaco.lg, alignItems: 'center', marginBottom: espaco.md },
  nome: { ...tipo.titulo, fontSize: 22 },
  selo: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: raio.redondo, marginTop: 2 },
  seloAberto: { backgroundColor: cores.okFraco },
  seloFechado: { backgroundColor: cores.fundoAlt },
  seloTexto: { fontSize: 11, fontWeight: '800' },
  descricao: { ...tipo.corpo, marginBottom: espaco.md },
  infos: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.md, gap: 8, marginBottom: espaco.lg,
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linhaTexto: { ...tipo.corpo, fontSize: 13.5, flex: 1 },
  abas: { flexDirection: 'row', gap: espaco.xs, marginBottom: espaco.lg },
  aba: { flex: 1, paddingVertical: 9, borderRadius: raio.sm, alignItems: 'center', backgroundColor: cores.fundoAlt },
  abaAtiva: { backgroundColor: cores.marca },
  abaTexto: { fontSize: 12.5, fontWeight: '700', color: cores.tintaMedia },
  abaTextoAtivo: { color: '#fff' },
  mapa: { height: 300, borderRadius: raio.lg, overflow: 'hidden', borderWidth: 1, borderColor: cores.contorno },
  avaliacao: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.md, marginBottom: espaco.sm,
  },
  avaliacaoTopo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  avaliacaoNome: { fontSize: 14, fontWeight: '700', color: cores.tinta },
  avaliacaoData: { ...tipo.pequeno, fontSize: 11.5 },
  avaliacaoTexto: { ...tipo.corpo, fontSize: 13.5, marginTop: 8 },
  barra: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderTopWidth: 1, borderTopColor: cores.contorno,
    padding: espaco.lg, paddingBottom: espaco.xl, ...sombra,
  },
  barraRotulo: { ...tipo.etiqueta, fontSize: 10 },
  barraTotal: { ...tipo.preco, fontSize: 20 },
});
