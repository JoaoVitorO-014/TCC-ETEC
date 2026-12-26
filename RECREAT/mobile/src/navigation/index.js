import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { cores, raio } from '../theme';
import Carregando from '../components/Carregando';

// Autenticacao
import LoginScreen from '../screens/auth/LoginScreen';
import CadastroScreen from '../screens/auth/CadastroScreen';

// Cliente
import HomeScreen from '../screens/cliente/HomeScreen';
import MapaScreen from '../screens/cliente/MapaScreen';
import VendedorPerfilScreen from '../screens/cliente/VendedorPerfilScreen';
import ProdutoScreen from '../screens/cliente/ProdutoScreen';
import CarrinhoScreen from '../screens/cliente/CarrinhoScreen';
import AgendamentoScreen from '../screens/cliente/AgendamentoScreen';
import PedidosScreen from '../screens/cliente/PedidosScreen';
import PedidoDetalheScreen from '../screens/cliente/PedidoDetalheScreen';
import AvaliacaoScreen from '../screens/cliente/AvaliacaoScreen';
import PerfilScreen from '../screens/cliente/PerfilScreen';
import ConfiguracoesScreen from '../screens/cliente/ConfiguracoesScreen';
import PagamentoPixScreen from '../screens/cliente/PagamentoPixScreen';
import AbrirPontoScreen from '../screens/cliente/AbrirPontoScreen';

// Vendedor
import DashboardScreen from '../screens/vendedor/DashboardScreen';
import MeusProdutosScreen from '../screens/vendedor/MeusProdutosScreen';
import ProdutoFormScreen from '../screens/vendedor/ProdutoFormScreen';
import PedidosVendedorScreen from '../screens/vendedor/PedidosVendedorScreen';
import PedidoVendedorDetalheScreen from '../screens/vendedor/PedidoVendedorDetalheScreen';
import AgendaScreen from '../screens/vendedor/AgendaScreen';
import AvaliacoesScreen from '../screens/vendedor/AvaliacoesScreen';
import PerfilVendedorScreen from '../screens/vendedor/PerfilVendedorScreen';
import ClientesScreen from '../screens/vendedor/ClientesScreen';

// Compartilhadas
import ChatScreen from '../screens/comum/ChatScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const tema = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: cores.fundo,
    card: cores.superficie,
    text: cores.tinta,
    primary: cores.marca,
    border: cores.contorno,
  },
};

const opcoesCabecalho = {
  headerStyle: { backgroundColor: cores.fundo },
  headerShadowVisible: false,
  headerTintColor: cores.tinta,
  headerTitleStyle: { fontWeight: '800', fontSize: 17 },
  headerBackTitle: '',
  contentStyle: { backgroundColor: cores.fundo },
};

/** Bolinha com a quantidade de itens no carrinho. */
function EmblemaCarrinho({ children }) {
  const { quantidadeTotal } = useCart();
  return (
    <View>
      {children}
      {quantidadeTotal > 0 ? (
        <View style={estilos.emblema}>
          <Text style={estilos.emblemaTexto}>{quantidadeTotal > 9 ? '9+' : quantidadeTotal}</Text>
        </View>
      ) : null}
    </View>
  );
}

// No Android moderno o app ocupa a tela toda (edge-to-edge): a barra do sistema
// (voltar / inicio / recentes) fica POR CIMA do app. Por isso somamos a altura
// dessa barra (insets.bottom) na barra de abas, em vez de usar uma altura fixa.
const opcoesAbas = (insets) => ({
  headerShown: false,
  tabBarActiveTintColor: cores.marcaEscura,
  tabBarInactiveTintColor: cores.tintaFraca,
  tabBarStyle: {
    backgroundColor: cores.superficie,
    borderTopColor: cores.contorno,
    height: 62 + insets.bottom,
    paddingBottom: 8 + insets.bottom,
    paddingTop: 8,
  },
  tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
});

// Telas que ja tratam a barra do sistema por conta propria (abas, login e barras fixas)
const SEM_MARGEM_INFERIOR = { contentStyle: { backgroundColor: cores.fundo } };

