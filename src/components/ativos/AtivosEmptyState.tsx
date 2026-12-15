import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type AtivosEmptyStateProps = {
  carregando: boolean;
  erro: string | null;
  totalAtivos: number;
  onRetry: () => void;
};

export function AtivosEmptyState({
  carregando,
  erro,
  totalAtivos,
  onRetry,
}: AtivosEmptyStateProps) {
  const theme = useTheme();

  if (carregando) {
    return (
      <View style={styles.emptyState}>
        <ActivityIndicator color={theme.accent} />
        <ThemedText themeColor="textSecondary" style={styles.emptyText}>
          Carregando ativos...
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.emptyState}>
      <ThemedText style={styles.emptyTitle}>
        {erro
          ? 'Não foi possível exibir os ativos'
          : totalAtivos > 0
            ? 'Nenhum ativo corresponde aos filtros'
            : 'Nenhum ativo encontrado'}
      </ThemedText>
      {erro ? (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryButton,
            { backgroundColor: theme.accent },
            pressed && styles.pressed,
          ]}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: {
    flex: 1,
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
  },
  emptyTitle: {
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  retryButton: {
    borderRadius: 9,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
