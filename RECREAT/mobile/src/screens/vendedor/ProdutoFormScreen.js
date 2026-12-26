import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Image, Switch, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { Botao, CampoTexto } from '../../components';
import api from '../../services/api';
import { cores, espaco, tipo, raio } from '../../theme';

export default function ProdutoFormScreen({ route, navigation }) {
  const produtoExistente = route.params?.produto || null;
  const editando = !!produtoExistente;

  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState({
    nome: produtoExistente?.nome || '',
    descricao: produtoExistente?.descricao || '',
    preco: produtoExistente ? String(produtoExistente.preco).replace('.', ',') : '',
    categoria_id: produtoExistente?.categoria_id || null,
    disponivel: produtoExistente ? produtoExistente.disponivel : true,
    imagem: produtoExistente?.imagem || null,
  });
  const [previa, setPrevia] = useState(produtoExistente?.imagem_url || null);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: editando ? 'Editar produto' : 'Novo produto' });
    api.get('categorias')
      .then((dados) => setCategorias(dados.categorias || []))
      .catch(() => setCategorias([]));
  }, [navigation, editando]);

  const mudar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setErros((e) => ({ ...e, [campo]: null }));
  };

  const escolherFoto = async () => {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      Alert.alert('Permissao necessaria', 'Libere o acesso as fotos para enviar a imagem do produto.');
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,   // a imagem viaja como texto no JSON (mais confiavel que multipart)
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.4,
    });
    if (resultado.canceled) return;

    setPrevia(resultado.assets[0].uri);
    setEnviandoFoto(true);
    try {
      const envio = await api.enviarImagem('uploads/produto', resultado.assets[0]);
      setForm((f) => ({ ...f, imagem: envio.caminho }));
      setPrevia(envio.url);
    } catch (e) {
      Alert.alert('Nao deu para enviar a foto', e.message);
      setPrevia(produtoExistente?.imagem_url || null);
    } finally {
      setEnviandoFoto(false);
    }
  };

  const salvar = async () => {
    const e = {};
    if (form.nome.trim().length < 2) e.nome = 'Informe o nome do produto.';
    const preco = Number(String(form.preco).replace(',', '.'));
    if (!preco || preco <= 0) e.preco = 'Informe um preco valido.';
    setErros(e);
    if (Object.keys(e).length > 0) return;

    setSalvando(true);
    try {
      const corpo = {
        nome: form.nome.trim(),
        descricao: form.descricao.trim(),
        preco,
        categoria_id: form.categoria_id,
        disponivel: form.disponivel,
        imagem: form.imagem,
      };

      if (editando) {
        await api.put(`produtos/${produtoExistente.id}`, corpo);
      } else {
        await api.post('produtos', corpo);
      }
      navigation.goBack();
    } catch (erro) {
      if (erro.erros) setErros(erro.erros);
      Alert.alert('Nao deu para salvar', erro.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ScrollView style={estilos.tela} contentContainerStyle={estilos.rolagem} keyboardShouldPersistTaps="handled">
      <Pressable onPress={escolherFoto} style={estilos.caixaFoto}>
        {previa ? (
          <Image source={{ uri: previa }} style={estilos.foto} />
        ) : (
          <View style={estilos.fotoVazia}>
            <Ionicons name="camera-outline" size={26} color={cores.tintaFraca} />
            <Text style={estilos.fotoTexto}>Adicionar foto</Text>
            <Text style={estilos.fotoAjuda}>Opcional - JPG ou PNG ate 3 MB</Text>
          </View>
        )}
        {enviandoFoto ? (
          <View style={estilos.fotoCarregando}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : null}
      </Pressable>

      <CampoTexto
        rotulo="Nome do produto" icone="fast-food-outline" placeholder="Ex.: Coxinha de frango"
        value={form.nome} onChangeText={(t) => mudar('nome', t)} erro={erros.nome}
      />

      <CampoTexto
        rotulo="Descricao" icone="text-outline" placeholder="Como e o recheio, tamanho, acompanhamento..."
        value={form.descricao} onChangeText={(t) => mudar('descricao', t)}
        multiline numberOfLines={3} maxLength={400} erro={erros.descricao}
      />

      <CampoTexto
        rotulo="Preco (R$)" icone="pricetag-outline" placeholder="6,00"
        value={form.preco} onChangeText={(t) => mudar('preco', t.replace(/[^0-9,.]/g, ''))}
        keyboardType="decimal-pad" erro={erros.preco}
      />

      <Text style={estilos.rotulo}>Categoria</Text>
      <View style={estilos.categorias}>
        <Pressable
          onPress={() => mudar('categoria_id', null)}
          style={[estilos.chip, form.categoria_id === null && estilos.chipAtivo]}
        >
          <Text style={[estilos.chipTexto, form.categoria_id === null && estilos.chipTextoAtivo]}>Sem categoria</Text>
        </Pressable>
        {categorias.map((c) => {
          const ativo = form.categoria_id === c.id;
          return (
            <Pressable key={c.id} onPress={() => mudar('categoria_id', c.id)} style={[estilos.chip, ativo && estilos.chipAtivo]}>
              {c.icone ? <Ionicons name={c.icone} size={13} color={ativo ? '#fff' : cores.tintaMedia} /> : null}
              <Text style={[estilos.chipTexto, ativo && estilos.chipTextoAtivo]}>{c.nome}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={estilos.disponivel}>
        <View style={{ flex: 1 }}>
          <Text style={estilos.disponivelTitulo}>Disponivel no cardapio</Text>
          <Text style={estilos.disponivelTexto}>
            Produtos pausados continuam salvos, mas nao aparecem para os clientes.
          </Text>
        </View>
        <Switch
          value={form.disponivel}
          onValueChange={(v) => mudar('disponivel', v)}
          trackColor={{ false: cores.contorno, true: cores.marcaFraca }}
          thumbColor={form.disponivel ? cores.marca : '#fff'}
        />
      </View>

      <Botao
        titulo={editando ? 'Salvar alteracoes' : 'Cadastrar produto'}
        onPress={salvar}
        carregando={salvando}
        desabilitado={enviandoFoto}
        icone="checkmark-circle-outline"
      />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  rolagem: { padding: espaco.lg, paddingBottom: espaco.xxl },
  caixaFoto: {
    height: 160, borderRadius: raio.lg, overflow: 'hidden', marginBottom: espaco.lg,
    borderWidth: 1.5, borderColor: cores.contorno, borderStyle: 'dashed',
    backgroundColor: cores.superficie,
  },
  foto: { width: '100%', height: '100%' },
  fotoVazia: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  fotoTexto: { fontSize: 14, fontWeight: '700', color: cores.tintaMedia },
  fotoAjuda: { ...tipo.pequeno, fontSize: 11.5 },
  fotoCarregando: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,.35)', alignItems: 'center', justifyContent: 'center' },
  rotulo: { ...tipo.etiqueta, marginBottom: espaco.sm },
  categorias: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm, marginBottom: espaco.lg },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 13, paddingVertical: 9, borderRadius: raio.redondo,
    backgroundColor: cores.superficie, borderWidth: 1.5, borderColor: cores.contorno,
  },
  chipAtivo: { backgroundColor: cores.marca, borderColor: cores.marca },
  chipTexto: { fontSize: 13, fontWeight: '700', color: cores.tintaMedia },
  chipTextoAtivo: { color: '#fff' },
  disponivel: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md,
    backgroundColor: cores.superficie, borderRadius: raio.lg, borderWidth: 1, borderColor: cores.contorno,
    padding: espaco.lg, marginBottom: espaco.lg,
  },
  disponivelTitulo: { fontSize: 15, fontWeight: '700', color: cores.tinta },
  disponivelTexto: { ...tipo.pequeno, fontSize: 12, marginTop: 2 },
});
