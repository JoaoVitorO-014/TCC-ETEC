import React, { createContext, useContext, useMemo, useState, useCallback } from 'react';

const CartContext = createContext(null);

/**
 * Carrinho de um vendedor por vez.
 * Se o cliente escolher outro ponto de venda, o app avisa e comeca um carrinho novo.
 */
export function CartProvider({ children }) {
  const [vendedor, setVendedor] = useState(null); // { id, nome_ponto }
  const [itens, setItens] = useState([]);         // { produto, quantidade }

  const limpar = useCallback(() => {
    setItens([]);
    setVendedor(null);
  }, []);

  const adicionar = useCallback((produto, dadosVendedor, quantidade = 1) => {
    let trocouDeVendedor = false;

    setVendedor((atual) => {
      if (atual && atual.id !== dadosVendedor.id) trocouDeVendedor = true;
      return {
        id: dadosVendedor.id,
        nome_ponto: dadosVendedor.nome_ponto,
        // guardado para a tela de agendamento saber quais formas de pagamento oferecer
        aceita_pix: !!dadosVendedor.aceita_pix,
        aceita_retirada: dadosVendedor.aceita_retirada !== false,
      };
    });

    setItens((atuais) => {
      const base = trocouDeVendedor ? [] : atuais;
      const existente = base.find((i) => i.produto.id === produto.id);
      if (existente) {
        return base.map((i) =>
          i.produto.id === produto.id ? { ...i, quantidade: Math.min(i.quantidade + quantidade, 50) } : i
        );
      }
      return [...base, { produto, quantidade }];
    });

    return trocouDeVendedor;
  }, []);

  const definirQuantidade = useCallback((produtoId, quantidade) => {
    setItens((atuais) => {
      if (quantidade <= 0) {
        const restante = atuais.filter((i) => i.produto.id !== produtoId);
        if (restante.length === 0) setVendedor(null);
        return restante;
      }
      return atuais.map((i) =>
        i.produto.id === produtoId ? { ...i, quantidade: Math.min(quantidade, 50) } : i
      );
    });
  }, []);

  const remover = useCallback((produtoId) => definirQuantidade(produtoId, 0), [definirQuantidade]);

  const quantidadeDe = useCallback(
    (produtoId) => itens.find((i) => i.produto.id === produtoId)?.quantidade || 0,
    [itens]
  );

  const total = useMemo(
    () => itens.reduce((soma, i) => soma + Number(i.produto.preco) * i.quantidade, 0),
    [itens]
  );

  const quantidadeTotal = useMemo(
    () => itens.reduce((soma, i) => soma + i.quantidade, 0),
    [itens]
  );

  const valor = useMemo(
    () => ({
      vendedor, itens, total, quantidadeTotal, vazio: itens.length === 0,
      adicionar, remover, definirQuantidade, quantidadeDe, limpar,
    }),
    [vendedor, itens, total, quantidadeTotal, adicionar, remover, definirQuantidade, quantidadeDe, limpar]
  );

  return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart precisa estar dentro de CartProvider.');
  return ctx;
};
