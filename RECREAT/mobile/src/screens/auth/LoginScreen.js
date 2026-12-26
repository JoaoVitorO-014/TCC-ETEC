import React, { useState } from 'react';
import {
  View, Text, StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, Pressable, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao, CampoTexto } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';
import { API_BASE_URL } from '../../config/api';

export default function LoginScreen({ navigation }) {
  const { entrar } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);

  const validar = () => {
    const e = {};
    if (!email.trim()) e.email = 'Informe o seu e-mail.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'E-mail invalido.';
    if (!senha) e.senha = 'Informe a sua senha.';
    setErros(e);
    return Object.keys(e).length === 0;
  };

  const acessar = async () => {
    if (!validar()) return;
    setEnviando(true);
    try {
      await entrar(email.trim().toLowerCase(), senha);
      // a navegacao troca sozinha quando o usuario fica logado
    } catch (erro) {
      if (erro.erros) setErros(erro.erros);
      Alert.alert('Nao deu para entrar', erro.message);
    } finally {
      setEnviando(false);
    }
  };

  const preencherTeste = (tipoConta) => {
    setEmail(tipoConta === 'cliente' ? 'ana@recreat.com' : 'carla@recreat.com');
    setSenha('123456');
    setErros({});
  };

  return (
    <SafeAreaView style={estilos.tela} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={estilos.rolagem} keyboardShouldPersistTaps="handled">
          <View style={estilos.marca}>
            <View style={estilos.logo}>
              <Ionicons name="fast-food" size={30} color="#fff" />
            </View>
            <Text style={estilos.nomeApp}>RECREAT</Text>
            <Text style={estilos.assinatura}>Agende seu salgado e retire sem fila</Text>
          </View>

          <View style={estilos.formulario}>
            <CampoTexto
              rotulo="E-mail"
              icone="mail-outline"
              placeholder="seunome@email.com"
              value={email}
              onChangeText={(t) => { setEmail(t); setErros((e) => ({ ...e, email: null })); }}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              erro={erros.email}
            />

            <CampoTexto
              rotulo="Senha"
              icone="lock-closed-outline"
              placeholder="Sua senha"
              value={senha}
              onChangeText={(t) => { setSenha(t); setErros((e) => ({ ...e, senha: null })); }}
              senha
              erro={erros.senha}
            />

            <Botao titulo="Entrar" onPress={acessar} carregando={enviando} icone="log-in-outline" />

            <Pressable onPress={() => navigation.navigate('Cadastro')} style={estilos.linkCadastro}>
              <Text style={estilos.linkTexto}>
                Ainda nao tem conta? <Text style={estilos.linkForte}>Criar agora</Text>
              </Text>
            </Pressable>
          </View>

          <View style={estilos.testes}>
            <Text style={estilos.testesTitulo}>Contas de teste</Text>
            <View style={estilos.testesLinha}>
              <Pressable style={estilos.chip} onPress={() => preencherTeste('cliente')}>
                <Ionicons name="person-outline" size={13} color={cores.marcaEscura} />
                <Text style={estilos.chipTexto}>Cliente</Text>
              </Pressable>
              <Pressable style={estilos.chip} onPress={() => preencherTeste('vendedor')}>
                <Ionicons name="storefront-outline" size={13} color={cores.marcaEscura} />
                <Text style={estilos.chipTexto}>Vendedor</Text>
              </Pressable>
            </View>
            <Text style={estilos.servidor} numberOfLines={1}>Servidor: {API_BASE_URL}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { flexGrow: 1, padding: espaco.xl, justifyContent: 'center' },
  marca: { alignItems: 'center', marginBottom: espaco.xxl },
  logo: {
    width: 68, height: 68, borderRadius: 22, backgroundColor: cores.marca,
    alignItems: 'center', justifyContent: 'center', marginBottom: espaco.md,
  },
  nomeApp: { fontSize: 34, fontWeight: '900', color: cores.tinta, letterSpacing: 2 },
  assinatura: { ...tipo.corpo, marginTop: 4, textAlign: 'center' },
  formulario: { marginBottom: espaco.xl },
  linkCadastro: { alignItems: 'center', marginTop: espaco.lg },
  linkTexto: { ...tipo.corpo, fontSize: 14 },
  linkForte: { color: cores.marcaEscura, fontWeight: '800' },
  testes: {
    borderTopWidth: 1, borderTopColor: cores.contorno,
    paddingTop: espaco.lg, alignItems: 'center', gap: espaco.sm,
  },
  testesTitulo: { ...tipo.etiqueta },
  testesLinha: { flexDirection: 'row', gap: espaco.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: cores.marcaFraca, paddingHorizontal: 14, paddingVertical: 8, borderRadius: raio.redondo,
  },
  chipTexto: { fontSize: 13, fontWeight: '700', color: cores.marcaEscura },
  servidor: { ...tipo.pequeno, fontSize: 11, marginTop: 4 },
});
