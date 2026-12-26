import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Cartao from './Cartao';
import Avatar from './Avatar';
import Estrelas from './Estrelas';
import { cores, espaco, tipo, raio } from '../theme';

export default function CartaoVendedor({ vendedor, onPress }) {
  const fechado = vendedor.aceita_pedidos === false;

  return (
    <Cartao onPress={onPress} estilo={estilos.cartao}>
      <View style={estilos.linha}>
        <Avatar nome={vendedor.nome_ponto} uri={vendedor.capa_url || vendedor.foto_url} tamanho={54} />

        <View style={estilos.meio}>
          <Text style={estilos.nome} numberOfLines={1}>{vendedor.nome_ponto}</Text>

          <View style={estilos.notaLinha}>
            <Estrelas nota={vendedor.nota_media} tamanho={13} mostrarNumero total={vendedor.total_avaliacoes} />
          </View>

          {vendedor.referencia ? (
            <View style={estilos.refLinha}>
              <Ionicons name="location-outline" size={12} color={cores.tintaFraca} />
              <Text style={estilos.ref} numberOfLines={1}>{vendedor.referencia}</Text>
            </View>
          ) : null}
        </View>

        <View style={estilos.direita}>
          <View style={[estilos.selo, fechado ? estilos.seloFechado : estilos.seloAberto]}>
            <Text style={[estilos.seloTexto, { color: fechado ? cores.tintaMedia : cores.ok }]}>
              {fechado ? 'Pausado' : 'Aberto'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={cores.contornoForte} />
        </View>
      </View>

      {vendedor.horario ? (
        <View style={estilos.rodape}>
          <Ionicons name="time-outline" size={13} color={cores.tintaFraca} />
          <Text style={estilos.horario} numberOfLines={1}>{vendedor.horario}</Text>
        </View>
      ) : null}
    </Cartao>
  );
}

const estilos = StyleSheet.create({
  cartao: { marginBottom: espaco.md, padding: espaco.md },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  meio: { flex: 1, gap: 3 },
  nome: { ...tipo.subtitulo, fontSize: 16 },
  notaLinha: { flexDirection: 'row', alignItems: 'center' },
  refLinha: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ref: { ...tipo.pequeno, fontSize: 12, flex: 1 },
  direita: { alignItems: 'flex-end', gap: 6 },
  selo: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: raio.redondo },
  seloAberto: { backgroundColor: cores.okFraco },
  seloFechado: { backgroundColor: cores.fundoAlt },
  seloTexto: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.3 },
  rodape: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    marginTop: espaco.md, paddingTop: espaco.sm,
    borderTopWidth: 1, borderTopColor: cores.contorno,
  },
  horario: { ...tipo.pequeno, fontSize: 12 },
});
