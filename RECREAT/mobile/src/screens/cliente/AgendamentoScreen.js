import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Botao, CampoTexto } from '../../components';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { cores, espaco, tipo, raio, sombra } from '../../theme';
import { moeda, dataExtenso, dataCurta, hojeISO, somarDiasISO } from '../../utils/formato';

/** Horarios sugeridos (intervalos escolares). */
const HORARIOS = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00',
  '10:30', '11:00', '11:30', '12:00', '12:30', '13:00',
  '13:30', '14:00', '14:30', '15:00', '15:30', '16:00',
  '16:30', '17:00', '17:30', '18:00',
];

/** Horarios ainda disponiveis para o dia (hoje: so os que faltam mais de 10 min). */
function horariosDoDia(dia) {
  if (dia !== hojeISO()) return HORARIOS;
  const agora = new Date();
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  return HORARIOS.filter((h) => {
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + mm > minutosAgora + 10;
  });
}

export default function AgendamentoScreen({ route, navigation }) {
  const carrinho = useCart();
  const insets = useSafeAreaInsets(); // altura da barra do sistema do Android
  // Se hoje ja nao tem horario livre, comeca em "Amanha" em vez de mostrar uma tela vazia
  const [data, setData] = useState(() => (horariosDoDia(hojeISO()).length > 0 ? hojeISO() : somarDiasISO(1)));
  const [horario, setHorario] = useState(null);
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Formas de pagamento que este vendedor aceita
  const aceitaPix = !!(route.params?.aceitaPix ?? carrinho.vendedor?.aceita_pix);
  const aceitaRetirada = route.params?.aceitaRetirada ?? carrinho.vendedor?.aceita_retirada ?? true;
  const [pagamento, setPagamento] = useState(aceitaRetirada ? 'retirada' : 'pix');

  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => somarDiasISO(i)), []);

  const horariosValidos = useMemo(() => horariosDoDia(data), [data]);

  const confirmar = async () => {
    if (!horario) {
      Alert.alert('Escolha um horario', 'Selecione o horario em que voce vai retirar o pedido.');
      return;
    }
    if (carrinho.vazio) {
      Alert.alert('Carrinho vazio', 'Adicione produtos antes de agendar.');
      return;
    }

    setEnviando(true);
    try {
      const dados = await api.post('pedidos', {
        vendedor_id: carrinho.vendedor.id,
        data_retirada: data,
        horario_retirada: horario,
        observacao: observacao.trim(),
        tipo_pagamento: pagamento,
        itens: carrinho.itens.map((i) => ({ produto_id: i.produto.id, quantidade: i.quantidade })),
      });

      carrinho.limpar();

      // Quem escolheu Pix vai direto para o QR Code
      if (pagamento === 'pix') {
        navigation.replace('PagamentoPix', { id: dados.pedido.id });
      } else {
        navigation.replace('PedidoDetalhe', { id: dados.pedido.id, novo: true });
      }
    } catch (erro) {
      Alert.alert('Nao deu para agendar', erro.message);
    } finally {
      setEnviando(false);
    }
  };

  if (carrinho.vazio) {
    return (
      <View style={estilos.tela}>
        <View style={estilos.aviso}>
          <Text style={tipo.corpo}>Seu carrinho esta vazio.</Text>
          <Botao titulo="Voltar" variante="contorno" onPress={() => navigation.goBack()} estilo={{ marginTop: espaco.lg }} />
        </View>
      </View>
    );
  }

  return (
    <View style={estilos.tela}>
      <ScrollView contentContainerStyle={[estilos.rolagem, { paddingBottom: 130 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <View style={estilos.ponto}>
          <Ionicons name="storefront-outline" size={17} color={cores.marcaEscura} />
          <Text style={estilos.pontoTexto}>{carrinho.vendedor?.nome_ponto}</Text>
        </View>

        <Text style={estilos.rotulo}>Dia da retirada</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.dias}>
          {dias.map((d) => {
            const ativo = d === data;
            return (
              <Pressable
                key={d}
                onPress={() => { setData(d); setHorario(null); }}
                style={[estilos.dia, ativo && estilos.diaAtivo]}
              >
                <Text style={[estilos.diaTexto, ativo && estilos.diaTextoAtivo]}>{dataCurta(d)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={estilos.dataExtenso}>{dataExtenso(data)}</Text>

        <Text style={estilos.rotulo}>Horario</Text>
        {horariosValidos.length === 0 ? (
          <Text style={estilos.semHorario}>
            Nao ha mais horarios disponiveis hoje. Escolha outro dia.
          </Text>
        ) : (
          <View style={estilos.horarios}>
            {horariosValidos.map((h) => {
              const ativo = h === horario;
              return (
                <Pressable key={h} onPress={() => setHorario(h)} style={[estilos.horario, ativo && estilos.horarioAtivo]}>
                  <Text style={[estilos.horarioTexto, ativo && estilos.horarioTextoAtivo]}>{h}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <Text style={[estilos.rotulo, { marginTop: espaco.xl }]}>Observacao (opcional)</Text>
        <CampoTexto
          placeholder="Ex.: sem pimenta, embalar separado..."
          value={observacao}
          onChangeText={setObservacao}
          multiline
          numberOfLines={3}
          maxLength={300}
        />

        <View style={estilos.resumo}>
          <Text style={estilos.resumoTitulo}>Seu pedido</Text>
          {carrinho.itens.map(({ produto, quantidade }) => (
            <View key={produto.id} style={estilos.resumoLinha}>
              <Text style={estilos.resumoTexto} numberOfLines={1}>{quantidade} x {produto.nome}</Text>
              <Text style={estilos.resumoValor}>{moeda(Number(produto.preco) * quantidade)}</Text>
            </View>
          ))}
          <View style={estilos.divisor} />
          <View style={estilos.resumoLinha}>
            <Text style={estilos.totalRotulo}>
              {pagamento === 'pix' ? 'Total a pagar por Pix' : 'Total a pagar na retirada'}
            </Text>
            <Text style={estilos.totalValor}>{moeda(carrinho.total)}</Text>
          </View>
        </View>

        <Text style={estilos.secao}>Como voce quer pagar</Text>
        <View style={estilos.formas}>
          {aceitaRetirada ? (
            <Pressable
              onPress={() => setPagamento('retirada')}
              style={[estilos.forma, pagamento === 'retirada' && estilos.formaAtiva]}
            >
              <View style={[estilos.formaIcone, { backgroundColor: '#E3EEFB' }]}>
                <Ionicons name="cash-outline" size={19} color="#1B5FA8" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.formaTitulo}>Pagar na retirada</Text>
                <Text style={estilos.formaTexto}>Voce paga em dinheiro na hora de buscar.</Text>
              </View>
              <Ionicons
                name={pagamento === 'retirada' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={pagamento === 'retirada' ? cores.marca : cores.contornoForte}
              />
            </Pressable>
          ) : null}

          {aceitaPix ? (
            <Pressable
              onPress={() => setPagamento('pix')}
              style={[estilos.forma, pagamento === 'pix' && estilos.formaAtiva]}
            >
              <View style={[estilos.formaIcone, { backgroundColor: '#FDF0D2' }]}>
                <Ionicons name="qr-code-outline" size={19} color="#8A6100" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.formaTitulo}>Pagar agora com Pix</Text>
                <Text style={estilos.formaTexto}>QR Code ou chave, e voce manda o comprovante no chat.</Text>
              </View>
              <Ionicons
                name={pagamento === 'pix' ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={pagamento === 'pix' ? cores.marca : cores.contornoForte}
              />
            </Pressable>
          ) : null}
        </View>

        <View style={estilos.pagamento}>
          <Ionicons name="information-circle-outline" size={16} color={cores.tintaMedia} />
          <Text style={estilos.pagamentoTexto}>
            O RECREAT nao cobra nada pelo app e nao recebe o seu dinheiro. No Pix voce paga direto
            na chave do vendedor; na retirada, em maos.
          </Text>
        </View>
      </ScrollView>

      <View style={[estilos.barra, { paddingBottom: espaco.xl + insets.bottom }]}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.barraRotulo}>{horario ? `${dataCurta(data)} as ${horario}` : 'Escolha o horario'}</Text>
          <Text style={estilos.barraTotal}>{moeda(carrinho.total)}</Text>
        </View>
        <Botao
          titulo="Confirmar agendamento"
          onPress={confirmar}
          carregando={enviando}
          desabilitado={!horario}
          estilo={{ flex: 1.5 }}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  aviso: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espaco.xl },
  rolagem: { padding: espaco.lg, paddingBottom: 130 },
  ponto: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: cores.marcaFraca, borderRadius: raio.md, padding: espaco.md, marginBottom: espaco.lg,
  },
  pontoTexto: { fontSize: 14.5, fontWeight: '700', color: cores.marcaEscura },
  rotulo: { ...tipo.etiqueta, marginBottom: espaco.sm },
  dias: { gap: espaco.sm, paddingBottom: 4 },
  dia: {
    paddingHorizontal: 16, paddingVertical: 11, borderRadius: raio.md,
    backgroundColor: cores.superficie, borderWidth: 1.5, borderColor: cores.contorno,
  },
  diaAtivo: { backgroundColor: cores.marca, borderColor: cores.marca },
  diaTexto: { fontSize: 14, fontWeight: '700', color: cores.tintaMedia },
  diaTextoAtivo: { color: '#fff' },
  dataExtenso: { ...tipo.pequeno, marginTop: 8, marginBottom: espaco.xl },
  horarios: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  horario: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: raio.sm,
    backgroundColor: cores.superficie, borderWidth: 1.5, borderColor: cores.contorno,
  },
  horarioAtivo: { backgroundColor: cores.marca, borderColor: cores.marca },
  horarioTexto: { fontSize: 13.5, fontWeight: '700', color: cores.tintaMedia },
  horarioTextoAtivo: { color: '#fff' },
  semHorario: { ...tipo.corpo, backgroundColor: cores.avisoFraco, padding: espaco.md, borderRadius: raio.md },
  resumo: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, gap: 7, marginTop: espaco.sm,
  },
  resumoTitulo: { ...tipo.etiqueta, marginBottom: 2 },
  resumoLinha: { flexDirection: 'row', justifyContent: 'space-between', gap: espaco.md },
  resumoTexto: { ...tipo.corpo, fontSize: 13.5, flex: 1 },
  resumoValor: { fontSize: 13.5, fontWeight: '600', color: cores.tinta },
  divisor: { height: 1, backgroundColor: cores.contorno, marginVertical: 4 },
  totalRotulo: { ...tipo.subtitulo, fontSize: 14.5, flex: 1 },
  totalValor: { ...tipo.preco, fontSize: 18 },
  secao: { ...tipo.etiqueta, marginTop: espaco.xl, marginBottom: espaco.md },
  formas: { gap: espaco.sm },
  forma: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1.5, borderColor: cores.contorno, padding: espaco.md,
  },
  formaAtiva: { borderColor: cores.marca, backgroundColor: cores.marcaFraca },
  formaIcone: { width: 38, height: 38, borderRadius: raio.md, alignItems: 'center', justifyContent: 'center' },
  formaTitulo: { fontSize: 14.5, fontWeight: '800', color: cores.tinta },
  formaTexto: { ...tipo.pequeno, fontSize: 12, marginTop: 1, lineHeight: 16 },
  pagamento: { flexDirection: 'row', gap: 8, marginTop: espaco.md, paddingHorizontal: 2 },
  pagamentoTexto: { ...tipo.pequeno, flex: 1, lineHeight: 18 },
  barra: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderTopWidth: 1, borderTopColor: cores.contorno,
    padding: espaco.lg, paddingBottom: espaco.xl, ...sombra,
  },
  barraRotulo: { ...tipo.etiqueta, fontSize: 10 },
  barraTotal: { ...tipo.preco, fontSize: 19 },
});
