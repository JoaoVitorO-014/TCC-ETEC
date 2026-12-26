import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Switch, Pressable, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';

import { Avatar, Botao, CampoTexto, Carregando, Estrelas, SeletorLocalizacao } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';
import { telefoneBr } from '../../utils/formato';

export default function PerfilVendedorScreen({ navigation }) {
  const { usuario, sair, atualizarUsuario, trocarModo } = useAuth();

  const [vendedor, setVendedor] = useState(null);
  const [form, setForm] = useState(null);
  const [local, setLocal] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [erros, setErros] = useState({});
  const [rolar, setRolar] = useState(true); // false enquanto o dedo mexe no mapa

  const carregar = useCallback(async () => {
    try {
      const dados = await api.get('vendedores/meu');
      const v = dados.vendedor;
      setVendedor(v);
      setForm({
        nome_ponto: v.nome_ponto || '',
        descricao: v.descricao || '',
        horario: v.horario || '',
        referencia: v.referencia || '',
        aceita_pedidos: !!v.aceita_pedidos,
        nome: usuario?.nome || '',
        telefone: usuario?.telefone || '',
      });
      setLocal(v.latitude && v.longitude ? { latitude: v.latitude, longitude: v.longitude } : null);
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [usuario]);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const mudar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: null }));
  };

  const usarGps = async () => {
    setBuscandoGps(true);
    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (permissao.status !== 'granted') {
        Alert.alert('Permissao negada', 'Libere o acesso a localizacao ou marque o ponto tocando no mapa.');
        return;
      }
      const posicao = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLocal({ latitude: posicao.coords.latitude, longitude: posicao.coords.longitude });
    } catch (e) {
      Alert.alert('Nao deu para pegar a localizacao', 'Marque o ponto tocando no mapa.');
    } finally {
      setBuscandoGps(false);
    }
  };

  const salvar = async () => {
    const e = {};
    if (form.nome_ponto.trim().length < 3) e.nome_ponto = 'Informe o nome do ponto de venda.';
    if (form.nome.trim().length < 3) e.nome = 'Informe o seu nome.';
    setErros(e);
    if (Object.keys(e).length > 0) return;

    setSalvando(true);
    try {
      await api.put('vendedores/meu', {
        nome_ponto: form.nome_ponto.trim(),
        descricao: form.descricao.trim(),
        horario: form.horario.trim(),
        referencia: form.referencia.trim(),
        aceita_pedidos: form.aceita_pedidos,
        latitude: local?.latitude ?? '',
        longitude: local?.longitude ?? '',
      });

      await api.put('usuarios/perfil', {
        nome: form.nome.trim(),
        telefone: form.telefone.trim(),
      });

      await atualizarUsuario();
      await carregar();
      Alert.alert('Tudo salvo', 'As informacoes do seu ponto foram atualizadas.');
    } catch (erro) {
      if (erro.erros) setErros(erro.erros);
      Alert.alert('Nao deu para salvar', erro.message);
    } finally {
      setSalvando(false);
    }
  };

  if (carregando || !form) {
    return (
      <SafeAreaView style={estilos.tela} edges={['top']}>
        <Carregando texto="Carregando o seu ponto..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <ScrollView
        scrollEnabled={rolar}
        contentContainerStyle={estilos.rolagem}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={atualizando} onRefresh={() => { setAtualizando(true); carregar(); }} tintColor={cores.marca} />}
      >
        <View style={estilos.topo}>
          <Avatar nome={vendedor?.nome_ponto} uri={vendedor?.capa_url || vendedor?.foto_url} tamanho={72} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={estilos.nome}>{vendedor?.nome_ponto}</Text>
            <Estrelas nota={vendedor?.nota_media} tamanho={13} mostrarNumero total={vendedor?.total_avaliacoes} />
            <Text style={estilos.email}>{usuario?.email}</Text>
          </View>
        </View>

        <View style={estilos.bloco}>
          <View style={estilos.linhaSwitch}>
            <View style={{ flex: 1 }}>
              <Text style={estilos.switchTitulo}>Aceitar novos pedidos</Text>
              <Text style={estilos.switchTexto}>
                Desligue quando acabar o estoque. Seu ponto continua no mapa, mas ninguem consegue agendar.
              </Text>
            </View>
            <Switch
              value={form.aceita_pedidos}
              onValueChange={(v) => mudar('aceita_pedidos', v)}
              trackColor={{ false: cores.contorno, true: cores.marcaFraca }}
              thumbColor={form.aceita_pedidos ? cores.marca : '#fff'}
            />
          </View>
        </View>

        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Dados do ponto</Text>
          <CampoTexto
            rotulo="Nome do ponto" icone="storefront-outline"
            value={form.nome_ponto} onChangeText={(t) => mudar('nome_ponto', t)} erro={erros.nome_ponto}
          />
          <CampoTexto
            rotulo="Descricao" icone="text-outline" placeholder="O que voce vende?"
            value={form.descricao} onChangeText={(t) => mudar('descricao', t)}
            multiline numberOfLines={3} maxLength={400} erro={erros.descricao}
          />
          <CampoTexto
            rotulo="Horario de funcionamento" icone="time-outline" placeholder="Seg a Sex, 09h as 16h"
            value={form.horario} onChangeText={(t) => mudar('horario', t)} erro={erros.horario}
          />
          <CampoTexto
            rotulo="Ponto de referencia" icone="location-outline" placeholder="Ex.: corredor do Bloco A"
            value={form.referencia} onChangeText={(t) => mudar('referencia', t)} erro={erros.referencia}
          />
        </View>

        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Localizacao no mapa</Text>
          <Text style={estilos.ajuda}>
            Toque no mapa para marcar onde voce fica. Sem isso o seu ponto nao aparece para os clientes no mapa.
          </Text>

          <SeletorLocalizacao
            latitude={local?.latitude}
            longitude={local?.longitude}
            onEscolher={setLocal}
            onGestoMapa={(ativo) => setRolar(!ativo)}
            estilo={estilos.mapa}
          />

          <View style={estilos.linhaLocal}>
            <Ionicons name="pin-outline" size={15} color={cores.tintaFraca} />
            <Text style={estilos.localTexto}>
              {local
                ? `${Number(local.latitude).toFixed(5)}, ${Number(local.longitude).toFixed(5)}`
                : 'Nenhum ponto marcado'}
            </Text>
          </View>

          <Botao
            titulo={buscandoGps ? 'Buscando...' : 'Usar minha localizacao atual'}
            variante="contorno"
            icone="navigate-outline"
            onPress={usarGps}
            carregando={buscandoGps}
            pequeno
          />
        </View>

        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Seus dados</Text>
          <CampoTexto
            rotulo="Nome" icone="person-outline"
            value={form.nome} onChangeText={(t) => mudar('nome', t)} erro={erros.nome}
          />
          <CampoTexto
            rotulo="Telefone" icone="call-outline" keyboardType="phone-pad"
            value={form.telefone} onChangeText={(t) => mudar('telefone', telefoneBr(t))} erro={erros.telefone}
          />
        </View>

        <Botao titulo="Salvar alteracoes" onPress={salvar} carregando={salvando} icone="save-outline" />

        <View style={[estilos.bloco, { marginTop: espaco.lg }]}>
          <Text style={estilos.blocoTitulo}>Atalhos</Text>
          <Opcao icone="star-outline" texto="Minhas avaliacoes" onPress={() => navigation.navigate('Avaliacoes')} />
          <Opcao icone="calendar-outline" texto="Agenda de retiradas" onPress={() => navigation.navigate('Agenda')} />
          <Opcao icone="settings-outline" texto="Configuracoes" onPress={() => navigation.navigate('Configuracoes')} />
        </View>

        {/* Conta unica: o vendedor tambem compra */}
        <View style={estilos.bloco}>
          <Text style={estilos.blocoTitulo}>Comprar de outros pontos</Text>
          <Text style={estilos.trocaTexto}>
            A mesma conta serve para comprar. Voce nao perde nada do seu ponto ao trocar.
          </Text>
          <Botao
            titulo="Ir para o modo comprador"
            variante="contorno"
            icone="bag-handle-outline"
            onPress={() => trocarModo('comprar')}
          />
        </View>

        <Botao
          titulo="Sair da conta"
          variante="perigo"
          icone="log-out-outline"
          onPress={() =>
            Alert.alert('Sair da conta', 'Voce vai precisar entrar de novo depois.', [
              { text: 'Ficar', style: 'cancel' },
              { text: 'Sair', style: 'destructive', onPress: sair },
            ])
          }
        />
      </ScrollView>
    </SafeAreaView>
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
  topo: { flexDirection: 'row', alignItems: 'center', gap: espaco.lg, marginBottom: espaco.lg, paddingTop: espaco.sm },
  nome: { ...tipo.titulo, fontSize: 21 },
  email: { ...tipo.pequeno },
  trocaTexto: { ...tipo.pequeno, lineHeight: 19, marginBottom: espaco.md },
  bloco: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md, gap: espaco.sm,
  },
  blocoTitulo: { ...tipo.etiqueta, marginBottom: espaco.sm },
  ajuda: { ...tipo.pequeno, marginBottom: espaco.sm, lineHeight: 18 },
  mapa: { height: 230, borderRadius: raio.md, borderWidth: 1, borderColor: cores.contorno },
  linhaLocal: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: espaco.sm },
  localTexto: { ...tipo.pequeno, fontSize: 12.5 },
  linhaSwitch: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  switchTitulo: { fontSize: 15, fontWeight: '700', color: cores.tinta },
  switchTexto: { ...tipo.pequeno, fontSize: 12, marginTop: 2, lineHeight: 17 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, paddingVertical: 5 },
  opcaoTexto: { flex: 1, fontSize: 15, color: cores.tinta, fontWeight: '600' },
});
