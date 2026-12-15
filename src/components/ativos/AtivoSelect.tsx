import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';

type AtivoSelectOption = {
  label: string;
  value: string;
};

type AtivoSelectProps = {
  accessibilityLabel: string;
  options: AtivoSelectOption[];
  selected: string;
  onSelect: (value: string) => void;
};

export function AtivoSelect({
  accessibilityLabel,
  options,
  selected,
  onSelect,
}: AtivoSelectProps) {
  const [aberto, setAberto] = useState(false);
  const theme = useTheme();
  const selectedOption = options.find((option) => option.value === selected);

  function selecionar(value: string) {
    onSelect(value);
    setAberto(false);
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ expanded: aberto }}
        onPress={() => setAberto(true)}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: theme.field, borderColor: theme.border },
          pressed && styles.pressed,
        ]}>
        <ThemedText style={styles.triggerText} numberOfLines={1}>
          {selectedOption?.label ?? options[0]?.label ?? 'Selecionar'}
        </ThemedText>
        <ThemedText style={styles.chevron} themeColor="textSecondary">
          ⌄
        </ThemedText>
      </Pressable>

      <Modal
        animationType="fade"
        transparent
        visible={aberto}
        onRequestClose={() => setAberto(false)}>
        <View style={styles.overlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fechar opções"
            onPress={() => setAberto(false)}
            style={StyleSheet.absoluteFill}
          />
          <ThemedView type="backgroundElement" style={styles.panel}>
            <ThemedText style={styles.panelTitle}>{accessibilityLabel}</ThemedText>
            <ScrollView showsVerticalScrollIndicator={false}>
              {options.map((option) => {
                const active = option.value === selected;
                return (
                  <Pressable
                    key={`${accessibilityLabel}-${option.value || 'all'}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => selecionar(option.value)}
                    style={({ pressed }) => [
                      styles.option,
                      active && { backgroundColor: theme.backgroundSelected },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText
                      style={[
                        styles.optionText,
                        active ? { color: theme.accent, fontWeight: '700' } : undefined,
                      ]}>
                      {option.label}
                    </ThemedText>
                    {active ? <ThemedText style={{ color: theme.accent }}>✓</ThemedText> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAberto(false)}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <ThemedText style={[styles.closeText, { color: theme.accent }]}>Fechar</ThemedText>
            </Pressable>
          </ThemedView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    width: '100%',
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  triggerText: {
    flex: 1,
    fontSize: 13,
  },
  chevron: {
    fontSize: 18,
    lineHeight: 20,
  },
  overlay: {
    flex: 1,
    padding: 22,
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  panel: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 440,
    maxHeight: '75%',
    padding: 16,
    borderRadius: 16,
    gap: 10,
  },
  panelTitle: {
    fontSize: 17,
    fontWeight: '700',
    paddingBottom: 8,
  },
  option: {
    minHeight: 46,
    borderRadius: 9,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionText: {
    fontSize: 14,
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ffffff22',
  },
  closeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
