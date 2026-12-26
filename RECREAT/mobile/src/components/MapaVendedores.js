import React, { useMemo, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { cores, tipo, espaco } from '../theme';

/**
 * Mapa 100% gratuito: Leaflet + tiles do OpenStreetMap dentro de um WebView.
 * Nao usa Google Maps nem chave de API.
 *
 * props:
 *   pontos     -> [{ id, nome_ponto, latitude, longitude, nota_media, total_avaliacoes, referencia }]
 *   onSelecionar(id)  -> chamado quando o usuario toca em "Ver perfil" no balao
 *   centro     -> { latitude, longitude } opcional
 */
export default function MapaVendedores({ pontos = [], onSelecionar, centro, zoom = 16, estilo }) {
  const webRef = useRef(null);

  const centroMapa = useMemo(() => {
    if (centro?.latitude && centro?.longitude) return centro;
    if (pontos.length > 0) {
      const lat = pontos.reduce((s, p) => s + Number(p.latitude), 0) / pontos.length;
      const lng = pontos.reduce((s, p) => s + Number(p.longitude), 0) / pontos.length;
      return { latitude: lat, longitude: lng };
    }
    // ETEC de Ipaussu como ponto inicial
    return { latitude: -23.0469, longitude: -49.6249 };
  }, [centro, pontos]);

  const html = useMemo(() => construirHtml(pontos, centroMapa, zoom), [pontos, centroMapa, zoom]);

  const aoReceberMensagem = (evento) => {
    try {
      const msg = JSON.parse(evento.nativeEvent.data);
      if (msg.tipo === 'abrir' && onSelecionar) onSelecionar(Number(msg.id));
    } catch (e) {
      // mensagem desconhecida: ignora
    }
  };

  return (
    <View style={[estilos.caixa, estilo]}>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://unpkg.com' }}
        onMessage={aoReceberMensagem}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        setSupportMultipleWindows={false}
        style={{ backgroundColor: cores.fundoAlt }}
        startInLoadingState
        renderLoading={() => (
          <View style={estilos.carregando}>
            <ActivityIndicator color={cores.marca} size="large" />
            <Text style={estilos.carregandoTexto}>Abrindo o mapa...</Text>
          </View>
        )}
        renderError={() => (
          <View style={estilos.carregando}>
            <Text style={estilos.erro}>
              Nao foi possivel carregar o mapa. Confira a conexao com a internet do aparelho.
            </Text>
          </View>
        )}
      />
    </View>
  );
}

/** Monta a pagina HTML do Leaflet com um marcador para cada vendedor. */
function construirHtml(pontos, centro, zoom) {
  const dados = JSON.stringify(
    pontos
      .filter((p) => p.latitude && p.longitude)
      .map((p) => ({
        id: p.id,
        nome: String(p.nome_ponto || '').replace(/</g, '&lt;'),
        lat: Number(p.latitude),
        lng: Number(p.longitude),
        nota: Number(p.nota_media || 0),
        avaliacoes: Number(p.total_avaliacoes || 0),
        ref: String(p.referencia || '').replace(/</g, '&lt;'),
        aberto: p.aceita_pedidos !== false,
      }))
  );

  return `<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #mapa { height: 100%; margin: 0; padding: 0; background: #F7ECE0; }
  .marcador {
    background: #F2701E; width: 34px; height: 34px; border-radius: 50% 50% 50% 6px;
    transform: rotate(-45deg); border: 3px solid #fff;
    box-shadow: 0 3px 8px rgba(0,0,0,.28);
    display: flex; align-items: center; justify-content: center;
  }
  .marcador span { transform: rotate(45deg); font-size: 16px; }
  .marcador.fechado { background: #8B7967; }
  .leaflet-popup-content-wrapper { border-radius: 14px; padding: 2px; }
  .leaflet-popup-content { margin: 12px 14px; font-family: -apple-system, Roboto, Arial, sans-serif; }
  .balao-nome { font-size: 15px; font-weight: 800; color: #20160E; margin-bottom: 2px; }
  .balao-nota { font-size: 12.5px; color: #8B7967; margin-bottom: 3px; }
  .balao-ref  { font-size: 12px; color: #8B7967; margin-bottom: 9px; }
  .balao-btn {
    display: block; width: 100%; background: #F2701E; color: #fff; border: 0;
    padding: 9px 12px; border-radius: 9px; font-size: 13.5px; font-weight: 700;
    cursor: pointer; font-family: inherit;
  }
  .creditos { font-size: 10px; }
</style>
</head>
<body>
<div id="mapa"></div>
<script>
  var pontos = ${dados};

  var mapa = L.map('mapa', { zoomControl: true, attributionControl: true })
    .setView([${centro.latitude}, ${centro.longitude}], ${zoom});

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(mapa);

  function avisar(dados) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(dados));
    }
  }

  window.abrirVendedor = function (id) {
    avisar({ tipo: 'abrir', id: id });
  };

  var limites = [];

  pontos.forEach(function (p) {
    var icone = L.divIcon({
      className: '',
      html: '<div class="marcador ' + (p.aberto ? '' : 'fechado') + '"><span>&#127831;</span></div>',
      iconSize: [34, 34],
      iconAnchor: [17, 34],
      popupAnchor: [0, -32]
    });

    var estrelas = '&#9733; ' + p.nota.toFixed(1).replace('.', ',') +
      ' (' + p.avaliacoes + (p.avaliacoes === 1 ? ' avaliacao)' : ' avaliacoes)');

    var conteudo =
      '<div class="balao-nome">' + p.nome + '</div>' +
      '<div class="balao-nota">' + estrelas + '</div>' +
      (p.ref ? '<div class="balao-ref">' + p.ref + '</div>' : '') +
      '<button class="balao-btn" onclick="abrirVendedor(' + p.id + ')">Ver perfil</button>';

    L.marker([p.lat, p.lng], { icon: icone }).addTo(mapa).bindPopup(conteudo);
    limites.push([p.lat, p.lng]);
  });

  if (limites.length > 1) {
    mapa.fitBounds(limites, { padding: [50, 50], maxZoom: 17 });
  }

  avisar({ tipo: 'pronto' });
</script>
</body>
</html>`;
}

const estilos = StyleSheet.create({
  caixa: { flex: 1, overflow: 'hidden', backgroundColor: cores.fundoAlt },
  carregando: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: cores.fundoAlt, gap: espaco.md,
  },
  carregandoTexto: { ...tipo.pequeno },
  erro: { ...tipo.corpo, textAlign: 'center', padding: espaco.xl },
});
