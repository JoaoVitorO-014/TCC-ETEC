import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Botao, CampoTexto } from '../../components';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { API_BASE_URL } from '../../config/api';
import { cores, espaco, tipo, raio } from '../../theme';

export default function ConfiguracoesScreen() {
  const { usuario, sair } = useAuth();
  const [form, setForm] = useState({ senha_atual: '', senha_nova: '', confirmar_senha: '' });
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [lembretes, setLembretes] = useState(true);

  const mudar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: null }));
  };

  const alterarSenha = async () => {
    const e = {};
    if (!form.senha_atual) e.senha_atual = 'Informe a senha atual.';
    if (form.senha_nova.length < 6) e.senha_nova = 'A nova senha precisa ter 6 caracteres ou mais.';
    if (form.senha_nova !== form.confirmar_senha) e.confirmar_senha = 'As senhas nao sao iguais.';
    setErros(e);
    if (Object.keys(e).length > 0) return;

    setSalvando(true);
    try {
      await api.put('usuarios/senha', form);
      setForm({ senha_atual: '', senha_nova: '', confirmar_senha: '' });
      Alert.alert('Senha alterada', 'Use a nova senha no proximo login.');
    } catch (erro) {
      if (erro.erros) setErros(erro.erros);
      Alert.alert('Nao deu para alterar', erro.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ScrollView style={estilos.tela} contentContainerStyle={estilos.rolagem} keyboardShouldPersistTaps="handled">
      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Conta</Text>
        <Linha icone="person-outline" titulo="Nome" valor={usuario?.nome} />
        <Linha icone="mail-outline" titulo="E-mail" valor={usuario?.email} />
        <Linha
          icone={usuario?.tipo_conta === 'vendedor' ? 'storefront-outline' : 'bag-handle-outline'}
          titulo="Tipo"
          valor={usuario?.tipo_conta === 'vendedor' ? 'Vendedor' : 'Cliente'}
        />
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Preferencias</Text>
        <View style={estilos.linhaSwitch}>
          <Ionicons name="notifications-outline" size={17} color={cores.tintaFraca} />
          <View style={{ flex: 1 }}>
            <Text style={estilos.switchTitulo}>Lembretes de retirada</Text>
            <Text style={estilos.switchTexto}>Avisos dentro do app quando o pedido ficar pronto.</Text>
          </View>
          <Switch
            value={lembretes}
            onValueChange={setLembretes}
            trackColor={{ false: cores.contorno, true: cores.marcaFraca }}
            thumbColor={lembretes ? cores.marca : '#fff'}
          />
        </View>
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Alterar senha</Text>
        <CampoTexto
          rotulo="Senha atual" icone="lock-closed-outline" senha
          value={form.senha_atual} onChangeText={(t) => mudar('senha_atual', t)} erro={erros.senha_atual}
        />
        <CampoTexto
          rotulo="Nova senha" icone="key-outline" senha
          value={form.senha_nova} onChangeText={(t) => mudar('senha_nova', t)} erro={erros.senha_nova}
        />
        <CampoTexto
          rotulo="Confirmar nova senha" icone="key-outline" senha
          value={form.confirmar_senha} onChangeText={(t) => mudar('confirmar_senha', t)} erro={erros.confirmar_senha}
        />
        <Botao titulo="Salvar nova senha" onPress={alterarSenha} carregando={salvando} />
      </View>

      <View style={estilos.bloco}>
        <Text style={estilos.blocoTitulo}>Sobre</Text>
        <Linha icone="server-outline" titulo="Servidor" valor={API_BASE_URL} />
        <Linha icone="information-circle-outline" titulo="Versao" valor="1.0.0" />
        <Text style={estilos.creditos}>
          RECREAT - Trabalho de Conclusao de Curso, Etec Prof. Pedro Leme Brisolla Sobrinho, Ipaussu/SP.
          Mapa fornecido pelo OpenStreetMap.
        </Text>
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
  );
}

function Linha({ icone, titulo, valor }) {
  return (
    <View style={estilos.linha}>
      <Ionicons name={icone} size={16} color={cores.tintaFraca} />
      <Text style={estilos.linhaTitulo}>{titulo}</Text>
      <Text style={estilos.linhaValor} numberOfLines={1}>{valor}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  bloco: {
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.md, gap: espaco.md,
  },
  blocoTitulo: { ...tipo.etiqueta },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linhaTitulo: { fontSize: 13.5, color: cores.tintaFraca, width: 80 },
  linhaValor: { flex: 1, fontSize: 13.5, color: cores.tinta, fontWeight: '600' },
  linhaSwitch: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  switchTitulo: { fontSize: 14.5, fontWeight: '700', color: cores.tinta },
  switchTexto: { ...tipo.pequeno, fontSize: 12 },
  creditos: { ...tipo.pequeno, fontSize: 11.5, lineHeight: 17 },
});
