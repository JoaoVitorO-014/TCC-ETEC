import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, RefreshControl, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { Botao, Carregando, EstadoVazio, EtiquetaPagamento } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio, corDoStatus } from '../../theme';
import { moeda, dataExtenso, horaCurta, dataHoraBr } from '../../utils/formato';

/** Texto do botao para cada proximo status possivel. */
const ACOES = {
  aceito:     { rotulo: 'Aceitar pedido', icone: 'checkmark-circle-outline', variante: 'principal' },
  recusado:   { rotulo: 'Recusar', icone: 'close-circle-outline', variante: 'perigo' },
  em_preparo: { rotulo: 'Iniciar preparo', icone: 'flame-outline', variante: 'principal' },
  pronto:     { rotulo: 'Marcar como pronto', icone: 'bag-check-outline', variante: 'principal' },
  retirado:   { rotulo: 'Cliente retirou', icone: 'happy-outline', variante: 'principal' },
  cancelado:  { rotulo: 'Cancelar pedido', icone: 'ban-outline', variante: 'perigo' },
};

export default function PedidoVendedorDetalheScreen({ route, navigation }) {
  const { id } = route.params;
  const [pedido, setPedido] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(null);
  const [salvandoPagamento, setSalvandoPagamento] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get(`pedidos/${id}`);
      setPedido(dados.pedido);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const mudarStatus = async (novo) => {
    const confirmar = ['recusado', 'cancelado'].includes(novo);

    const executar = async () => {
      setSalvando(novo);
      try {
        const dados = await api.put(`pedidos/${id}/status`, { status: novo });
        setPedido(dados.pedido);
      } catch (e) {
        Alert.alert('Nao deu para atualizar', e.message);
      } finally {
        setSalvando(null);
      }
    };

    if (confirmar) {
      Alert.alert(
        novo === 'recusado' ? 'Recusar pedido' : 'Cancelar pedido',
        'O cliente sera avisado. Deseja continuar?',
        [{ text: 'Voltar', style: 'cancel' }, { text: 'Continuar', style: 'destructive', onPress: executar }]
      );
      return;
    }
    executar();
  };

  // E aqui que o vendedor, depois de conferir no banco, muda de amarelo para verde
  const marcarPagamento = async (pago) => {
    const executar = async () => {
      setSalvandoPagamento(true);
      try {
        const dados = await api.put(`pedidos/${id}/pagamento`, { pago });
        setPedido(dados.pedido);
      } catch (e) {
        Alert.alert('Nao deu para atualizar', e.message);
      } finally {
        setSalvandoPagamento(false);
      }
    };

    if (pago) {
      Alert.alert(
        'Confirmar pagamento',
        'Confirme somente depois de ver o dinheiro na sua conta. O pedido fica verde para os dois lados.',
        [{ text: 'Voltar', style: 'cancel' }, { text: 'Ja recebi', onPress: executar }]
      );
      return;
    }
    executar();
  };

  const ligarParaCliente = () => {
    if (!pedido?.cliente_telefone) return;
    const numero = pedido.cliente_telefone.replace(/\D/g, '');
    Linking.openURL(`tel:${numero}`).catch(() => Alert.alert('Nao deu para abrir o telefone'));
  };

  if (carregando) return <Carregando texto="Carregando pedido..." />;

  if (erro || !pedido) {
    return (
      <EstadoVazio
        icone="cloud-offline-outline"
        titulo="Nao foi possivel abrir o pedido"
        descricao={erro}
        acao="Tentar de novo"
        onAcao={() => { setCarregando(true); carregar(); }}
      />
    );
  }

  const c = corDoStatus(pedido.status);

  return (
    <ScrollView
      style={estilos.tela}
      contentContainerStyle={estilos.rolagem}
      refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />}
    >
      <View style={[estilos.cabecalho, { backgroundColor: c.fundo }]}>
        <Text style={[estilos.codigo, { color: c.texto }]}>#{pedido.codigo}</Text>
        <Text style={[estilos.status, { color: c.texto }]}>{pedido.status_rotulo}</Text>
        <Text style={estilos.total}>{moeda(pedido.total)}</Text>
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Cliente</Text>
        <Linha icone="person-outline" titulo="Nome" valor={pedido.cliente_nome} />
        <Linha icone="call-outline" titulo="Telefone" valor={pedido.cliente_telefone || 'Nao informado'} />
        {pedido.cliente_telefone ? (
          <Botao titulo="Ligar para o cliente" variante="suave" icone="call-outline" onPress={ligarParaCliente} pequeno />
        ) : null}
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Agendamento</Text>
        <Linha icone="calendar-outline" titulo="Dia" valor={dataExtenso(pedido.data_retirada)} />
        <Linha icone="time-outline" titulo="Horario" valor={horaCurta(pedido.horario_retirada)} />
        <Linha icone="wallet-outline" titulo="Pagamento" valor={pedido.forma_pagamento} />
        <Linha icone="hourglass-outline" titulo="Recebido" valor={dataHoraBr(pedido.criado_em)} />
      </View>

      {/* azul = paga na retirada | amarelo = Pix nao confirmado | verde = pago */}
      <View style={estilos.bloco}>
        <View style={estilos.pagamentoTopo}>
          <Text style={estilos.blocoTitulo}>Pagamento</Text>
          <EtiquetaPagamento cor={pedido.pagamento_cor} rotulo={pedido.pagamento_rotulo} />
        </View>

        <Text style={estilos.pagamentoTexto}>
          {pedido.pago
            ? 'Voce ja confirmou o recebimento deste pedido.'
            : pedido.tipo_pagamento === 'pix'
            ? 'O cliente escolheu Pix. Confira na sua conta se o valor caiu e depois confirme aqui.'
            : 'O cliente vai pagar em dinheiro na hora da retirada.'}
        </Text>

        <Botao
          titulo="Abrir conversa com o cliente"
          variante="suave"
          icone="chatbubble-ellipses-outline"
          onPress={() => navigation.navigate('Chat', { pedidoId: pedido.id, titulo: pedido.cliente_nome })}
          pequeno
        />

        {pedido.pago ? (
          <Botao
            titulo="Desfazer confirmacao"
            variante="plano"
            icone="arrow-undo-outline"
            onPress={() => marcarPagamento(false)}
            carregando={salvandoPagamento}
            pequeno
          />
        ) : (
          <Botao
            titulo={pedido.tipo_pagamento === 'pix' ? 'Confirmar que o Pix caiu' : 'Marcar como pago'}
            icone="checkmark-done-outline"
            onPress={() => marcarPagamento(true)}
            carregando={salvandoPagamento}
            pequeno
          />
        )}
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Itens para preparar</Text>
        {pedido.itens.map((i) => (
          <View key={i.id} style={estilos.item}>
            <View style={estilos.qtdCaixa}>
              <Text style={estilos.qtd}>{i.quantidade}</Text>
            </View>
            <Text style={estilos.itemNome} numberOfLines={2}>{i.nome_produto}</Text>
            <Text style={estilos.itemValor}>{moeda(i.subtotal)}</Text>
          </View>
        ))}
        <View style={estilos.divisor} />
        <View style={estilos.item}>
          <Text style={estilos.totalRotulo}>Total a receber</Text>
          <Text style={estilos.totalValor}>{moeda(pedido.total)}</Text>
        </View>
      </View>

      {pedido.observacao ? (
        <View style={[estilos.bloco, estilos.observacao]}>
          <Text style={estilos.blocoTitulo}>Observacao do cliente</Text>
          <Text style={estilos.observacaoTexto}>{pedido.observacao}</Text>
        </View>
      ) : null}

      {pedido.proximos_status.length > 0 ? (
        <View style={estilos.acoes}>
          <Text style={estilos.acoesTitulo}>O que fazer agora</Text>
          {pedido.proximos_status.map((s) => {
            const acao = ACOES[s];
            if (!acao) return null;
            return (
              <Botao
                key={s}
                titulo={acao.rotulo}
                icone={acao.icone}
                variante={acao.variante}
                onPress={() => mudarStatus(s)}
                carregando={salvando === s}
                desabilitado={!!salvando && salvando !== s}
                estilo={{ marginBottom: espaco.sm }}
              />
            );
          })}
        </View>
      ) : (
        <View style={estilos.finalizado}>
          <Ionicons name="checkmark-done-outline" size={18} color={cores.tintaMedia} />
          <Text style={estilos.finalizadoTexto}>Este pedido ja foi finalizado.</Text>
        </View>
      )}
    </ScrollView>
  );
}

