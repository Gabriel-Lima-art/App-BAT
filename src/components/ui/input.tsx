import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
  View,
} from 'react-native';

import { useTheme } from '@/hooks/use-theme';

interface FormInputProps extends TextInputProps {
  label?: string;
  error?: string;
  boxStyle?: StyleProp<ViewStyle>;
}

export function FormInput({
  label,
  error,
  placeholderTextColor,
  boxStyle,
  style,
  ...rest
}: FormInputProps) {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label && <Text style={[styles.label, { color: theme.text }]}>{label}</Text>}
      <View
        style={[
          styles.box,
          { backgroundColor: theme.field, borderColor: theme.border },
          boxStyle,
          isFocused && { borderColor: theme.accent },
          error ? { borderColor: theme.danger } : null,
        ]}>
        <TextInput
          {...rest}
          onFocus={(event) => {
            setIsFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            rest.onBlur?.(event);
          }}
          placeholderTextColor={placeholderTextColor ?? theme.textSecondary}
          selectionColor={theme.accent}
          style={[styles.input, { color: theme.text }, style]}
        />
      </View>
      {error && <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { marginBottom: 8, fontWeight: '600' },
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 9 },
  input: { flex: 1, padding: 14 },
  error: { marginTop: 6, fontSize: 12 },
});