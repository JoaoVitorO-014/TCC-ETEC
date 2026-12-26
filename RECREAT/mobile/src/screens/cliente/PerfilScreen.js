import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';

import { Avatar, Botao, CampoTexto, Carregando } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';
import { telefoneBr, dataHoraBr } from '../../utils/formato';

export default function PerfilScreen({ navigation }) {
  const { usuario, sair, atualizarUsuario, temPonto, trocarModo } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [estatisticas, setEstatisticas] = useState(null);
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState({ nome: '', telefone: '' });
  const [salvando, setSalvando] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const dados = await api.get('usuarios/perfil');
      setPerfil(dados.usuario);
      setEstatisticas(dados.estatisticas);
      setForm({ nome: dados.usuario.nome, telefone: dados.usuario.telefone || '' });
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const salvar = async () => {
    if (form.nome.trim().length < 3) {
      Alert.alert('Nome muito curto', 'Informe o seu nome completo.');
      return;
    }
    setSalvando(true);
    try {
      const dados = await api.put('usuarios/perfil', {
        nome: form.nome.trim(),
        telefone: form.telefone.trim(),
      });
      setPerfil(dados.usuario);
      await atualizarUsuario();
      setEditando(false);
    } catch (e) {
      Alert.alert('Nao deu para salvar', e.message);
    } finally {
      setSalvando(false);
    }
  };

  const trocarFoto = async () => {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      Alert.alert('Permissao necessaria', 'Libere o acesso as fotos para trocar a imagem do perfil.');
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,   // a imagem viaja como texto no JSON (mais confiavel que multipart)
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (resultado.canceled) return;

    try {
      const envio = await api.enviarImagem('uploads/perfil', resultado.assets[0]);
      await api.put('usuarios/perfil', {
        nome: perfil.nome,
        telefone: perfil.telefone || '',
        foto: envio.caminho,
      });
      await carregar();
      await atualizarUsuario();
    } catch (e) {
      Alert.alert('Nao deu para enviar a foto', e.message);
    }
  };

  const confirmarSaida = () => {
    Alert.alert('Sair da conta', 'Voce vai precisar entrar de novo depois.', [
      { text: 'Ficar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: sair },
    ]);
  };

  if (carregando) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Carregando texto="Carregando perfil..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <ScrollView
        contentContainerStyle={estilos.rolagem}
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />}
      >
        <View style={estilos.topo}>
          <Pressable onPress={trocarFoto}>
            <Avatar nome={perfil?.nome} uri={perfil?.foto_url} tamanho={82} />
            <View style={estilos.camera}>
              <Ionicons name="camera" size={13} color="#fff" />
            </View>
          </Pressable>

          <Text style={estilos.nome}>{perfil?.nome}</Text>
          <Text style={estilos.email}>{perfil?.email}</Text>
          <View style={estilos.selo}>
            <Ionicons name="person-outline" size={12} color={cores.marcaEscura} />
            <Text style={estilos.seloTexto}>Cliente</Text>
          </View>
        </View>

        {estatisticas ? (
          <View style={estilos.numeros}>
            <Numero valor={estatisticas.total_pedidos} rotulo="Pedidos" />
            <View style={estilos.separador} />
            <Numero valor={estatisticas.concluidos} rotulo="Retirados" />
          </View>
        ) : null}

        {editando ? (
          <View style={estilos.bloco}>
            <Text style={estilos.blocoTitulo}>Editar perfil</Text>
            <CampoTexto
              rotulo="Nome" icone="person-outline"
              value={form.nome} onChangeText={(t) => setForm((f) => ({ ...f, nome: t }))}
            />
            <CampoTexto
              rotulo="Telefone" icone="call-outline" keyboardType="phone-pad"
              value={form.telefone} onChangeText={(t) => setForm((f) => ({ ...f, telefone: telefoneBr(t) }))}
            />
            <View style={{ flexDirection: 'row', gap: espaco.sm }}>
              <Botao titulo="Cancelar" variante="contorno" onPress={() => setEditando(false)} estilo={{ flex: 1 }} />
              <Botao titulo="Salvar" onPress={salvar} carregando={salvando} estilo={{ flex: 1 }} />
            </View>
          </View>
        ) : (
          <View style={estilos.bloco}>
            <Text style={estilos.blocoTitulo}>Meus dados</Text>
            <Item icone="call-outline" titulo="Telefone" valor={perfil?.telefone || 'Nao informado'} />
            <Item icone="calendar-outline" titulo="Cliente desde" valor={dataHoraBr(perfil?.criado_em)} />
            <Botao titulo="Editar perfil" variante="suave" icone="create-outline" onPress={() => setEditando(true)} />
          </View>
        )}

        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Atalhos</Text>
          <Opcao icone="receipt-outline" texto="Meus pedidos" onPress={() => navigation.navigate('Pedidos')} />
          <Opcao icone="map-outline" texto="Mapa dos pontos" onPress={() => navigation.navigate('Mapa')} />
          <Opcao icone="settings-outline" texto="Configuracoes" onPress={() => navigation.navigate('Configuracoes')} />
        </View>

        {/* Conta unica: a mesma conta compra e vende */}
        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Vender no RECREAT</Text>
          {temPonto ? (
            <>
              <Text style={estilos.vendaTexto}>
                Voce ja tem um ponto de venda. Troque de modo quando quiser, sem sair da conta.
              </Text>
              <Botao
                titulo="Ir para o modo vendedor"
                icone="storefront-outline"
                onPress={() => trocarModo('vender')}
              />
            </>
          ) : (
            <>
              <Text style={estilos.vendaTexto}>
                Tambem quer vender os seus salgados? Abra o seu ponto na mesma conta e continue
                comprando normalmente.
              </Text>
              <Botao
                titulo="Abrir meu ponto de venda"
                icone="add-circle-outline"
                onPress={() => navigation.navigate('AbrirPonto')}
              />
            </>
          )}
        </View>

        <Botao titulo="Sair da conta" variante="perigo" icone="log-out-outline" onPress={confirmarSaida} />

        <Text style={estilos.versao}>RECREAT - TCC Etec Ipaussu - versao 1.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Numero({ valor, rotulo }) {
  return (
    <View style={estilos.numero}>
      <Text style={estilos.numeroValor}>{valor}</Text>
      <Text style={estilos.numeroRotulo}>{rotulo}</Text>
    </View>
  );
}

function Item({ icone, titulo, valor }) {
  return (
    <View style={estilos.item}>
      <Ionicons name={icone} size={16} color={cores.tintaFraca} />
      <Text style={estilos.itemTitulo}>{titulo}</Text>
      <Text style={estilos.itemValor} numberOfLines={1}>{valor}</Text>
    </View>
  );
}

function Opcao({ icone, texto, onPress }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [estilos.opcao, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icone} size={18} color={cores.marcaEscura} />
      <Text style={estilos.opcaoTexto}>{texto}</Text>
      <Ionicons name="chevron-forward" size={17} color={cores.contornoForte} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  topo: { alignItems: 'center', marginBottom: espaco.lg, paddingTop: espaco.sm },
  camera: {
    position: 'absolute', right: -2, bottom: -2,
    width: 26, height: 26, borderRadius: 13, backgroundColor: cores.marca,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: cores.fundo,
  },
  nome: { ...tipo.titulo, fontSize: 21, marginTop: espaco.md },
  email: { ...tipo.pequeno },
  selo: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8,
    backgroundColor: cores.marcaFraca, paddingHorizontal: 11, paddingVertical: 5, borderRadius: raio.redondo,
  },
  seloTexto: { fontSize: 11.5, fontWeight: '800', color: cores.marcaEscura },
  numeros: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    paddingVertical: espaco.lg, marginBottom: espaco.md,
  },
  numero: { flex: 1, alignItems: 'center' },
  numeroValor: { fontSize: 22, fontWeight: '800', color: cores.tinta },
  numeroRotulo: { ...tipo.etiqueta, fontSize: 10 },
  separador: { width: 1, height: 30, backgroundColor: cores.contorno },
  vendaTexto: { ...tipo.pequeno, lineHeight: 19, marginBottom: espaco.md },
  bloco: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md, gap: espaco.md,
  },
  blocoTitulo: { ...tipo.etiqueta },
  item: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemTitulo: { fontSize: 13.5, color: cores.tintaFraca, width: 100 },
  itemValor: { flex: 1, fontSize: 13.5, color: cores.tinta, fontWeight: '600' },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, paddingVertical: 4 },
  opcaoTexto: { flex: 1, fontSize: 15, color: cores.tinta, fontWeight: '600' },
  versao: { ...tipo.pequeno, fontSize: 11.5, textAlign: 'center', marginTop: espaco.lg },
});