function AbasCliente() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator screenOptions={opcoesAbas(insets)}>
      <Tab.Screen
        name="Inicio"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Mapa"
        component={MapaScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="map-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Carrinho"
        component={CarrinhoScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <EmblemaCarrinho>
              <Ionicons name="bag-outline" size={size} color={color} />
            </EmblemaCarrinho>
          ),
        }}
      />
      <Tab.Screen
        name="Pedidos"
        component={PedidosScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={PerfilScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

function AbasVendedor() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator screenOptions={opcoesAbas(insets)}>
      <Tab.Screen
        name="Painel"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="stats-chart-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Cardapio"
        component={MeusProdutosScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="restaurant-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Pedidos"
        component={PedidosVendedorScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Clientes"
        component={ClientesScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Meu ponto"
        component={PerfilVendedorScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="storefront-outline" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function Navegacao() {
  const { logado, modo, temPonto, carregando } = useAuth();
  const insets = useSafeAreaInsets();

  // So entra no modo vendedor quem ja abriu um ponto de venda
  const vendendo = modo === 'vender' && temPonto;

  if (carregando) {
    return (
      <View style={{ flex: 1, backgroundColor: cores.fundo }}>
        <Carregando texto="Abrindo o RECREAT..." />
      </View>
    );
  }

  return (
    <NavigationContainer theme={tema}>
      <Stack.Navigator
        screenOptions={{
          ...opcoesCabecalho,
          // margem para a barra do sistema do Android nas telas "soltas" (sem abas)
          contentStyle: { backgroundColor: cores.fundo, paddingBottom: insets.bottom },
        }}
      >
        {!logado ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false, ...SEM_MARGEM_INFERIOR }} />
            <Stack.Screen name="Cadastro" component={CadastroScreen} options={{ headerShown: false }} />
          </>
        ) : vendendo ? (
          <>
            <Stack.Screen name="AbasVendedor" component={AbasVendedor} options={{ headerShown: false, ...SEM_MARGEM_INFERIOR }} />
            <Stack.Screen name="ProdutoForm" component={ProdutoFormScreen} options={{ title: 'Produto' }} />
            <Stack.Screen name="PedidoVendedorDetalhe" component={PedidoVendedorDetalheScreen} options={{ title: 'Pedido' }} />
            <Stack.Screen name="Agenda" component={AgendaScreen} options={{ title: 'Agenda' }} />
            <Stack.Screen name="Avaliacoes" component={AvaliacoesScreen} options={{ title: 'Avaliacoes' }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Conversa' }} />
            <Stack.Screen name="Configuracoes" component={ConfiguracoesScreen} options={{ title: 'Configuracoes' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="AbasCliente" component={AbasCliente} options={{ headerShown: false, ...SEM_MARGEM_INFERIOR }} />
            <Stack.Screen name="VendedorPerfil" component={VendedorPerfilScreen} options={{ title: '', ...SEM_MARGEM_INFERIOR }} />
            <Stack.Screen name="Produto" component={ProdutoScreen} options={{ title: 'Produto', ...SEM_MARGEM_INFERIOR }} />
            <Stack.Screen name="Agendamento" component={AgendamentoScreen} options={{ title: 'Agendar retirada', ...SEM_MARGEM_INFERIOR }} />
            <Stack.Screen name="PedidoDetalhe" component={PedidoDetalheScreen} options={{ title: 'Meu pedido' }} />
            <Stack.Screen name="Avaliacao" component={AvaliacaoScreen} options={{ title: 'Avaliar' }} />
            <Stack.Screen name="PagamentoPix" component={PagamentoPixScreen} options={{ title: 'Pagar com Pix' }} />
            <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Conversa' }} />
            <Stack.Screen name="AbrirPonto" component={AbrirPontoScreen} options={{ title: 'Abrir meu ponto' }} />
            <Stack.Screen name="Configuracoes" component={ConfiguracoesScreen} options={{ title: 'Configuracoes' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const estilos = StyleSheet.create({
  emblema: {
    position: 'absolute',
    right: -9, top: -5,
    minWidth: 17, height: 17, borderRadius: raio.redondo,
    backgroundColor: cores.marca,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 4,
  },
  emblemaTexto: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
