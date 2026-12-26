import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao, ContadorQuantidade, EstadoVazio } from '../../components';
import { useCart } from '../../context/CartContext';
import { cores, espaco, tipo, raio, sombra } from '../../theme';
import { moeda } from '../../utils/formato';

export default function CarrinhoScreen({ navigation }) {
  const carrinho = useCart();

  const limpar = () => {
    Alert.alert('Esvaziar carrinho', 'Quer mesmo remover todos os itens?', [
      { text: 'Nao', style: 'cancel' },
      { text: 'Esvaziar', style: 'destructive', onPress: carrinho.limpar },
    ]);
  };

  if (carrinho.vazio) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Text style={estilos.titulo}>Carrinho</Text>
        <EstadoVazio
          icone="bag-outline"
          titulo="Seu carrinho esta vazio"
          descricao="Escolha um ponto de venda e monte o seu pedido."
          acao="Ver pontos de venda"
          onAcao={() => navigation.navigate('Inicio')}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <View style={estilos.cabecalho}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo}>Carrinho</Text>
          <Text style={estilos.subtitulo}>{carrinho.vendedor?.nome_ponto}</Text>
        </View>
        <Pressable onPress={limpar} hitSlop={8} style={estilos.limpar}>
          <Ionicons name="trash-outline" size={17} color={cores.erro} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={estilos.rolagem}>
        {carrinho.itens.map(({ produto, quantidade }) => (
          <View key={produto.id} style={estilos.item}>
            {produto.imagem_url ? (
              <Image source={{ uri: produto.imagem_url }} style={estilos.foto} />
            ) : (
              <View style={[estilos.foto, estilos.fotoVazia]}>
                <Ionicons name="fast-food-outline" size={20} color={cores.contornoForte} />
              </View>
            )}

            <View style={{ flex: 1, gap: 2 }}>
              <Text style={estilos.nome} numberOfLines={1}>{produto.nome}</Text>
              <Text style={estilos.unitario}>{moeda(produto.preco)} cada</Text>
              <Text style={estilos.subtotal}>{moeda(Number(produto.preco) * quantidade)}</Text>
            </View>

            <ContadorQuantidade
              valor={quantidade}
              onMais={() => carrinho.definirQuantidade(produto.id, quantidade + 1)}
              onMenos={() => carrinho.definirQuantidade(produto.id, quantidade - 1)}
              compacto
            />
          </View>
        ))}

        <View style={estilos.resumo}>
          <Text style={estilos.resumoTitulo}>Resumo</Text>
          {carrinho.itens.map(({ produto, quantidade }) => (
            <View key={produto.id} style={estilos.resumoLinha}>
              <Text style={estilos.resumoTexto} numberOfLines={1}>
                {quantidade} x {produto.nome}
              </Text>
              <Text style={estilos.resumoValor}>{moeda(Number(produto.preco) * quantidade)}</Text>
            </View>
          ))}
          <View style={estilos.divisor} />
          <View style={estilos.resumoLinha}>
            <Text style={estilos.totalRotulo}>Total</Text>
            <Text style={estilos.totalValor}>{moeda(carrinho.total)}</Text>
          </View>
        </View>

        <View style={estilos.pagamento}>
          <Ionicons name="wallet-outline" size={17} color={cores.marcaEscura} />
          <Text style={estilos.pagamentoTexto}>
            Pagamento: voce escolhe na proxima etapa entre Pix e pagar na retirada, conforme o que o vendedor aceita.
          </Text>
        </View>
      </ScrollView>

      <View style={estilos.barra}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.barraRotulo}>Total</Text>
          <Text style={estilos.barraTotal}>{moeda(carrinho.total)}</Text>
        </View>
        <Botao
          titulo="Escolher horario"
          icone="calendar-outline"
          onPress={() => navigation.navigate('Agendamento', {
            aceitaPix: carrinho.vendedor?.aceita_pix,
            aceitaRetirada: carrinho.vendedor?.aceita_retirada,
          })}
          estilo={{ flex: 1.3 }}
        />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: espaco.lg, paddingTop: espaco.sm },
  titulo: { ...tipo.titulo, fontSize: 24, paddingHorizontal: 0 },
  subtitulo: { ...tipo.pequeno },
  limpar: {
    width: 38, height: 38, borderRadius: raio.redondo, backgroundColor: cores.erroFraco,
    alignItems: 'center', justifyContent: 'center',
  },
  rolagem: { padding: espaco.lg, paddingBottom: 130 },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1, borderColor: cores.contorno, padding: espaco.md, marginBottom: espaco.sm,
  },
  foto: { width: 52, height: 52, borderRadius: raio.md, backgroundColor: cores.fundoAlt },
  fotoVazia: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: cores.contorno },
  nome: { ...tipo.subtitulo, fontSize: 15 },
  unitario: { ...tipo.pequeno, fontSize: 12 },
  subtotal: { ...tipo.preco, fontSize: 15 },
  resumo: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginTop: espaco.md, gap: 7,
  },
  resumoTitulo: { ...tipo.etiqueta, marginBottom: 2 },
  resumoLinha: { flexDirection: 'row', justifyContent: 'space-between', gap: espaco.md },
  resumoTexto: { ...tipo.corpo, fontSize: 13.5, flex: 1 },
  resumoValor: { fontSize: 13.5, color: cores.tinta, fontWeight: '600' },
  divisor: { height: 1, backgroundColor: cores.contorno, marginVertical: 4 },
  totalRotulo: { ...tipo.subtitulo, fontSize: 16 },
  totalValor: { ...tipo.preco, fontSize: 18 },
  pagamento: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: cores.marcaFraca, borderRadius: raio.md, padding: espaco.md, marginTop: espaco.md,
  },
  pagamentoTexto: { fontSize: 13, color: cores.marcaEscura, fontWeight: '600', flex: 1 },
  barra: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderTopWidth: 1, borderTopColor: cores.contorno,
    padding: espaco.lg, ...sombra,
  },
  barraRotulo: { ...tipo.etiqueta, fontSize: 10 },
  barraTotal: { ...tipo.preco, fontSize: 20 },
});
