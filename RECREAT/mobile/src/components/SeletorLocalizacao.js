import React, { useMemo } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { cores } from '../theme';

/**
 * Mapa em que o vendedor toca para marcar onde fica o ponto de venda.
 * Tambem usa Leaflet + OpenStreetMap (sem chave de API).
 *
 * onEscolher({ latitude, longitude })
 */
export default function SeletorLocalizacao({ latitude, longitude, onEscolher, estilo, onGestoMapa }) {
  const lat = Number(latitude) || -23.0469;
  const lng = Number(longitude) || -49.6249;
  const temMarcador = !!(latitude && longitude);

  // O HTML so e reconstruido se o ponto inicial mudar de verdade
  const html = useMemo(() => montarHtml(lat, lng, temMarcador), [lat, lng, temMarcador]);

  const aoReceberMensagem = (evento) => {
    try {
      const msg = JSON.parse(evento.nativeEvent.data);
      if (msg.tipo === 'ponto' && onEscolher) {
        onEscolher({ latitude: Number(msg.lat), longitude: Number(msg.lng) });
      }
    } catch (e) {
      // ignora
    }
  };

  // Enquanto o dedo esta no mapa, a tela de fora (ScrollView) nao pode rolar:
  // senao ela "rouba" o arraste e so o zoom por pinca funcionava.
  const avisar = (ativo) => () => { if (onGestoMapa) onGestoMapa(ativo); };

  return (
    <View
      style={[estilos.caixa, estilo]}
      onTouchStart={avisar(true)}
      onTouchEnd={avisar(false)}
      onTouchCancel={avisar(false)}
    >
      <WebView
        nestedScrollEnabled
        overScrollMode="never"
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://unpkg.com' }}
        onMessage={aoReceberMensagem}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        startInLoadingState
        renderLoading={() => (
          <View style={estilos.carregando}>
            <ActivityIndicator color={cores.marca} />
          </View>
        )}
        style={{ backgroundColor: cores.fundoAlt }}
      />
    </View>
  );
}

function montarHtml(lat, lng, temMarcador) {
  return `<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #mapa { height: 100%; margin: 0; padding: 0; background: #F7ECE0; }
  .dica {
    position: absolute; z-index: 500; top: 10px; left: 10px; right: 10px;
    background: rgba(32,22,14,.86); color: #fff; padding: 8px 12px;
    border-radius: 10px; font: 600 12.5px -apple-system, Roboto, Arial, sans-serif;
    text-align: center;
  }
  .pino {
    background: #F2701E; width: 30px; height: 30px; border-radius: 50% 50% 50% 6px;
    transform: rotate(-45deg); border: 3px solid #fff; box-shadow: 0 3px 8px rgba(0,0,0,.3);
  }
</style>
</head>
<body>
<div class="dica">Toque no mapa para marcar o seu ponto de venda</div>
<div id="mapa"></div>
<script>
  var mapa = L.map('mapa').setView([${lat}, ${lng}], 17);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap'
  }).addTo(mapa);

  var icone = L.divIcon({ className: '', html: '<div class="pino"></div>', iconSize: [30, 30], iconAnchor: [15, 30] });
  var marcador = ${temMarcador ? `L.marker([${lat}, ${lng}], { icon: icone, draggable: true }).addTo(mapa)` : 'null'};

  function enviar(latlng) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ tipo: 'ponto', lat: latlng.lat, lng: latlng.lng }));
    }
  }

  if (marcador) {
    marcador.on('dragend', function () { enviar(marcador.getLatLng()); });
  }

  mapa.on('click', function (e) {
    if (marcador) {
      marcador.setLatLng(e.latlng);
    } else {
      marcador = L.marker(e.latlng, { icon: icone, draggable: true }).addTo(mapa);
      marcador.on('dragend', function () { enviar(marcador.getLatLng()); });
    }
    enviar(e.latlng);
  });
</script>
</body>
</html>`;
}

const estilos = StyleSheet.create({
  caixa: { overflow: 'hidden', backgroundColor: cores.fundoAlt },
  carregando: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
