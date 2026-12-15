import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import Botao from '@/components/ui/botao';
import { FormInput } from '@/components/ui/input';
import { FormPassInput } from '@/components/ui/inputsenha';
import { useTheme } from '@/hooks/use-theme';
import { API_BASE_URL } from '@/lib/api-config';
import { api, setAuthToken } from '@/lib/axios';

interface LoginResponse {
  token?: string;
  accessToken?: string;
  access_token?: string;
  data?: {
    token?: string;
    accessToken?: string;
    access_token?: string;
  };
  erro?: string;
  message?: string | string[];
}

function extractToken(payload: LoginResponse): string | undefined {
  return (
    payload.token ??
    payload.accessToken ??
    payload.access_token ??
    payload.data?.token ??
    payload.data?.accessToken ??
    payload.data?.access_token
  );
}

function extractErrorMessage(error: unknown): string {
  if (isAxiosError<LoginResponse>(error)) {
    const data = error.response?.data;
    if (typeof data?.erro === 'string') return data.erro;
    if (Array.isArray(data?.message)) return data.message[0];
    if (typeof data?.message === 'string') return data.message;
    if (!error.response) {
      return `Não foi possível conectar à API (${API_BASE_URL}). Verifique se o endereço está acessível pelo aparelho.`;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Não foi possível entrar. Verifique suas credenciais e conexão.';
}

export default function Login() {
  const router = useRouter();
  const theme = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (isSubmitting) return;

    const normalizedEmail = email.trim();
    const nextEmailError = !normalizedEmail
      ? 'Informe seu e-mail'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
        ? 'Informe um e-mail válido'
        : undefined;

    const nextPasswordError = !password
      ? 'Informe sua senha'
      : password.length < 6
        ? 'A senha deve ter pelo menos 6 caracteres'
        : undefined;

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      return;
    }

    setIsSubmitting(true);
    try {
      await setAuthToken(null);

      const { data } = await api.post<LoginResponse>('/auth/login', {
        email: normalizedEmail,
        senha: password,
      });

      const receivedToken = extractToken(data);
      if (!receivedToken) {
        throw new Error('O servidor não retornou o token de acesso.');
      }

      await setAuthToken(receivedToken);
      router.replace('/ativos');
    } catch (error) {
      const msg = extractErrorMessage(error);
      setPassword('');
      setPasswordError(msg);
      Alert.alert('Falha no login', msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            <View
              style={[
                styles.card,
                { backgroundColor: theme.backgroundElement, borderColor: theme.border },
              ]}>
              <View style={styles.hero}>
                <Image
                  source={require('@/assets/logo/Logo Bat.jpeg')}
                  style={styles.logo}
                  resizeMode="contain"
                  accessibilityLabel="Logo do BAT"
                />
                <View>
                  <ThemedText style={styles.brand}>BAT</ThemedText>
                  <ThemedText themeColor="textSecondary" style={styles.brandCaption}>
                    GESTÃO DE ATIVOS
                  </ThemedText>
                </View>
              </View>

              <View style={styles.heading}>
                <ThemedText style={[styles.eyebrow, { color: theme.accent }]}>
                  PORTAL DE ACESSO
                </ThemedText>
                <ThemedText style={styles.title}>Bem-vindo de volta.</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.subtitle}>
                  Entre na sua conta para gerenciar seus ativos.
                </ThemedText>
              </View>

              <FormInput
                label="E-mail"
                placeholder="Digite seu e-mail"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError(undefined);
                }}
                error={emailError}
                returnKeyType="next"
                boxStyle={[
                  styles.fieldBox,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                ]}
              />

              <FormPassInput
                label="Senha"
                placeholder="Digite sua senha"
                isPassword
                textContentType="password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (passwordError) setPasswordError(undefined);
                }}
                error={passwordError}
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                boxStyle={[
                  styles.fieldBox,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                ]}
              />

              <View style={styles.submitButton}>
                <Botao
                  title={isSubmitting ? 'Entrando...' : 'Entrar'}
                  onPress={handleSubmit}
                  disabled={isSubmitting || !email.trim() || !password}
                />
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  card: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 12,
  },
  brand: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  brandCaption: {
    fontSize: 8,
    lineHeight: 12,
    letterSpacing: 0.8,
    fontWeight: '600',
  },
  heading: {
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  eyebrow: {
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 7,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  fieldBox: {
    borderRadius: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -2,
    marginBottom: 20,
  },
  rememberButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderRadius: 4,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    fontSize: 13,
  },
  submitButton: {
    width: '100%',
  },
});