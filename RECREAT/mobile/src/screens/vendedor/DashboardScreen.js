import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { Carregando, CartaoPedido, EstadoVazio, Estrelas } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio, sombra } from '../../theme';
import { moeda } from '../../utils/formato';

export default function DashboardScreen({ navigation }) {
  const { usuario } = useAuth();
  const [resumo, setResumo] = useState(null);
  const [vendedor, setVendedor] = useState(null);
  const [pendentes, setPendentes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const [meu, pedidos] = await Promise.all([
        api.get('vendedores/meu'),
        api.get('pedidos?como=vendedor&filtro=pendente'),
      ]);
      setVendedor(meu.vendedor);
      setResumo(meu.resumo);
      setPendentes(pedidos.pedidos || []);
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
        <Carregando texto="Carregando o painel..." />
      </SafeAreaView>
    );
  }

  if (erro) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <EstadoVazio
          icone="cloud-offline-outline"
          titulo="Nao foi possivel carregar"
          descricao={erro}
          acao="Tentar de novo"
          onAcao={() => { setCarregando(true); carregar(); }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <ScrollView
        contentContainerStyle={estilos.rolagem}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />}
      >
        <Text style={estilos.saudacao}>Painel do vendedor</Text>
        <Text style={estilos.titulo}>{vendedor?.nome_ponto}</Text>

        <View style={[estilos.status, vendedor?.aceita_pedidos ? estilos.statusAberto : estilos.statusFechado]}>
          <View style={[estilos.bolinha, { backgroundColor: vendedor?.aceita_pedidos ? cores.ok : cores.tintaFraca }]} />
          <Text style={[estilos.statusTexto, { color: vendedor?.aceita_pedidos ? cores.ok : cores.tintaMedia }]}>
            {vendedor?.aceita_pedidos ? 'Aceitando pedidos' : 'Pedidos pausados'}
          </Text>
          <Pressable onPress={() => navigation.navigate('Meu ponto')} hitSlop={8}>
            <Text style={estilos.statusLink}>alterar</Text>
          </Pressable>
        </View>

        <View style={estilos.grade}>
          <Quadro
            icone="receipt-outline"
            valor={resumo.pedidos_hoje}
            rotulo="Pedidos hoje"
            destaque
          />
          <Quadro
            icone="cash-outline"
            valor={moeda(resumo.faturamento_hoje)}
            rotulo="Previsto hoje"
          />
          <Quadro
            icone="hourglass-outline"
            valor={resumo.pedidos_pendentes}
            rotulo="Aguardando"
            alerta={resumo.pedidos_pendentes > 0}
          />
          <Quadro
            icone="flame-outline"
            valor={resumo.pedidos_andamento}
            rotulo="Em andamento"
          />
        </View>

        <Pressable style={estilos.notaCaixa} onPress={() => navigation.navigate('Avaliacoes')}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.notaRotulo}>Sua nota</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
              <Text style={estilos.notaValor}>
                {Number(resumo.nota_media || 0).toFixed(1).replace('.', ',')}
              </Text>
              <Estrelas nota={resumo.nota_media} tamanho={14} />
            </View>
            <Text style={estilos.notaTexto}>
              {resumo.total_avaliacoes} {resumo.total_avaliacoes === 1 ? 'avaliacao recebida' : 'avaliacoes recebidas'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={19} color={cores.contornoForte} />
        </Pressable>

        <View style={estilos.atalhos}>
          <Atalho icone="add-circle-outline" texto="Novo produto" onPress={() => navigation.navigate('ProdutoForm', {})} />
          <Atalho icone="restaurant-outline" texto="Cardapio" onPress={() => navigation.navigate('Cardapio')} />
          <Atalho icone="calendar-outline" texto="Agenda" onPress={() => navigation.navigate('Agenda')} />
        </View>

        <View style={estilos.secaoTopo}>
          <Text style={estilos.secao}>Pedidos aguardando resposta</Text>
          {pendentes.length > 0 ? (
            <Pressable onPress={() => navigation.navigate('Pedidos')} hitSlop={8}>
              <Text style={estilos.verTodos}>ver todos</Text>
            </Pressable>
          ) : null}
        </View>

        {pendentes.length === 0 ? (
          <View style={estilos.vazio}>
            <Ionicons name="checkmark-done-outline" size={19} color={cores.ok} />
            <Text style={estilos.vazioTexto}>Tudo em dia. Nenhum pedido esperando.</Text>
          </View>
        ) : (
          pendentes.slice(0, 5).map((p) => (
            <CartaoPedido
              key={p.id}
              pedido={p}
              mostrarCliente
              onPress={() => navigation.navigate('PedidoVendedorDetalhe', { id: p.id })}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Quadro({ icone, valor, rotulo, destaque, alerta }) {
  return (
    <View style={[estilos.quadro, destaque && estilos.quadroDestaque, alerta && estilos.quadroAlerta]}>
      <Ionicons name={icone} size={17} color={destaque ? '#fff' : alerta ? cores.aviso : cores.marcaEscura} />
      <Text style={[estilos.quadroValor, destaque && { color: '#fff' }, alerta && { color: cores.aviso }]}>
        {valor}
      </Text>
      <Text style={[estilos.quadroRotulo, destaque && { color: 'rgba(255,255,255,.85)' }]}>{rotulo}</Text>
    </View>
  );
}

function Atalho({ icone, texto, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [estilos.atalho, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icone} size={19} color={cores.marcaEscura} />
      <Text style={estilos.atalhoTexto}>{texto}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  saudacao: { ...tipo.etiqueta, marginTop: espaco.sm },
  titulo: { ...tipo.titulo, marginBottom: espaco.md },
  status: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: espaco.md, paddingVertical: 9, borderRadius: raio.redondo,
    alignSelf: 'flex-start', marginBottom: espaco.lg,
  },
  statusAberto: { backgroundColor: cores.okFraco },
  statusFechado: { backgroundColor: cores.fundoAlt },
  bolinha: { width: 7, height: 7, borderRadius: 4 },
  statusTexto: { fontSize: 12.5, fontWeight: '800' },
  statusLink: { fontSize: 12, fontWeight: '700', color: cores.marcaEscura, textDecorationLine: 'underline' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm, marginBottom: espaco.md },
  quadro: {
    flexGrow: 1, flexBasis: '47%',
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, gap: 4, ...sombra,
  },
  quadroDestaque: { backgroundColor: cores.marca, borderColor: cores.marca },
  quadroAlerta: { backgroundColor: cores.avisoFraco, borderColor: cores.avisoFraco },
  quadroValor: { fontSize: 21, fontWeight: '800', color: cores.tinta, letterSpacing: -0.6 },
  quadroRotulo: { ...tipo.etiqueta, fontSize: 9.5 },
  notaCaixa: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md,
  },
  notaRotulo: { ...tipo.etiqueta, fontSize: 9.5 },
  notaValor: { fontSize: 24, fontWeight: '800', color: cores.tinta },
  notaTexto: { ...tipo.pequeno, fontSize: 12, marginTop: 2 },
  atalhos: { flexDirection: 'row', gap: espaco.sm, marginBottom: espaco.xl },
  atalho: {
    flex: 1, alignItems: 'center', gap: 6,
    backgroundColor: cores.marcaFraca, borderRadius: raio.md, paddingVertical: espaco.md,
  },
  atalhoTexto: { fontSize: 11.5, fontWeight: '800', color: cores.marcaEscura, textAlign: 'center' },
  secaoTopo: { flexDirection: 'row', alignItems: 'center', marginBottom: espaco.md },
  secao: { ...tipo.etiqueta, flex: 1 },
  verTodos: { fontSize: 12, fontWeight: '700', color: cores.marcaEscura },
  vazio: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: cores.okFraco, borderRadius: raio.md, padding: espaco.md,
  },
  vazioTexto: { fontSize: 13.5, color: cores.ok, fontWeight: '600', flex: 1 },
});
