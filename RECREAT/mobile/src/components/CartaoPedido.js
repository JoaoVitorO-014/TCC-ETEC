import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Etiqueta from './Etiqueta';
import EtiquetaPagamento, { CORES_PAGAMENTO } from './EtiquetaPagamento';
import { cores, espaco, tipo, raio, sombra } from '../theme';
import { moeda, dataCurta, horaCurta } from '../utils/formato';

/**
 * Cartao de pedido no formato de cupom de cantina:
 * topo com o codigo, picote tracejado no meio e o horario de retirada em destaque.
 */
export default function CartaoPedido({ pedido, onPress, mostrarCliente = false }) {
  const corPagamento = CORES_PAGAMENTO[pedido.pagamento_cor] || null;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [estilos.caixa, pressed && { opacity: 0.9 }]}>
      {/* faixa lateral com a cor do pagamento */}
      {corPagamento ? <View style={[estilos.faixaPagamento, { backgroundColor: corPagamento.ponto }]} /> : null}

      <View style={estilos.topo}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.codigo}>#{pedido.codigo}</Text>
          <Text style={estilos.titulo} numberOfLines={1}>
            {mostrarCliente ? pedido.cliente_nome : pedido.nome_ponto}
          </Text>
        </View>
        <Etiqueta status={pedido.status} rotulo={pedido.status_rotulo} />
      </View>

      {/* picote */}
      <View style={estilos.picoteLinha}>
        <View style={[estilos.entalhe, estilos.entalheEsq]} />
        <View style={estilos.tracejado} />
        <View style={[estilos.entalhe, estilos.entalheDir]} />
      </View>

      <View style={estilos.rodape}>
        <View style={estilos.retirada}>
          <Ionicons name="calendar-outline" size={14} color={cores.tintaMedia} />
          <Text style={estilos.retiradaTexto}>
            {dataCurta(pedido.data_retirada)} as {horaCurta(pedido.horario_retirada)}
          </Text>
        </View>

        <View style={estilos.totalCaixa}>
          <Text style={estilos.totalRotulo}>Total</Text>
          <Text style={estilos.total}>{moeda(pedido.total)}</Text>
        </View>
      </View>

      {pedido.pagamento_rotulo ? (
        <View style={estilos.pagamentoLinha}>
          <EtiquetaPagamento cor={pedido.pagamento_cor} rotulo={pedido.pagamento_rotulo} />
          {pedido.tem_chat ? (
            <Ionicons name="chatbubble-ellipses-outline" size={14} color={cores.marcaEscura} />
          ) : null}
        </View>
      ) : null}

      {pedido.status === 'retirado' && !pedido.avaliado ? (
        <View style={estilos.aviso}>
          <Ionicons name="star-outline" size={13} color={cores.aviso} />
          <Text style={estilos.avisoTexto}>Toque para avaliar este pedido</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const RAIO_ENTALHE = 11;

const estilos = StyleSheet.create({
  faixaPagamento: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, zIndex: 2 },
  pagamentoLinha: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: espaco.sm, paddingHorizontal: espaco.md, paddingBottom: espaco.md, marginTop: -2,
  },
  caixa: {
    backgroundColor: cores.superficie,
    borderRadius: raio.lg,
    borderWidth: 1,
    borderColor: cores.contorno,
    marginBottom: espaco.md,
    overflow: 'hidden',
    ...sombra,
  },
  topo: { flexDirection: 'row', alignItems: 'flex-start', gap: espaco.sm, padding: espaco.lg, paddingBottom: espaco.md },
  codigo: { ...tipo.etiqueta, color: cores.marcaEscura, marginBottom: 2 },
  titulo: { ...tipo.subtitulo, fontSize: 16 },

  picoteLinha: { flexDirection: 'row', alignItems: 'center', height: RAIO_ENTALHE * 2 },
  tracejado: { flex: 1, borderTopWidth: 1.5, borderTopColor: cores.contorno, borderStyle: 'dashed', marginHorizontal: 4 },
  entalhe: {
    width: RAIO_ENTALHE * 2, height: RAIO_ENTALHE * 2, borderRadius: RAIO_ENTALHE,
    backgroundColor: cores.fundo, borderWidth: 1, borderColor: cores.contorno,
  },
  entalheEsq: { marginLeft: -RAIO_ENTALHE },
  entalheDir: { marginRight: -RAIO_ENTALHE },

  rodape: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: espaco.lg, paddingBottom: espaco.lg, paddingTop: espaco.xs,
  },
  retirada: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  retiradaTexto: { fontSize: 13.5, color: cores.tintaMedia, fontWeight: '600' },
  totalCaixa: { alignItems: 'flex-end' },
  totalRotulo: { ...tipo.etiqueta, fontSize: 9.5 },
  total: { ...tipo.preco, fontSize: 18 },

  aviso: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: cores.avisoFraco, paddingHorizontal: espaco.lg, paddingVertical: 9,
  },
  avisoTexto: { fontSize: 12.5, color: cores.aviso, fontWeight: '700' },
});
