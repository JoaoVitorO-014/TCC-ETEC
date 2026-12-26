import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, KeyboardAvoidingView,
  Platform, Pressable, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Botao, CampoTexto, SeletorLocalizacao } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { cores, espaco, tipo, raio } from '../../theme';
import { telefoneBr } from '../../utils/formato';

export default function CadastroScreen({ navigation }) {
  const { cadastrar } = useAuth();

  const [tipoConta, setTipoConta] = useState('cliente');
  const [form, setForm] = useState({
    nome: '', email: '', telefone: '', senha: '', confirmar_senha: '',
    nome_ponto: '', descricao: '', horario: '', referencia: '',
  });
  const [local, setLocal] = useState(null);
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [rolar, setRolar] = useState(true); // false enquanto o dedo mexe no mapa

  const mudar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: null }));
  };

  const validar = () => {
    const e = {};
    if (form.nome.trim().length < 3) e.nome = 'Informe o seu nome completo.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'E-mail invalido.';
    if (form.senha.length < 6) e.senha = 'A senha precisa ter pelo menos 6 caracteres.';
    if (form.senha !== form.confirmar_senha) e.confirmar_senha = 'As senhas nao sao iguais.';
    if (tipoConta === 'vendedor' && form.nome_ponto.trim().length < 3) {
      e.nome_ponto = 'De um nome ao seu ponto de venda.';
    }
    setErros(e);
    return Object.keys(e).length === 0;
  };

  const criarConta = async () => {
    if (!validar()) return;
    setEnviando(true);
    try {
      await cadastrar({
        nome: form.nome.trim(),
        email: form.email.trim().toLowerCase(),
        telefone: form.telefone.trim(),
        senha: form.senha,
        confirmar_senha: form.confirmar_senha,
        tipo_conta: tipoConta,
        ...(tipoConta === 'vendedor'
          ? {
              nome_ponto: form.nome_ponto.trim(),
              descricao: form.descricao.trim(),
              horario: form.horario.trim(),
              referencia: form.referencia.trim(),
              latitude: local?.latitude ?? null,
              longitude: local?.longitude ?? null,
            }
          : {}),
      });
    } catch (erro) {
      if (erro.erros) setErros(erro.erros);
      Alert.alert('Nao deu para criar a conta', erro.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView scrollEnabled={rolar} contentContainerStyle={estilos.rolagem} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => navigation.goBack()} style={estilos.voltar} hitSlop={10}>
            <Ionicons name="arrow-back" size={22} color={cores.tinta} />
          </Pressable>

          <Text style={estilos.titulo}>Criar conta</Text>
          <Text style={estilos.subtitulo}>Leva menos de um minuto.</Text>

          <Text style={estilos.rotuloSecao}>Como voce vai usar o app</Text>
          <View style={estilos.seletor}>
            {[
              { valor: 'cliente', rotulo: 'Comprar', icone: 'bag-handle-outline' },
              { valor: 'vendedor', rotulo: 'Vender', icone: 'storefront-outline' },
            ].map((op) => {
              const ativo = tipoConta === op.valor;
              return (
                <Pressable
                  key={op.valor}
                  onPress={() => setTipoConta(op.valor)}
                  style={[estilos.opcao, ativo && estilos.opcaoAtiva]}
                >
                  <Ionicons name={op.icone} size={20} color={ativo ? cores.marcaEscura : cores.tintaFraca} />
                  <Text style={[estilos.opcaoTexto, ativo && estilos.opcaoTextoAtivo]}>{op.rotulo}</Text>
                </Pressable>
              );
            })}
          </View>

          <CampoTexto
            rotulo="Nome completo" icone="person-outline" placeholder="Seu nome"
            value={form.nome} onChangeText={(t) => mudar('nome', t)} erro={erros.nome}
          />
          <CampoTexto
            rotulo="E-mail" icone="mail-outline" placeholder="seunome@email.com"
            value={form.email} onChangeText={(t) => mudar('email', t)}
            autoCapitalize="none" keyboardType="email-address" erro={erros.email}
          />
          <CampoTexto
            rotulo="Telefone" icone="call-outline" placeholder="(14) 99999-9999"
            value={form.telefone} onChangeText={(t) => mudar('telefone', telefoneBr(t))}
            keyboardType="phone-pad" erro={erros.telefone}
          />
          <CampoTexto
            rotulo="Senha" icone="lock-closed-outline" placeholder="Pelo menos 6 caracteres"
            value={form.senha} onChangeText={(t) => mudar('senha', t)} senha erro={erros.senha}
          />
          <CampoTexto
            rotulo="Confirmar senha" icone="lock-closed-outline" placeholder="Repita a senha"
            value={form.confirmar_senha} onChangeText={(t) => mudar('confirmar_senha', t)}
            senha erro={erros.confirmar_senha}
          />

          {tipoConta === 'vendedor' ? (
            <>
              <Text style={estilos.rotuloSecao}>Seu ponto de venda</Text>

              <CampoTexto
                rotulo="Nome do ponto" icone="storefront-outline" placeholder="Ex.: Salgados da Ana"
                value={form.nome_ponto} onChangeText={(t) => mudar('nome_ponto', t)} erro={erros.nome_ponto}
              />
              <CampoTexto
                rotulo="Descricao" icone="text-outline" placeholder="O que voce vende?"
                value={form.descricao} onChangeText={(t) => mudar('descricao', t)}
                multiline numberOfLines={3} erro={erros.descricao}
              />
              <CampoTexto
                rotulo="Horario de funcionamento" icone="time-outline" placeholder="Seg a Sex, 09h as 16h"
                value={form.horario} onChangeText={(t) => mudar('horario', t)} erro={erros.horario}
              />
              <CampoTexto
                rotulo="Ponto de referencia" icone="location-outline" placeholder="Ex.: corredor do Bloco A"
                value={form.referencia} onChangeText={(t) => mudar('referencia', t)}
                ajuda="Ajuda o cliente a te encontrar na hora da retirada."
                erro={erros.referencia}
              />

              <Text style={estilos.rotuloCampo}>Onde voce fica</Text>
              <SeletorLocalizacao
                latitude={local?.latitude}
                longitude={local?.longitude}
                onEscolher={setLocal}
                onGestoMapa={(ativo) => setRolar(!ativo)}
                estilo={estilos.mapa}
              />
              <Text style={estilos.ajudaMapa}>
                {local
                  ? `Ponto marcado: ${local.latitude.toFixed(5)}, ${local.longitude.toFixed(5)}`
                  : 'Voce pode marcar depois, no seu perfil. Sem localizacao o ponto nao aparece no mapa.'}
              </Text>
            </>
          ) : null}

          <Botao
            titulo="Criar conta"
            onPress={criarConta}
            carregando={enviando}
            icone="checkmark-circle-outline"
            estilo={{ marginTop: espaco.md }}
          />

          <Pressable onPress={() => navigation.goBack()} style={estilos.linkEntrar}>
            <Text style={estilos.linkTexto}>
              Ja tem conta? <Text style={estilos.linkForte}>Entrar</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.xl, paddingBottom: espaco.xxl },
  voltar: { marginBottom: espaco.md },
  titulo: { ...tipo.titulo },
  subtitulo: { ...tipo.corpo, marginBottom: espaco.xl },
  rotuloSecao: { ...tipo.etiqueta, marginBottom: espaco.sm, marginTop: espaco.sm },
  rotuloCampo: { ...tipo.etiqueta, marginBottom: 6 },
  seletor: { flexDirection: 'row', gap: espaco.sm, marginBottom: espaco.xl },
  opcao: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    paddingVertical: 14, borderRadius: raio.md,
    borderWidth: 1.5, borderColor: cores.contorno, backgroundColor: cores.superficie,
  },
  opcaoAtiva: { borderColor: cores.marca, backgroundColor: cores.marcaFraca },
  opcaoTexto: { fontSize: 14.5, fontWeight: '700', color: cores.tintaFraca },
  opcaoTextoAtivo: { color: cores.marcaEscura },
  mapa: { height: 220, borderRadius: raio.md, borderWidth: 1, borderColor: cores.contorno },
  ajudaMapa: { ...tipo.pequeno, marginTop: 6, marginBottom: espaco.lg },
  linkEntrar: { alignItems: 'center', marginTop: espaco.lg },
  linkTexto: { ...tipo.corpo, fontSize: 14 },
  linkForte: { color: cores.marcaEscura, fontWeight: '800' },
});
