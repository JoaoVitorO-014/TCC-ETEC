import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';

import { cores, espaco, tipo, raio } from '../theme';
import { moeda } from '../utils/formato';

/**
 * Mostra o Pix do pedido nas duas formas, e o cliente escolhe a que preferir:
 *  - QR Code para escanear pelo app do banco
 *  - Chave / codigo copia e cola
 *
 * O codigo e gerado pelo proprio backend (padrao do Banco Central).
 * O RECREAT nao processa o pagamento: o dinheiro vai direto para a conta do vendedor.
 */
export default function CodigoPix({ pix, estilo }) {
  const [aba, setAba] = useState('qr'); // 'qr' | 'chave'

  if (!pix) return null;

  const copiar = async (texto, aviso) => {
    await Clipboard.setStringAsync(texto);
    Alert.alert('Copiado', aviso);
  };

  return (
    <View style={[estilos.caixa, estilo]}>
      <View style={estilos.abas}>
        <Pressable onPress={() => setAba('qr')} style={[estilos.aba, aba === 'qr' && estilos.abaAtiva]}>
          <Ionicons name="qr-code-outline" size={15} color={aba === 'qr' ? '#fff' : cores.tintaMedia} />
          <Text style={[estilos.abaTexto, aba === 'qr' && estilos.abaTextoAtivo]}>QR Code</Text>
        </Pressable>
        <Pressable onPress={() => setAba('chave')} style={[estilos.aba, aba === 'chave' && estilos.abaAtiva]}>
          <Ionicons name="key-outline" size={15} color={aba === 'chave' ? '#fff' : cores.tintaMedia} />
          <Text style={[estilos.abaTexto, aba === 'chave' && estilos.abaTextoAtivo]}>Chave Pix</Text>
        </Pressable>
      </View>

      {aba === 'qr' ? (
        <View style={estilos.conteudo}>
          <View style={estilos.molduraQr}>
            <QRCode value={pix.copia_cola} size={190} backgroundColor="#FFFFFF" color="#20160E" />
          </View>
          <Text style={estilos.ajuda}>
            Abra o app do seu banco, escolha Pix, aponte a camera para o codigo e confira o valor.
          </Text>
          <Pressable style={estilos.botaoCopiar} onPress={() => copiar(pix.copia_cola, 'Codigo Pix copia e cola copiado.')}>
            <Ionicons name="copy-outline" size={15} color={cores.marcaEscura} />
            <Text style={estilos.botaoCopiarTexto}>Copiar codigo copia e cola</Text>
          </Pressable>
        </View>
      ) : (
        <View style={estilos.conteudo}>
          <Text style={estilos.rotulo}>Chave Pix do vendedor</Text>
          <Pressable style={estilos.chaveCaixa} onPress={() => copiar(pix.chave, 'Chave Pix copiada.')}>
            <Text style={estilos.chave} selectable numberOfLines={2}>{pix.chave}</Text>
            <Ionicons name="copy-outline" size={17} color={cores.marcaEscura} />
          </Pressable>

          <View style={estilos.linha}>
            <Text style={estilos.linhaRotulo}>Recebedor</Text>
            <Text style={estilos.linhaValor}>{pix.recebedor}</Text>
          </View>
          <View style={estilos.linha}>
            <Text style={estilos.linhaRotulo}>Valor</Text>
            <Text style={[estilos.linhaValor, estilos.valor]}>{moeda(pix.valor)}</Text>
          </View>

          <Text style={estilos.ajuda}>
            Digite a chave no app do banco e confira se o nome do recebedor bate antes de enviar.
          </Text>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  caixa: {
    backgroundColor: cores.superficie, borderRadius: raio.lg,
    borderWidth: 1, borderColor: cores.contorno, overflow: 'hidden',
  },
  abas: { flexDirection: 'row', padding: espaco.sm, gap: espaco.sm, backgroundColor: cores.fundoAlt },
  aba: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 9, borderRadius: raio.sm, backgroundColor: cores.superficie,
  },
  abaAtiva: { backgroundColor: cores.marca },
  abaTexto: { fontSize: 12.5, fontWeight: '800', color: cores.tintaMedia },
  abaTextoAtivo: { color: '#fff' },
  conteudo: { padding: espaco.lg, alignItems: 'center', gap: espaco.md },
  molduraQr: {
    padding: espaco.md, backgroundColor: '#FFFFFF',
    borderRadius: raio.md, borderWidth: 1, borderColor: cores.contorno,
  },
  ajuda: { ...tipo.pequeno, fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  botaoCopiar: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: cores.marcaFraca, borderRadius: raio.md,
    paddingHorizontal: espaco.lg, paddingVertical: 11,
  },
  botaoCopiarTexto: { fontSize: 13.5, fontWeight: '800', color: cores.marcaEscura },
  rotulo: { ...tipo.etiqueta, alignSelf: 'flex-start' },
  chaveCaixa: {
    flexDirection: 'row', alignItems: 'center', gap: espaco.md, width: '100%',
    backgroundColor: cores.fundoAlt, borderRadius: raio.md, padding: espaco.md,
  },
  chave: { flex: 1, fontSize: 14.5, fontWeight: '700', color: cores.tinta },
  linha: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  linhaRotulo: { flex: 1, ...tipo.pequeno, fontSize: 13 },
  linhaValor: { fontSize: 14, fontWeight: '700', color: cores.tinta },
  valor: { ...tipo.preco, fontSize: 17 },
});
