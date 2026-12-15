import { SymbolView } from 'expo-symbols';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { getAtivoImageUrl, type Ativo } from '@/services/ativos';

type AtivoCardProps = {
  ativo: Ativo;
  onPress: () => void;
};

const STATUS_STYLES: Record<
  string,
  { label: string; color: string; background: string; lightColor: string; lightBackground: string }
> = {
  disponivel: {
    label: 'Disponível', color: '#18D98B', background: '#073F39',
    lightColor: '#13804a', lightBackground: '#e8f7ee',
  },
  em_uso: {
    label: 'Em Uso', color: '#76C5FF', background: '#123E68',
    lightColor: '#1767b2', lightBackground: '#e8f2fc',
  },
  EM_USO: {
    label: 'Em Uso', color: '#76C5FF', background: '#123E68',
    lightColor: '#1767b2', lightBackground: '#e8f2fc',
  },
  manutencao: {
    label: 'Manutenção', color: '#FFD166', background: '#514019',
    lightColor: '#9a6700', lightBackground: '#fff5d8',
  },
  descarte: {
    label: 'Descartado', color: '#FF8585', background: '#512B36',
    lightColor: '#b42318', lightBackground: '#ffebe9',
  },
};

export function AtivoCard({ ativo, onPress }: AtivoCardProps) {
  const theme = useTheme();
  const imageUrl = getAtivoImageUrl(ativo.foto);
  const isDark = theme.background === '#0D2A47';
  const status = ativo.status ? STATUS_STYLES[ativo.status] : undefined;
  const statusLabel = status?.label ?? ativo.status ?? 'Indefinido';
  const statusColor = status ? (isDark ? status.color : status.lightColor) : theme.textSecondary;
  const statusBackground = status
    ? isDark
      ? status.background
      : status.lightBackground
    : theme.backgroundSelected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ativo ${ativo.nome}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        pressed && styles.pressed,
      ]}>
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`Foto de ${ativo.nome}`}
          style={[styles.image, { borderColor: theme.border }]}
        />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: theme.backgroundSelected }]}>
          <SymbolView
            name={{ ios: 'desktopcomputer', android: 'devices', web: 'devices' }}
            size={21}
            tintColor={theme.accentBlue}
          />
        </View>
      )}

      <View style={styles.titleColumn}>
        <ThemedText style={styles.name} numberOfLines={1}>{ativo.nome}</ThemedText>
        <ThemedText style={[styles.category, { color: theme.textSecondary }]} numberOfLines={1}>
          {ativo.categoria?.nome || 'Sem categoria'}
          {ativo.idativos ? ` · AT-${ativo.idativos}` : ''}
        </ThemedText>
      </View>

      <View style={[styles.statusBadge, { backgroundColor: statusBackground }]}>
        <Text style={[styles.statusText, { color: statusColor }]} numberOfLines={1}>
          {statusLabel}
        </Text>
      </View>

      
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={17}
          tintColor={theme.accentBlue}
        />
      </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 9,
  },
  image: {
    width: 48,
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#d9dde4',
  },
  imagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleColumn: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  category: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    maxWidth: 84,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '700',
  },
  description: {
    fontSize: 12,
    lineHeight: 17,
  },
  detail: {
    fontSize: 11,
    lineHeight: 16,
  },
  detailValue: {
    fontWeight: '600',
  },
  assetId: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    marginTop: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
  },
  priceBlock: {
    minWidth: 66,
  },
  priceLabel: {
    fontSize: 10,
  },
  price: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  actions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 5,
  },
  actionButton: {
    minWidth: 29,
    height: 31,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  deleteText: {
    fontSize: 9,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.72,
  },
});
