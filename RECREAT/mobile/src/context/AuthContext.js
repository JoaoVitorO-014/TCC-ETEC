import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { salvarToken, apagarToken, lerToken } from '../services/api';

const CHAVE_MODO = '@recreat:modo';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  // Conta unica: a mesma pessoa compra e vende. O "modo" so diz qual das duas
  // telas esta aberta no momento - nao muda a conta nem exige novo login.
  const [modo, setModo] = useState('comprar'); // 'comprar' | 'vender'

  // Ao abrir o app, tenta reaproveitar o token salvo no aparelho
  useEffect(() => {
    (async () => {
      try {
        const token = await lerToken();
        if (token) {
          const dados = await api.get('auth/eu', { ignorar401: true });
          setUsuario(dados.usuario);

          const salvo = await AsyncStorage.getItem(CHAVE_MODO);
          setModo(salvo === 'vender' && dados.usuario?.tem_ponto ? 'vender' : 'comprar');
        }
      } catch (e) {
        await apagarToken();
        setUsuario(null);
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  const entrar = useCallback(async (email, senha) => {
    const dados = await api.post('auth/login', { email, senha });
    await salvarToken(dados.token);
    setUsuario(dados.usuario);
    // quem ja tem ponto de venda entra direto no modo vendedor
    const inicial = dados.usuario?.tem_ponto ? 'vender' : 'comprar';
    setModo(inicial);
    await AsyncStorage.setItem(CHAVE_MODO, inicial);
    return dados.usuario;
  }, []);

  const cadastrar = useCallback(async (formulario) => {
    const dados = await api.post('auth/cadastro', formulario);
    await salvarToken(dados.token);
    setUsuario(dados.usuario);
    const inicial = dados.usuario?.tem_ponto ? 'vender' : 'comprar';
    setModo(inicial);
    await AsyncStorage.setItem(CHAVE_MODO, inicial);
    return dados.usuario;
  }, []);

  const sair = useCallback(async () => {
    try {
      await api.post('auth/logout');
    } catch (e) {
      // mesmo que o servidor esteja fora, a sessao local e encerrada
    }
    await apagarToken();
    await AsyncStorage.removeItem(CHAVE_MODO);
    setUsuario(null);
    setModo('comprar');
  }, []);

  /** Alterna entre a tela de quem compra e a de quem vende. */
  const trocarModo = useCallback(async (novo) => {
    const destino = novo === 'vender' ? 'vender' : 'comprar';
    setModo(destino);
    await AsyncStorage.setItem(CHAVE_MODO, destino);
  }, []);

  /** Recarrega os dados do usuario (apos editar o perfil, por exemplo). */
  const atualizarUsuario = useCallback(async () => {
    const dados = await api.get('auth/eu');
    setUsuario(dados.usuario);
    return dados.usuario;
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      carregando,
      logado: !!usuario,
      // tem ponto de venda cadastrado (e o que libera o modo vendedor)
      temPonto: !!usuario?.tem_ponto,
      modo,
      trocarModo,
      entrar,
      cadastrar,
      sair,
      atualizarUsuario,
      setUsuario,
    }),
    [usuario, carregando, modo, trocarModo, entrar, cadastrar, sair, atualizarUsuario]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de AuthProvider.');
  return ctx;
};
