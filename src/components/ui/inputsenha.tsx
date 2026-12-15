import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type StyleProp,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/hooks/use-theme';

interface IFormInputProps extends TextInputProps {
  label?: string;
  error?: string;
  isPassword?: boolean;
  boxStyle?: StyleProp<ViewStyle>;
}

export function FormPassInput({
  label,
  error,
  isPassword = false,
  secureTextEntry,
  placeholderTextColor,
  boxStyle,
  style,
  ...rest
}: IFormInputProps) {
  const theme = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const shouldHideText = isPassword ? !showPassword : Boolean(secureTextEntry);

  return (
    <View style={styles.wrapper}>
      {label && <Text style={[styles.label, { color: theme.text }]}>{label}</Text>}
      <View
        style={[
          styles.box,
          {
            backgroundColor: theme.field,
            borderColor: error ? theme.danger : theme.border,
          },
          boxStyle,
          isFocused && !error && { borderColor: theme.accent },
          error ? { borderColor: theme.danger } : null,
        ]}
      >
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
          secureTextEntry={shouldHideText}
          autoCapitalize={isPassword ? 'none' : rest.autoCapitalize}
          autoCorrect={isPassword ? false : rest.autoCorrect}
          placeholderTextColor={placeholderTextColor ?? theme.textSecondary}
          selectionColor={theme.accent}
          style={[styles.input, { color: theme.text }, style]}
        />

        {isPassword && (
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            style={styles.toggleButton}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={theme.textSecondary}
            />
          </Pressable>
        )}
      </View>
      {error && <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { marginBottom: 8, fontWeight: '600' },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 9,
  },
  input: { flex: 1, padding: 14 },
  toggleButton: { paddingHorizontal: 12, paddingVertical: 10 },
  error: { marginTop: 6, fontSize: 12 },
});