function Linha({ icone, titulo, valor }) {
  return (
    <View style={estilos.linha}>
      <Ionicons name={icone} size={16} color={cores.tintaFraca} />
      <Text style={estilos.linhaTitulo}>{titulo}</Text>
      <Text style={estilos.linhaValor} numberOfLines={2}>{valor}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  cabecalho: { borderRadius: raio.lg, padding: espaco.xl, alignItems: 'center', marginBottom: espaco.lg },
  codigo: { ...tipo.etiqueta },
  status: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4, marginTop: 2, textAlign: 'center' },
  total: { ...tipo.corpo, fontSize: 15, marginTop: 4, fontWeight: '700' },
  pagamentoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.sm },
  pagamentoTexto: { ...tipo.corpo, fontSize: 13.5, lineHeight: 19 },
  bloco: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md, gap: 9,
  },
  blocoTitulo: { ...tipo.etiqueta },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linhaTitulo: { fontSize: 13.5, color: cores.tintaFraca, width: 78 },
  linhaValor: { flex: 1, fontSize: 13.5, color: cores.tinta, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  qtdCaixa: {
    width: 28, height: 28, borderRadius: raio.sm, backgroundColor: cores.marcaFraca,
    alignItems: 'center', justifyContent: 'center',
  },
  qtd: { fontSize: 13, fontWeight: '800', color: cores.marcaEscura },
  itemNome: { flex: 1, fontSize: 14, color: cores.tinta, fontWeight: '600' },
  itemValor: { fontSize: 13.5, fontWeight: '700', color: cores.tinta },
  divisor: { height: 1, backgroundColor: cores.contorno, marginVertical: 3 },
  totalRotulo: { flex: 1, ...tipo.subtitulo, fontSize: 15 },
  totalValor: { ...tipo.preco, fontSize: 18 },
  observacao: { backgroundColor: cores.avisoFraco, borderColor: cores.avisoFraco },
  observacaoTexto: { ...tipo.corpo, color: cores.tinta, fontSize: 14 },
  acoes: { marginTop: espaco.sm },
  acoesTitulo: { ...tipo.etiqueta, marginBottom: espaco.md },
  finalizado: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: cores.fundoAlt, borderRadius: raio.md, padding: espaco.md,
  },
  finalizadoTexto: { fontSize: 13.5, color: cores.tintaMedia, fontWeight: '600' },
});
