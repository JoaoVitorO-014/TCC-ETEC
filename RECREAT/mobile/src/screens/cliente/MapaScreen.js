import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { MapaVendedores, Carregando, EstadoVazio } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio, sombra } from '../../theme';

export default function MapaScreen({ navigation }) {
  const [pontos, setPontos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const dados = await api.get('vendedores/mapa');
      setPontos(dados.pontos || []);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  if (carregando) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Carregando texto="Carregando o mapa..." />
      </SafeAreaView>
    );
  }

  if (erro) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <EstadoVazio
          icone="cloud-offline-outline"
          titulo="Nao foi possivel carregar o mapa"
          descricao={erro}
          acao="Tentar de novo"
          onAcao={() => { setCarregando(true); carregar(); }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <View style={estilos.cabecalho}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.titulo}>Mapa dos pontos</Text>
          <Text style={estilos.subtitulo}>
            {pontos.length} {pontos.length === 1 ? 'ponto no mapa' : 'pontos no mapa'} - toque em um marcador
          </Text>
        </View>
        <Pressable onPress={carregar} style={estilos.botaoAtualizar} hitSlop={8}>
          <Ionicons name="refresh" size={18} color={cores.marcaEscura} />
        </Pressable>
      </View>

      <View style={estilos.caixaMapa}>
        <MapaVendedores
          pontos={pontos}
          onSelecionar={(id) => navigation.navigate('VendedorPerfil', { id })}
        />
      </View>

      {pontos.length === 0 ? (
        <View style={estilos.avisoVazio}>
          <Ionicons name="information-circle-outline" size={16} color={cores.tintaMedia} />
          <Text style={estilos.avisoTexto}>
            Nenhum vendedor marcou a localizacao ainda.
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    paddingHorizontal: espaco.lg, paddingTop: espaco.sm, paddingBottom: espaco.md,
  },
  titulo: { ...tipo.titulo, fontSize: 24 },
  subtitulo: { ...tipo.pequeno },
  botaoAtualizar: {
    width: 38, height: 38, borderRadius: raio.redondo, backgroundColor: cores.marcaFraca,
    alignItems: 'center', justifyContent: 'center',
  },
  caixaMapa: {
    flex: 1, marginHorizontal: espaco.lg, marginBottom: espaco.lg,
    borderRadius: raio.lg, overflow: 'hidden',
    borderWidth: 1, borderColor: cores.contorno, ...sombra,
  },
  avisoVazio: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: espaco.lg, paddingBottom: espaco.lg,
  },
  avisoTexto: { ...tipo.pequeno, flex: 1 },
});
