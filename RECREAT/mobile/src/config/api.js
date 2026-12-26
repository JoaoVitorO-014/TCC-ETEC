 /**
 * ==========================================================
 *  UNICO LUGAR ONDE VOCE PRECISA MEXER PARA CONECTAR A API
 * ==========================================================
 *
 * Troque o valor de API_BASE_URL conforme onde o app esta rodando:
 *
 *  1) Celular fisico com Expo Go (mesma rede Wi-Fi do PC):
 *     use o IP da sua maquina. Descubra com "ipconfig" no Prompt
 *     de Comando (procure "Endereco IPv4"), por exemplo 192.168.0.15.
 *     -> 'http://192.168.0.15/recreat-backend'
 *
 *  2) Emulador Android (Android Studio):
 *     o emulador enxerga o PC pelo IP especial 10.0.2.2.
 *     -> 'http://10.0.2.2/recreat-backend'
 *
 *  3) Simulador do iOS (Mac) ou navegador (expo start --web):
 *     -> 'http://localhost/recreat-backend'
 *
 *  IMPORTANTE: nao coloque barra "/" no final.
 */

export const API_BASE_URL = 'http://192.168.1.3/recreat-backend';

/** URL completa de um endpoint. */
export const rota = (caminho) => `${API_BASE_URL}/api/${String(caminho).replace(/^\/+/, '')}`;

/** Quanto tempo esperar antes de desistir de uma requisicao (ms). */
export const TIMEOUT_MS = 60000;
export const TIMEOUT_UPLOAD_MS = 60000;
