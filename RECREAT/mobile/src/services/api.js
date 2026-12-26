import AsyncStorage from '@react-native-async-storage/async-storage';
import { rota, TIMEOUT_MS, TIMEOUT_UPLOAD_MS, API_BASE_URL } from '../config/api';

const CHAVE_TOKEN = '@recreat:token';

export const salvarToken = (token) => AsyncStorage.setItem(CHAVE_TOKEN, token);
export const lerToken = () => AsyncStorage.getItem(CHAVE_TOKEN);
export const apagarToken = () => AsyncStorage.removeItem(CHAVE_TOKEN);

/** Erro que ja vem pronto para ser mostrado ao usuario. */
export class ErroApi extends Error {
  constructor(mensagem, status, erros) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status || 0;
    this.erros = erros || null;
  }
}

async function requisicao(metodo, caminho, corpo, opcoes = {}) {
  const token = await lerToken();
  const controlador = new AbortController();

  // upload de imagem ganha mais tempo que as outras chamadas
  const ehUpload = corpo instanceof FormData
    || (corpo && typeof corpo === 'object' && !!corpo.imagem_base64);
  // Os "|| 60000" e "|| 15000" existem de proposito: se a constante nao estiver
  // exportada em config/api.js, o setTimeout receberia undefined e cancelaria
  // a requisicao na hora, dando falso alarme de "demorou demais".
  const limite = opcoes.timeout || (ehUpload ? (TIMEOUT_UPLOAD_MS || 60000) : (TIMEOUT_MS || 15000));

  let estourou = false;
  const relogio = setTimeout(() => { estourou = true; controlador.abort(); }, limite);

  const cabecalhos = { Accept: 'application/json' };
  if (token) cabecalhos.Authorization = `Bearer ${token}`;

  let body;
  if (corpo instanceof FormData) {
    body = corpo; // o fetch define o Content-Type sozinho
  } else if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json';
    body = JSON.stringify(corpo);
  }

  let resposta;
  try {
    resposta = await fetch(rota(caminho), {
      method: metodo,
      headers: cabecalhos,
      body,
      signal: controlador.signal,
    });
  } catch (e) {
    clearTimeout(relogio);

    if (estourou || e.name === 'AbortError') {
      throw new ErroApi(
        ehUpload
          ? 'A imagem demorou demais para subir.\n\nTente de novo com o celular mais perto do roteador, ou escolha uma foto menor.'
          : 'O servidor demorou demais para responder.',
        0
      );
    }

    throw new ErroApi(
      `Nao foi possivel falar com o servidor.\n\nConfira se o Apache do XAMPP esta ligado e se o endereco em src/config/api.js esta certo.\n\nEndereco atual: ${API_BASE_URL}`,
      0
    );
  }
  clearTimeout(relogio);

  const texto = await resposta.text();
  let dados = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch (e) {
    throw new ErroApi(
      `O servidor respondeu algo que nao e JSON (codigo ${resposta.status}). Normalmente isso e um erro do PHP.\n\n${texto.slice(0, 180)}`,
      resposta.status
    );
  }

  if (!resposta.ok || dados?.sucesso === false) {
    if (resposta.status === 401 && !opcoes.ignorar401) {
      await apagarToken();
    }
    throw new ErroApi(dados?.mensagem || `Erro ${resposta.status}.`, resposta.status, dados?.erros);
  }

  return dados?.dados ?? null;
}

export const api = {
  get:    (caminho, opcoes)         => requisicao('GET', caminho, undefined, opcoes),
  post:   (caminho, corpo, opcoes)  => requisicao('POST', caminho, corpo ?? {}, opcoes),
  put:    (caminho, corpo, opcoes)  => requisicao('PUT', caminho, corpo ?? {}, opcoes),
  delete: (caminho, opcoes)         => requisicao('DELETE', caminho, undefined, opcoes),

  /**
   * Envia uma imagem escolhida com o expo-image-picker.
   *
   * Recebe o "asset" inteiro do picker (chamado com base64: true) e manda a
   * foto como texto dentro do JSON normal, no mesmo caminho das outras
   * requisicoes. Envio por FormData (multipart) falha em varios aparelhos
   * Android com o Expo Go, entao nao dependemos mais dele.
   */
  async enviarImagem(caminho, asset) {
    const uri = typeof asset === 'string' ? asset : asset?.uri;
    const base64 = typeof asset === 'string' ? null : asset?.base64;

    if (!base64) {
      throw new ErroApi(
        'Nao foi possivel ler a imagem escolhida. Tente escolher outra foto da galeria.',
        0
      );
    }

    const nome = String(uri || '').split('/').pop() || 'foto.jpg';
    let ext = (nome.split('.').pop() || 'jpg').toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) ext = 'jpg';

    return requisicao('POST', caminho, { imagem_base64: base64, extensao: ext });
  },
};

export default api;
