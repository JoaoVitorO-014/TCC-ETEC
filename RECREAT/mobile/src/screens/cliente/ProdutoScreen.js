import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Botao, ContadorQuantidade } from '../../components';
import { useCart } from '../../context/CartContext';
import { cores, espaco, tipo, sombra } from '../../theme';
import { moeda } from '../../utils/formato';

export default function ProdutoScreen({ route, navigation }) {
  const { produto, vendedor } = route.params;
  const carrinho = useCart();
  const insets = useSafeAreaInsets(); // altura da barra do sistema do Android
  const [quantidade, setQuantidade] = useState(1);

  const adicionar = () => {
    if (vendedor.aceita_pedidos === false) {
      Alert.alert('Ponto pausado', 'Este vendedor nao esta aceitando pedidos agora.');
      return;
    }
    const trocou = carrinho.adicionar(produto, vendedor, quantidade);
    if (trocou) {
      Alert.alert('Carrinho reiniciado', 'Voce so pode pedir de um ponto de venda por vez.');
    }
    navigation.goBack();
  };

  return (
    <View style={estilos.tela}>
      <ScrollView contentContainerStyle={[estilos.rolagem, { paddingBottom: 120 + insets.bottom }]}>
        {produto.imagem_url ? (
          <Image source={{ uri: produto.imagem_url }} style={estilos.foto} />
        ) : (
          <View style={[estilos.foto, estilos.fotoVazia]}>
            <Ionicons name="fast-food-outline" size={54} color={cores.contornoForte} />
          </View>
        )}

        <View style={estilos.conteudo}>
          {produto.categoria_nome ? <Text style={estilos.categoria}>{produto.categoria_nome}</Text> : null}
          <Text style={estilos.nome}>{produto.nome}</Text>
          <Text style={estilos.preco}>{moeda(produto.preco)}</Text>

          {produto.descricao ? <Text style={estilos.descricao}>{produto.descricao}</Text> : null}

          <View style={estilos.vendido}>
            <Ionicons name="storefront-outline" size={15} color={cores.tintaFraca} />
            <Text style={estilos.vendidoTexto}>Vendido por {vendedor.nome_ponto}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[estilos.barra, { paddingBottom: espaco.xl + insets.bottom }]}>
        <ContadorQuantidade
          valor={quantidade}
          onMais={() => setQuantidade((q) => Math.min(q + 1, 50))}
          onMenos={() => setQuantidade((q) => Math.max(q - 1, 1))}
        />
        <Botao
          titulo={`Adicionar - ${moeda(Number(produto.preco) * quantidade)}`}
          onPress={adicionar}
          estilo={{ flex: 1 }}
          desabilitado={produto.disponivel === false}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { paddingBottom: 120 },
  foto: { width: '100%', height: 240, backgroundColor: cores.fundoAlt },
  fotoVazia: { alignItems: 'center', justifyContent: 'center' },
  conteudo: { padding: espaco.xl, gap: 6 },
  categoria: { ...tipo.etiqueta },
  nome: { ...tipo.titulo },
  preco: { ...tipo.preco, fontSize: 24, marginBottom: espaco.sm },
  descricao: { ...tipo.corpo },
  vendido: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: espaco.lg },
  vendidoTexto: { ...tipo.pequeno },
  barra: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderTopWidth: 1, borderTopColor: cores.contorno,
    padding: espaco.lg, paddingBottom: espaco.xl, ...sombra,
  },
});
