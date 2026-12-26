import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Switch, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import { Botao, CampoTexto, SeletorLocalizacao } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';

const TIPOS_CHAVE = [
  { valor: 'cpf', rotulo: 'CPF' },
  { valor: 'telefone', rotulo: 'Telefone' },
  { valor: 'email', rotulo: 'E-mail' },
  { valor: 'aleatoria', rotulo: 'Aleatoria' },
];

/**
 * Qualquer pessoa com conta no RECREAT pode abrir o seu ponto de venda aqui.
 * Depois disso ela continua comprando normalmente e ganha o modo vendedor.
 */
export default function AbrirPontoScreen({ navigation }) {
  const { usuario, atualizarUsuario, trocarModo } = useAuth();
  const [rolar, setRolar] = useState(true); // false enquanto o dedo mexe no mapa

  const [form, setForm] = useState({
    nome_ponto: '',
    descricao: '',
    horario: '',
    referencia: '',
    aceita_retirada: true,
    aceita_pix: false,
    chave_pix: '',
    tipo_chave_pix: 'telefone',
    nome_recebedor: usuario?.nome || '',
    cidade_recebedor: 'IPAUSSU',
  });
  const [local, setLocal] = useState(null);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [buscandoGps, setBuscandoGps] = useState(false);

  const mudar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: null }));
  };

  const usarGps = async () => {
    setBuscandoGps(true);
    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (permissao.status !== 'granted') {
        Alert.alert('Permissao negada', 'Marque o ponto tocando no mapa.');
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
    if (form.nome_ponto.trim().length < 3) e.nome_ponto = 'Escolha um nome para o seu ponto.';
    if (!local) e.local = 'Marque no mapa onde voce fica.';
    if (form.aceita_pix && !form.chave_pix.trim()) e.chave_pix = 'Informe a sua chave Pix.';
    if (form.aceita_pix && !form.nome_recebedor.trim()) e.nome_recebedor = 'Informe o nome da conta.';
    if (!form.aceita_pix && !form.aceita_retirada) e.pagamento = 'Escolha pelo menos uma forma de pagamento.';
    setErros(e);
    if (Object.keys(e).length > 0) {
      if (e.local) Alert.alert('Falta a localizacao', e.local);
      if (e.pagamento) Alert.alert('Formas de pagamento', e.pagamento);
      return;
    }

    setSalvando(true);
    try {
      await api.post('vendedores', {
        nome_ponto: form.nome_ponto.trim(),
        descricao: form.descricao.trim(),
        horario: form.horario.trim(),
        referencia: form.referencia.trim(),
        latitude: local.latitude,
        longitude: local.longitude,
        aceita_retirada: form.aceita_retirada,
        aceita_pix: form.aceita_pix,
        chave_pix: form.chave_pix.trim(),
        tipo_chave_pix: form.tipo_chave_pix,
        nome_recebedor: form.nome_recebedor.trim(),
        cidade_recebedor: form.cidade_recebedor.trim() || 'IPAUSSU',
      });

      await atualizarUsuario();
      await trocarModo('vender');

      Alert.alert(
        'Ponto criado!',
        'Agora cadastre os seus produtos para comecar a receber pedidos. Voce continua podendo comprar de outros vendedores.'
      );
    } catch (erro) {
      if (erro.erros) setErros(erro.erros);
      Alert.alert('Nao deu para abrir o ponto', erro.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ScrollView scrollEnabled={rolar} style={estilos.tela} contentContainerStyle={estilos.rolagem} keyboardShouldPersistTaps="handled">
      <View style={estilos.intro}>
        <Ionicons name="storefront-outline" size={24} color={cores.marcaEscura} />
        <Text style={estilos.introTitulo}>Venda os seus salgados</Text>
        <Text style={estilos.introTexto}>
          Sua conta continua a mesma: voce vai poder comprar e vender pelo mesmo login,
          alternando quando quiser.
        </Text>
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Sobre o seu ponto</Text>
        <CampoTexto
          rotulo="Nome do ponto" icone="storefront-outline" placeholder="Ex.: Salgados da Ana"
          value={form.nome_ponto} onChangeText={(t) => mudar('nome_ponto', t)} erro={erros.nome_ponto}
        />
        <CampoTexto
          rotulo="Descricao" icone="text-outline" placeholder="O que voce vende?"
          value={form.descricao} onChangeText={(t) => mudar('descricao', t)}
          multiline numberOfLines={3} maxLength={400} erro={erros.descricao}
        />
        <CampoTexto
          rotulo="Horario" icone="time-outline" placeholder="Seg a Sex, 09h as 16h"
          value={form.horario} onChangeText={(t) => mudar('horario', t)} erro={erros.horario}
        />
        <CampoTexto
          rotulo="Ponto de referencia" icone="location-outline" placeholder="Ex.: corredor do Bloco A"
          value={form.referencia} onChangeText={(t) => mudar('referencia', t)} erro={erros.referencia}
        />
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Onde voce fica</Text>
        <Text style={estilos.ajuda}>Toque no mapa para marcar o lugar. E assim que os clientes vao te achar.</Text>
        <SeletorLocalizacao
          latitude={local?.latitude}
          longitude={local?.longitude}
          onEscolher={setLocal}
          onGestoMapa={(ativo) => setRolar(!ativo)}
          estilo={estilos.mapa}
        />
        <Botao
          titulo={buscandoGps ? 'Buscando...' : 'Usar minha localizacao atual'}
          variante="contorno" icone="navigate-outline" onPress={usarGps} carregando={buscandoGps} pequeno
        />
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Como voce quer receber</Text>

        <View style={estilos.linhaSwitch}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.switchTitulo}>Dinheiro na retirada</Text>
            <Text style={estilos.switchTexto}>O cliente paga na hora que buscar o pedido.</Text>
          </View>
          <Switch
            value={form.aceita_retirada}
            onValueChange={(v) => mudar('aceita_retirada', v)}
            trackColor={{ false: cores.contorno, true: cores.marcaFraca }}
            thumbColor={form.aceita_retirada ? cores.marca : '#fff'}
          />
        </View>

        <View style={estilos.divisor} />

        <View style={estilos.linhaSwitch}>
          <View style={{ flex: 1 }}>
            <Text style={estilos.switchTitulo}>Pix antecipado</Text>
            <Text style={estilos.switchTexto}>
              O app gera o QR Code com a sua chave. O dinheiro cai direto na sua conta.
            </Text>
          </View>
          <Switch
            value={form.aceita_pix}
            onValueChange={(v) => mudar('aceita_pix', v)}
            trackColor={{ false: cores.contorno, true: cores.marcaFraca }}
            thumbColor={form.aceita_pix ? cores.marca : '#fff'}
          />
        </View>

        {form.aceita_pix ? (
          <View style={estilos.pixArea}>
            <Text style={estilos.rotulo}>Tipo da chave</Text>
            <View style={estilos.chips}>
              {TIPOS_CHAVE.map((t) => {
                const ativo = form.tipo_chave_pix === t.valor;
                return (
                  <Pressable key={t.valor} onPress={() => mudar('tipo_chave_pix', t.valor)} style={[estilos.chip, ativo && estilos.chipAtivo]}>
                    <Text style={[estilos.chipTexto, ativo && estilos.chipTextoAtivo]}>{t.rotulo}</Text>
                  </Pressable>
                );
              })}
            </View>

            <CampoTexto
              rotulo="Sua chave Pix" icone="key-outline" placeholder="Digite a chave"
              value={form.chave_pix} onChangeText={(t) => mudar('chave_pix', t)}
              autoCapitalize="none" erro={erros.chave_pix}
            />
            <CampoTexto
              rotulo="Nome da conta" icone="person-outline" placeholder="Como aparece no seu banco"
              value={form.nome_recebedor} onChangeText={(t) => mudar('nome_recebedor', t)} erro={erros.nome_recebedor}
            />
            <CampoTexto
              rotulo="Cidade" icone="business-outline"
              value={form.cidade_recebedor} onChangeText={(t) => mudar('cidade_recebedor', t)} erro={erros.cidade_recebedor}
            />

            <View style={estilos.aviso}>
              <Ionicons name="shield-checkmark-outline" size={16} color={cores.tintaMedia} />
              <Text style={estilos.avisoTexto}>
                O RECREAT nao recebe nem guarda dinheiro. A chave e sua e o cliente paga direto
                para voce pelo app do banco dele.
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      <Botao titulo="Abrir meu ponto de venda" onPress={salvar} carregando={salvando} icone="checkmark-circle-outline" />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  intro: {
    backgroundColor: cores.marcaFraca, borderRadius: raio.lg,
    padding: espaco.lg, marginBottom: espaco.lg, gap: 5,
  },
  introTitulo: { ...tipo.titulo, fontSize: 19 },
  introTexto: { ...tipo.pequeno, lineHeight: 19 },
  bloco: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md, gap: espaco.sm,
  },
  blocoTitulo: { ...tipo.etiqueta, marginBottom: espaco.sm },
  ajuda: { ...tipo.pequeno, marginBottom: espaco.sm, lineHeight: 18 },
  mapa: { height: 220, borderRadius: raio.md, borderWidth: 1, borderColor: cores.contorno, marginBottom: espaco.sm },
  linhaSwitch: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  switchTitulo: { fontSize: 15, fontWeight: '700', color: cores.tinta },
  switchTexto: { ...tipo.pequeno, fontSize: 12, marginTop: 2, lineHeight: 17 },
  divisor: { height: 1, backgroundColor: cores.contorno, marginVertical: espaco.sm },
  pixArea: { marginTop: espaco.md, gap: espaco.sm },
  rotulo: { ...tipo.etiqueta, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: espaco.md },
  chip: {
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: raio.redondo,
    backgroundColor: cores.fundoAlt, borderWidth: 1.5, borderColor: cores.contorno,
  },
  chipAtivo: { backgroundColor: cores.marca, borderColor: cores.marca },
  chipTexto: { fontSize: 12.5, fontWeight: '700', color: cores.tintaMedia },
  chipTextoAtivo: { color: '#fff' },
  aviso: {
    flexDirection: 'row', gap: espaco.sm, alignItems: 'flex-start',
    backgroundColor: cores.fundoAlt, borderRadius: raio.md, padding: espaco.md,
  },
  avisoTexto: { flex: 1, ...tipo.pequeno, fontSize: 12, lineHeight: 17 },
});
