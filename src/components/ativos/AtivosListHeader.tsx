import { SymbolView } from 'expo-symbols';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';

import { AtivoSelect } from '@/components/ativos/AtivoSelect';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';

export type FilterOption = {
  label: string;
  value: string;
};

type AtivosListHeaderProps = {
  totalAtivos: number;
  disponiveis: number;
  emUso: number;
  manutencao: number;
  busca: string;
  onChangeBusca: (value: string) => void;
  statusOptions: FilterOption[];
  filtroStatus: string;
  onChangeStatus: (value: string) => void;
  categoriaOptions: FilterOption[];
  filtroCategoria: string;
  onChangeCategoria: (value: string) => void;
  ordemOptions: FilterOption[];
  ordemId: string;
  onChangeOrdem: (value: string) => void;
  erro: string | null;
  onAction: (action: string) => void;
};

export function AtivosListHeader({
  totalAtivos,
  disponiveis,
  emUso,
  manutencao,
  busca,
  onChangeBusca,
  statusOptions,
  filtroStatus,
  onChangeStatus,
  categoriaOptions,
  filtroCategoria,
  onChangeCategoria,
  ordemId,
  onChangeOrdem,
  erro,
  onAction,
}: AtivosListHeaderProps) {
  const theme = useTheme();
  const isDark = useColorScheme() === 'dark';

  return (
    <View style={styles.listHeader}>
      <View style={styles.brandHeader}>
        <View>
          <ThemedText style={[styles.brandSubtitle, { color: theme.textSecondary }]}>INVENTÁRIO</ThemedText>
          <ThemedText style={styles.brand}>BAT</ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => onAction('Cadastro de ativo')}
          style={({ pressed }) => [styles.addButton, { backgroundColor: theme.accent }, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            size={17}
            tintColor="#ffffff"
          />
          <Text style={styles.addButtonText}>Novo ativo</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        {[
          { value: emUso, label: 'Em uso', color: theme.accentBlue },
          { value: disponiveis, label: 'Disponível', color: theme.success },
          { value: manutencao, label: 'Manutenção', color: theme.accent },
        ].map((stat) => (
          <View key={stat.label} style={styles.statItem}>
            <ThemedText style={styles.statValue}>{String(stat.value).padStart(2, '0')}</ThemedText>
            <View style={styles.statLabelRow}>
              <View style={[styles.statDot, { backgroundColor: stat.color }]} />
              <ThemedText style={[styles.statLabel, { color: theme.textSecondary }]}>
                {stat.label}
              </ThemedText>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.searchBox, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          size={18}
          tintColor={theme.textSecondary}
        />
        <TextInput
          accessibilityLabel="Buscar ativos"
          placeholder="Buscar por nome, setor, responsável ou ID..."
          placeholderTextColor={theme.textSecondary}
          value={busca}
          onChangeText={onChangeBusca}
          returnKeyType="search"
          autoCorrect={false}
          style={[styles.searchInput, { color: theme.text }]}
        />
        {busca.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpar busca"
            hitSlop={8}
            onPress={() => onChangeBusca('')}>
            <ThemedText style={[styles.clearSearch, { color: theme.accentBlue }]}>Limpar</ThemedText>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filtersRow}>
        <View style={styles.filterItem}>
          <AtivoSelect accessibilityLabel="Filtrar por status" options={statusOptions} selected={filtroStatus} onSelect={onChangeStatus} />
        </View>
        <View style={styles.filterItem}>
          <AtivoSelect accessibilityLabel="Filtrar por categoria" options={categoriaOptions} selected={filtroCategoria} onSelect={onChangeCategoria} />
        </View>
      </View>

      <View style={styles.listTitleRow}>
        <ThemedText style={styles.listTitle}>Todos os ativos</ThemedText>
        <View style={styles.listCountRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => onChangeOrdem(ordemId === 'asc' ? 'desc' : 'asc')}>
            <ThemedText style={[styles.listCount, { color: theme.textSecondary }]}>
              {ordemId === 'asc' ? '↑ Mais recentes' : '↓ Mais antigos'}
            </ThemedText>
          </Pressable>
          <ThemedText style={[styles.listCount, { color: theme.textSecondary }]}>· {totalAtivos}</ThemedText>
        </View>
      </View>

      {erro ? (
        <ThemedView style={[styles.errorBox, { backgroundColor: isDark ? '#3a2020' : '#fff0ee' }]}>
          <ThemedText style={[styles.errorText, { color: isDark ? '#ffb4ab' : '#9d261d' }]}>
            {erro}
          </ThemedText>
        </ThemedView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  listHeader: {
    paddingHorizontal: 2,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
  },
  brandSubtitle: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  brand: {
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -1,
  },
  addButton: {
    minHeight: 38,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  searchBox: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    fontSize: 13,
    paddingVertical: 7,
  },
  clearSearch: {
    fontWeight: '600',
    fontSize: 11,
    paddingLeft: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statLabel: {
    fontSize: 9,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterItem: {
    flex: 1,
  },
  listTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  listCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  listCount: {
    fontSize: 11,
  },
  errorBox: {
    padding: 11,
    borderRadius: 9,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.75,
  },
});
