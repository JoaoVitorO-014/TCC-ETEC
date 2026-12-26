import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { Botao, Carregando, EstadoVazio, EtiquetaPagamento } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio, corDoStatus } from '../../theme';
import { moeda, dataExtenso, horaCurta, dataHoraBr } from '../../utils/formato';

const ETAPAS = [
  { chave: 'pendente', rotulo: 'Enviado', icone: 'paper-plane-outline' },
  { chave: 'aceito', rotulo: 'Aceito', icone: 'checkmark-circle-outline' },
  { chave: 'em_preparo', rotulo: 'Em preparo', icone: 'flame-outline' },
  { chave: 'pronto', rotulo: 'Pronto', icone: 'bag-check-outline' },
  { chave: 'retirado', rotulo: 'Retirado', icone: 'happy-outline' },
];

export default function PedidoDetalheScreen({ route, navigation }) {
  const { id, novo } = route.params;
  const [pedido, setPedido] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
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

  const cancelar = () => {
    Alert.alert('Cancelar pedido', 'Tem certeza? O vendedor sera avisado do cancelamento.', [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar pedido',
        style: 'destructive',
        onPress: async () => {
          try {
            const dados = await api.put(`pedidos/${id}/cancelar`);
            setPedido(dados.pedido);
          } catch (e) {
            Alert.alert('Nao deu para cancelar', e.message);
          }
        },
      },
    ]);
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

  const cancelado = ['cancelado', 'recusado'].includes(pedido.status);
  const etapaAtual = ETAPAS.findIndex((e) => e.chave === pedido.status);
  const podeCancelar = ['pendente', 'aceito'].includes(pedido.status);
  const c = corDoStatus(pedido.status);

  return (
    <ScrollView
      style={estilos.tela}
      contentContainerStyle={estilos.rolagem}
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />
      }
    >
      {novo ? (
        <View style={estilos.sucesso}>
          <Ionicons name="checkmark-circle" size={20} color={cores.ok} />
          <Text style={estilos.sucessoTexto}>
            Agendamento confirmado. O vendedor ja recebeu o seu pedido.
          </Text>
        </View>
      ) : null}

      <View style={[estilos.cabecalho, { backgroundColor: c.fundo }]}>
        <Text style={[estilos.codigo, { color: c.texto }]}>#{pedido.codigo}</Text>
        <Text style={[estilos.statusGrande, { color: c.texto }]}>{pedido.status_rotulo}</Text>
        <Text style={estilos.ponto}>{pedido.nome_ponto}</Text>
      </View>

      {!cancelado ? (
        <View style={estilos.trilha}>
          {ETAPAS.map((etapa, indice) => {
            const feito = indice <= etapaAtual;
            return (
              <View key={etapa.chave} style={estilos.etapa}>
                <View style={[estilos.bolinha, feito && estilos.bolinhaFeita]}>
                  <Ionicons name={etapa.icone} size={14} color={feito ? '#fff' : cores.contornoForte} />
                </View>
                <Text style={[estilos.etapaTexto, feito && estilos.etapaTextoFeito]} numberOfLines={1}>
                  {etapa.rotulo}
                </Text>
                {indice < ETAPAS.length - 1 ? (
                  <View style={[estilos.trilhaLinha, indice < etapaAtual && estilos.trilhaLinhaFeita]} />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <View style={estilos.canceladoCaixa}>
          <Ionicons name="close-circle-outline" size={18} color={cores.erro} />
          <Text style={estilos.canceladoTexto}>
            {pedido.status === 'recusado'
              ? 'O vendedor nao pode atender este pedido.'
              : 'Este pedido foi cancelado.'}
          </Text>
        </View>
      )}

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Retirada</Text>
        <Linha icone="calendar-outline" titulo="Dia" valor={dataExtenso(pedido.data_retirada)} />
        <Linha icone="time-outline" titulo="Horario" valor={horaCurta(pedido.horario_retirada)} />
        {pedido.referencia ? <Linha icone="location-outline" titulo="Onde" valor={pedido.referencia} /> : null}
        <Linha icone="wallet-outline" titulo="Pagamento" valor={pedido.forma_pagamento} />
      </View>

      {/* Situacao do pagamento: azul (na retirada), amarelo (Pix pendente), verde (pago) */}
      <View style={estilos.bloco}>
        <View style={estilos.pagamentoTopo}>
          <Text style={estilos.blocoTitulo}>Pagamento</Text>
          <EtiquetaPagamento cor={pedido.pagamento_cor} rotulo={pedido.pagamento_rotulo} />
        </View>

        {pedido.pago ? (
          <Text style={estilos.pagamentoTexto}>
            O vendedor ja confirmou o recebimento deste pedido.
          </Text>
        ) : pedido.tipo_pagamento === 'pix' ? (
          <>
            <Text style={estilos.pagamentoTexto}>
              Pague pelo QR Code ou pela chave e envie o comprovante na conversa.
              O vendedor confirma assim que o dinheiro cair na conta dele.
            </Text>
            <Botao
              titulo="Ver QR Code / chave Pix"
              icone="qr-code-outline"
              onPress={() => navigation.navigate('PagamentoPix', { id: pedido.id })}
              pequeno
            />
          </>
        ) : (
          <Text style={estilos.pagamentoTexto}>
            Voce vai pagar em dinheiro na hora de retirar, direto com o vendedor.
          </Text>
        )}

        <Botao
          titulo="Conversar com o vendedor"
          variante="contorno"
          icone="chatbubble-ellipses-outline"
          onPress={() => navigation.navigate('Chat', { pedidoId: pedido.id, titulo: pedido.nome_ponto })}
          pequeno
        />
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Itens</Text>
        {pedido.itens.map((i) => (
          <View key={i.id} style={estilos.item}>
            <Text style={estilos.itemQtd}>{i.quantidade}x</Text>
            <Text style={estilos.itemNome} numberOfLines={1}>{i.nome_produto}</Text>
            <Text style={estilos.itemValor}>{moeda(i.subtotal)}</Text>
          </View>
        ))}
        <View style={estilos.divisor} />
        <View style={estilos.item}>
          <Text style={estilos.totalRotulo}>Total</Text>
          <Text style={estilos.totalValor}>{moeda(pedido.total)}</Text>
        </View>
      </View>

      {pedido.observacao ? (
        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Observacao</Text>
          <Text style={tipo.corpo}>{pedido.observacao}</Text>
        </View>
      ) : null}

      <Text style={estilos.rodape}>Pedido feito em {dataHoraBr(pedido.criado_em)}</Text>

      {pedido.status === 'retirado' && !pedido.avaliado ? (
        <Botao
          titulo="Avaliar o vendedor"
          icone="star-outline"
          onPress={() => navigation.navigate('Avaliacao', { pedidoId: pedido.id, nomePonto: pedido.nome_ponto })}
          estilo={{ marginTop: espaco.md }}
        />
      ) : null}

      {podeCancelar ? (
        <Botao
          titulo="Cancelar pedido"
          variante="perigo"
          icone="close-circle-outline"
          onPress={cancelar}
          estilo={{ marginTop: espaco.md }}
        />
      ) : null}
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
  sucesso: {
    flexDirection: 'row', alignItems: 'center', gap: 9,
    backgroundColor: cores.okFraco, borderRadius: raio.md, padding: espaco.md, marginBottom: espaco.md,
  },
  sucessoTexto: { flex: 1, fontSize: 13.5, color: cores.ok, fontWeight: '600' },
  cabecalho: { borderRadius: raio.lg, padding: espaco.xl, alignItems: 'center', marginBottom: espaco.lg },
  codigo: { ...tipo.etiqueta, opacity: 0.9 },
  statusGrande: { fontSize: 22, fontWeight: '800', marginTop: 2, letterSpacing: -0.4, textAlign: 'center' },
  ponto: { ...tipo.corpo, fontSize: 14, marginTop: 4 },
  trilha: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: espaco.xl, paddingHorizontal: 4 },
  etapa: { flex: 1, alignItems: 'center', gap: 5 },
  bolinha: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: cores.fundoAlt,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: cores.contorno, zIndex: 2,
  },
  bolinhaFeita: { backgroundColor: cores.marca, borderColor: cores.marca },
  etapaTexto: { fontSize: 10, color: cores.tintaFraca, fontWeight: '700', textAlign: 'center' },
  etapaTextoFeito: { color: cores.tinta },
  trilhaLinha: {
    position: 'absolute', top: 14, left: '50%', right: -50, height: 2, backgroundColor: cores.contorno, zIndex: 1,
  },
  trilhaLinhaFeita: { backgroundColor: cores.marca },
  canceladoCaixa: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: cores.erroFraco, borderRadius: raio.md, padding: espaco.md, marginBottom: espaco.lg,
  },
  canceladoTexto: { flex: 1, fontSize: 13.5, color: cores.erro, fontWeight: '600' },
  pagamentoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espaco.sm },
  pagamentoTexto: { ...tipo.corpo, fontSize: 13.5, lineHeight: 19, marginBottom: 4 },
  bloco: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md, gap: 9,
  },
  blocoTitulo: { ...tipo.etiqueta, marginBottom: 2 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linhaTitulo: { fontSize: 13.5, color: cores.tintaFraca, width: 80 },
  linhaValor: { flex: 1, fontSize: 13.5, color: cores.tinta, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  itemQtd: { fontSize: 13.5, fontWeight: '800', color: cores.marcaEscura, width: 28 },
  itemNome: { flex: 1, fontSize: 13.5, color: cores.tinta },
  itemValor: { fontSize: 13.5, fontWeight: '700', color: cores.tinta },
  divisor: { height: 1, backgroundColor: cores.contorno, marginVertical: 3 },
  totalRotulo: { flex: 1, ...tipo.subtitulo, fontSize: 15 },
  totalValor: { ...tipo.preco, fontSize: 18 },
  rodape: { ...tipo.pequeno, fontSize: 12, textAlign: 'center', marginTop: 4 },
});
