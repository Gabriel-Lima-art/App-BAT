import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import {
  Appearance,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { buscarPerfilUsuario } from '@/services/gestao';

type MenuRoute = {
  label: string;
  href: '/' | '/login' | '/ativos' | '/categorias' | '/ordensservico' | '/configuracoes';
};

const MENU_ROUTES: MenuRoute[] = [
  { label: 'Ativos', href: '/ativos' },
  { label: 'Categorias', href: '/categorias' },
  { label: 'Ordens de serviço', href: '/ordensservico' },
  { label: 'Configurações', href: '/configuracoes' },
];

export function AppTopBar() {
  const theme = useTheme();
  const isDark = useColorScheme() === 'dark';
  const [menuAberto, setMenuAberto] = useState(false);
  const [podeGerenciarCategorias, setPodeGerenciarCategorias] = useState(false);

  useEffect(() => {
    let active = true;
    buscarPerfilUsuario()
      .then((perfil) => {
        const permissoes = perfil.permissoes.map((permissao) =>
          permissao.toUpperCase().replace(/_/g, '-'),
        );
        if (active) {
          setPodeGerenciarCategorias(
            ['ADMIN', 'OPERADOR', 'SUPER-ADMIN'].some((role) => permissoes.includes(role)),
          );
        }
      })
      .catch((error: unknown) => {
        console.error('Erro ao carregar permissões do menu:', error);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <View style={[styles.topBar, { backgroundColor: theme.menu, borderBottomColor: theme.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={menuAberto ? 'Fechar menu' : 'Abrir menu'}
          onPress={() => setMenuAberto((aberto) => !aberto)}
          hitSlop={8}
          style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}>
          <Text style={[styles.menuGlyph, { color: theme.text }]}>{menuAberto ? '×' : '☰'}</Text>
        </Pressable>
        <View style={styles.topBarSpacer} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
          onPress={() => Appearance.setColorScheme(isDark ? 'light' : 'dark')}
          style={({ pressed }) => [
            styles.themeButton,
            { borderColor: theme.border, backgroundColor: theme.field },
            pressed && styles.pressed,
          ]}>
          <SymbolView
            name={{
              ios: isDark ? 'sun.max' : 'moon',
              android: isDark ? 'light_mode' : 'dark_mode',
              web: isDark ? 'light_mode' : 'dark_mode',
            }}
            size={17}
            tintColor={theme.text}
          />
        </Pressable>
      </View>

      {menuAberto ? (
        <View style={[styles.menuPanel, { backgroundColor: theme.menu, borderBottomColor: theme.border }]}>
          {MENU_ROUTES.filter((item) => item.href !== '/categorias' || podeGerenciarCategorias).map((item) => (
            <Pressable
              key={item.href}
              accessibilityRole="button"
              onPress={() => {
                setMenuAberto(false);
                router.navigate(item.href);
              }}
              style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}>
              <ThemedText style={styles.menuItemText}>{item.label}</ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  topBar: {
    minHeight: 54,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuButton: {
    width: 30,
    height: 34,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  menuGlyph: {
    fontSize: 20,
    lineHeight: 24,
  },
  topBarSpacer: {
    flex: 1,
  },
  themeButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 1,
  },
  menuPanel: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuItem: {
    minHeight: 42,
    justifyContent: 'center',
  },
  menuItemText: {
    fontSize: 14,
  },
  pressed: {
    opacity: 0.75,
  },
});
