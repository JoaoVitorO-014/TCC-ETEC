import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { Botao, Carregando, CodigoPix, EstadoVazio, EtiquetaPagamento } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';
import { moeda } from '../../utils/formato';

/**
 * Pagamento por Pix do pedido. O RECREAT nao movimenta dinheiro:
 * o cliente paga direto na chave do vendedor e envia o comprovante pelo chat.
 */
export default function PagamentoPixScreen({ route, navigation }) {
  const { id } = route.params;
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

  if (carregando) return <Carregando texto="Preparando o Pix..." />;

  if (erro || !pedido) {
    return (
      <EstadoVazio
        icone="cloud-offline-outline"
        titulo="Nao foi possivel abrir o pagamento"
        descricao={erro}
        acao="Tentar de novo"
        onAcao={() => { setCarregando(true); carregar(); }}
      />
    );
  }

  if (!pedido.pix) {
    return (
      <EstadoVazio
        icone="cash-outline"
        titulo="Este pedido nao e por Pix"
        descricao="O pagamento deste pedido foi combinado para ser feito na hora da retirada."
      />
    );
  }

  const pago = pedido.pagamento_status === 'pago';

  return (
    <ScrollView
      style={estilos.tela}
      contentContainerStyle={estilos.rolagem}
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />
      }
    >
      <View style={estilos.topo}>
        <Text style={estilos.codigo}>Pedido #{pedido.codigo}</Text>
        <Text style={estilos.valor}>{moeda(pedido.total)}</Text>
        <EtiquetaPagamento cor={pedido.pagamento_cor} rotulo={pedido.pagamento_rotulo} />
      </View>

      {pago ? (
        <View style={estilos.confirmado}>
          <Ionicons name="checkmark-circle" size={22} color={cores.ok} />
          <Text style={estilos.confirmadoTexto}>
            O vendedor confirmou o recebimento. Nao precisa pagar de novo.
          </Text>
        </View>
      ) : (
        <>
          <CodigoPix pix={pedido.pix} estilo={{ marginBottom: espaco.lg }} />

          <View style={estilos.passos}>
            <Text style={estilos.passosTitulo}>Como funciona</Text>
            <Passo numero="1" texto="Pague pelo QR Code ou pela chave, do jeito que preferir." />
            <Passo numero="2" texto="Tire print do comprovante e envie na conversa com o vendedor." />
            <Passo numero="3" texto="O vendedor confere na conta dele e libera o pedido." />
          </View>

          <View style={estilos.aviso}>
            <Ionicons name="information-circle-outline" size={17} color={cores.tintaMedia} />
            <Text style={estilos.avisoTexto}>
              O pagamento acontece direto entre voce e o vendedor, pelo app do seu banco.
              O RECREAT nao recebe nem guarda o seu dinheiro.
            </Text>
          </View>

          <Botao
            titulo="Enviar comprovante"
            icone="camera-outline"
            onPress={() => navigation.navigate('Chat', {
              pedidoId: pedido.id,
              titulo: pedido.nome_ponto,
            })}
          />
        </>
      )}

      <Botao
        titulo="Voltar para o pedido"
        variante="contorno"
        icone="arrow-back-outline"
        onPress={() => navigation.goBack()}
        estilo={{ marginTop: espaco.sm }}
      />
    </ScrollView>
  );
}

function Passo({ numero, texto }) {
  return (
    <View style={estilos.passo}>
      <View style={estilos.passoNumero}>
        <Text style={estilos.passoNumeroTexto}>{numero}</Text>
      </View>
      <Text style={estilos.passoTexto}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  topo: { alignItems: 'center', gap: 6, marginBottom: espaco.lg },
  codigo: { ...tipo.etiqueta },
  valor: { fontSize: 32, fontWeight: '800', color: cores.tinta, letterSpacing: -1 },
  confirmado: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.okFraco, borderRadius: raio.lg, padding: espaco.lg, marginBottom: espaco.lg,
  },
  confirmadoTexto: { flex: 1, fontSize: 14, color: cores.ok, fontWeight: '600', lineHeight: 20 },
  passos: {
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1, borderColor: cores.contorno, padding: espaco.lg, gap: espaco.md, marginBottom: espaco.md,
  },
  passosTitulo: { ...tipo.etiqueta },
  passo: { flexDirection: 'row', alignItems: 'flex-start', gap: espaco.md },
  passoNumero: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: cores.marcaFraca,
    alignItems: 'center', justifyContent: 'center',
  },
  passoNumeroTexto: { fontSize: 12, fontWeight: '800', color: cores.marcaEscura },
  passoTexto: { flex: 1, fontSize: 13.5, color: cores.tintaMedia, lineHeight: 19 },
  aviso: {
    flexDirection: 'row', gap: espaco.sm, alignItems: 'flex-start',
    backgroundColor: cores.fundoAlt, borderRadius: raio.md, padding: espaco.md, marginBottom: espaco.lg,
  },
  avisoTexto: { flex: 1, ...tipo.pequeno, fontSize: 12.5, lineHeight: 18 },
});
