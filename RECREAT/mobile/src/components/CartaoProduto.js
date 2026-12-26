import React from 'react';
import { View, Text, Image, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ContadorQuantidade from './ContadorQuantidade';
import { cores, espaco, tipo, raio } from '../theme';
import { moeda } from '../utils/formato';

/**
 * Item do cardapio.
 * Se `quantidade` > 0 mostra o contador; senao mostra o botao de adicionar.
 */
export default function CartaoProduto({ produto, quantidade = 0, onAdicionar, onMais, onMenos, onPress, somenteLeitura = false }) {
  const indisponivel = produto.disponivel === false;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [estilos.caixa, pressed && onPress && { opacity: 0.9 }, indisponivel && estilos.apagado]}
    >
      {produto.imagem_url ? (
        <Image source={{ uri: produto.imagem_url }} style={estilos.foto} />
      ) : (
        <View style={[estilos.foto, estilos.fotoVazia]}>
          <Ionicons name="fast-food-outline" size={22} color={cores.contornoForte} />
        </View>
      )}

      <View style={estilos.info}>
        <Text style={estilos.nome} numberOfLines={1}>{produto.nome}</Text>
        {produto.descricao ? (
          <Text style={estilos.descricao} numberOfLines={2}>{produto.descricao}</Text>
        ) : null}

        <View style={estilos.linhaPreco}>
          <Text style={tipo.preco}>{moeda(produto.preco)}</Text>
          {produto.categoria_nome ? <Text style={estilos.categoria}>{produto.categoria_nome}</Text> : null}
        </View>
      </View>

      {somenteLeitura ? null : indisponivel ? (
        <View style={estilos.esgotado}>
          <Text style={estilos.esgotadoTexto}>Esgotado</Text>
        </View>
      ) : quantidade > 0 ? (
        <ContadorQuantidade valor={quantidade} onMais={onMais} onMenos={onMenos} compacto />
      ) : (
        <Pressable onPress={onAdicionar} style={estilos.adicionar} hitSlop={6} accessibilityLabel={`Adicionar ${produto.nome}`}>
          <Ionicons name="add" size={20} color="#fff" />
        </Pressable>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.md, marginBottom: espaco.sm,
  },
  apagado: { opacity: 0.6 },
  foto: { width: 60, height: 60, borderRadius: raio.md, backgroundColor: cores.fundoAlt },
  fotoVazia: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: cores.contorno },
  info: { flex: 1, gap: 2 },
  nome: { ...tipo.subtitulo, fontSize: 15.5 },
  descricao: { ...tipo.pequeno, fontSize: 12.5, lineHeight: 17 },
  linhaPreco: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  categoria: {
    fontSize: 10.5, fontWeight: '700', color: cores.tintaFraca,
    backgroundColor: cores.fundoAlt, paddingHorizontal: 7, paddingVertical: 2, borderRadius: raio.redondo,
  },
  adicionar: {
    width: 34, height: 34, borderRadius: raio.redondo,
    backgroundColor: cores.marca, alignItems: 'center', justifyContent: 'center',
  },
  esgotado: { backgroundColor: cores.fundoAlt, paddingHorizontal: 9, paddingVertical: 5, borderRadius: raio.redondo },
  esgotadoTexto: { fontSize: 11, fontWeight: '800', color: cores.tintaFraca },
});
