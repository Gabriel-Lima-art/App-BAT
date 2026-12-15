import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { File as LocalFile } from 'expo-file-system';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTopBar } from '@/components/AppTopBar';
import { ExternalLink } from '@/components/external-link';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/input';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api-error';
import { getAuthToken, setAuthToken, setOnUnauthorized } from '@/lib/axios';
import {
  atualizarFotoPerfil,
  atualizarPerfilUsuario,
  buscarPerfilUsuario,
  getPerfilImageUrl,
  type PerfilUsuario,
} from '@/services/gestao';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const LINKS_EXTERNOS = [
  { rotulo: 'GitHub', url: 'https://github.com/Gabriel-Lima-art' },
  {
    rotulo: 'LinkedIn',
    url: 'https://www.linkedin.com/in/gabriel-lima-monteiro-3b9424452/',
  },
] as const;

function nomeArquivo(foto: ImagePicker.ImagePickerAsset) {
  const extensao =
    foto.mimeType === 'image/png'
      ? 'png'
      : foto.mimeType === 'image/webp'
        ? 'webp'
        : foto.mimeType === 'image/jpeg'
          ? 'jpg'
          : /\.(png|webp)$/i.exec(foto.fileName ?? foto.uri)?.[1]?.toLowerCase() ?? 'jpg';
  return `foto-perfil.${extensao}`;
}

export default function ConfiguracoesScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [setor, setSetor] = useState('');
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setOnUnauthorized(() => router.replace('/'));
    let active = true;

    async function carregarPerfil() {
      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace('/');
          return;
        }
        const dados = await buscarPerfilUsuario();
        if (!active) return;
        setPerfil(dados);
        setNome(dados.nome);
        setEmail(dados.email);
        setSetor(dados.setor ?? '');
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
        if (active) setErro(getApiErrorMessage(error, 'Não foi possível carregar o perfil.'));
      } finally {
        if (active) setCarregando(false);
      }
    }

    void carregarPerfil();
    return () => {
      active = false;
      setOnUnauthorized(null);
    };
  }, [router]);

  async function selecionarFoto() {
    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });
      if (resultado.canceled) return;
      const selecionada = resultado.assets[0];
      if (selecionada.fileSize && selecionada.fileSize > MAX_IMAGE_SIZE_BYTES) {
        setErro('A imagem não pode ultrapassar 5 MB.');
        return;
      }
      if (selecionada.mimeType && !IMAGE_TYPES.includes(selecionada.mimeType)) {
        setErro('Escolha uma imagem JPG, PNG ou WEBP.');
        return;
      }
      setFoto(selecionada);
      setErro(null);
    } catch (error) {
      console.error('Erro ao selecionar foto do perfil:', error);
      setErro(getApiErrorMessage(error, 'Não foi possível abrir as fotos.'));
    }
  }

  async function salvarPerfil() {
    if (!nome.trim() || !email.trim()) {
      setErro('Nome e e-mail são obrigatórios.');
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const resposta = await atualizarPerfilUsuario({
        nome: nome.trim(),
        email: email.trim(),
        setor: setor.trim(),
      });
      setPerfil(resposta.data);

      if (foto) {
        const arquivo =
          foto.file ??
          (foto.uri.startsWith('file:') ? new LocalFile(foto.uri) : undefined);
        if (!arquivo) {
          throw new Error('Os dados foram atualizados, mas não foi possível acessar a imagem selecionada.');
        }
        try {
          const respostaFoto = await atualizarFotoPerfil(arquivo, nomeArquivo(foto));
          setPerfil(respostaFoto.data);
          setFoto(null);
        } catch (error) {
          console.error('Erro ao enviar a foto do perfil:', error);
          throw new Error(`Os dados foram atualizados, mas a foto não foi enviada: ${getApiErrorMessage(error, 'Não foi possível enviar a foto.')}`);
        }
      }

      Alert.alert('Perfil atualizado', 'Suas configurações foram salvas.');
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      setErro(getApiErrorMessage(error, 'Não foi possível atualizar o perfil.'));
    } finally {
      setSalvando(false);
    }
  }

  function confirmarSaida() {
    Alert.alert('Sair da conta', 'Deseja encerrar sua sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void setAuthToken(null).then(() => router.replace('/'));
        },
      },
    ]);
  }

  const fotoPerfil = foto?.uri ?? getPerfilImageUrl(perfil?.foto);
  const iniciais = (perfil?.nome ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join('');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppTopBar />
      {carregando ? (
        <View style={styles.loader}>
          <ActivityIndicator color={theme.accent} />
          <ThemedText themeColor="textSecondary" style={styles.loadingText}>Carregando perfil...</ThemedText>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled">
            <View style={styles.heading}>
              <ThemedText themeColor="textSecondary" style={styles.eyebrow}>CONTA</ThemedText>
              <ThemedText style={styles.title}>Configurações</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.subtitle}>
                Mantenha seus dados de perfil atualizados.
              </ThemedText>
            </View>

            <View style={[styles.profileCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <View style={styles.profileHeader}>
                <View style={[styles.avatar, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]}>
                  {fotoPerfil ? (
                    <Image source={{ uri: fotoPerfil }} contentFit="cover" style={styles.avatarImage} />
                  ) : (
                    <ThemedText style={[styles.initials, { color: theme.accentBlue }]}>{iniciais || 'US'}</ThemedText>
                  )}
                </View>
                <View style={styles.profileCopy}>
                  <ThemedText style={styles.profileName}>{perfil?.nome}</ThemedText>
                  <ThemedText themeColor="textSecondary" style={styles.profileEmail}>{perfil?.email}</ThemedText>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => void selecionarFoto()}
                disabled={salvando}
                style={({ pressed }) => [styles.photoButton, { borderColor: theme.border }, pressed && styles.pressed]}>
                <SymbolView
                  name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
                  size={16}
                  tintColor={theme.accentBlue}
                />
                <ThemedText style={[styles.photoButtonText, { color: theme.accentBlue }]}>
                  {foto ? 'Trocar foto selecionada' : 'Escolher foto'}
                </ThemedText>
              </Pressable>
              <ThemedText themeColor="textSecondary" style={styles.photoHint}>
                JPG, PNG ou WEBP, até 5 MB.
              </ThemedText>
            </View>

            <View style={[styles.formCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <ThemedText style={styles.sectionTitle}>Informações pessoais</ThemedText>
              <FormInput
                label="Nome"
                value={nome}
                onChangeText={setNome}
                maxLength={100}
                autoCapitalize="words"
              />
              <FormInput
                label="E-mail"
                value={email}
                onChangeText={setEmail}
                maxLength={100}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <FormInput
                label="Setor"
                value={setor}
                onChangeText={setSetor}
                maxLength={50}
                placeholder="Informe seu setor (opcional)"
              />
              <View style={[styles.permissionBox, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText themeColor="textSecondary" style={styles.permissionLabel}>PERMISSÃO</ThemedText>
                <ThemedText style={styles.permissionText}>
                  {perfil?.permissoes?.join(', ') || 'Não informada'}
                </ThemedText>
              </View>
              {erro ? <Text style={[styles.errorText, { color: theme.danger }]}>{erro}</Text> : null}
              <Pressable
                accessibilityRole="button"
                onPress={() => void salvarPerfil()}
                disabled={salvando}
                style={({ pressed }) => [
                  styles.saveButton,
                  { backgroundColor: theme.accent },
                  pressed && styles.pressed,
                  salvando && styles.disabled,
                ]}>
                <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={17} tintColor="#fff" />
                <Text style={styles.saveButtonText}>{salvando ? 'Salvando...' : 'Salvar alterações'}</Text>
              </Pressable>
            </View>

            <View style={[styles.aboutCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <ThemedText style={styles.sectionTitle}>Sobre o projeto</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.aboutCopy}>
                Desenvolvido por Gabriel no programa ITTA da Tijuca Alimentos, 2026.
              </ThemedText>
              <View style={styles.externalLinks}>
                {LINKS_EXTERNOS.map((link) => (
                  <ExternalLink key={link.rotulo} href={link.url} asChild>
                    <Pressable
                      accessibilityRole="link"
                      style={({ pressed }) => [
                        styles.externalLink,
                        { borderColor: theme.border, backgroundColor: theme.backgroundSelected },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText style={[styles.externalLinkText, { color: theme.accentBlue }]}>
                        {link.rotulo}
                      </ThemedText>
                      <SymbolView
                        name={{ ios: 'arrow.up.right', android: 'open_in_new', web: 'open_in_new' }}
                        size={13}
                        tintColor={theme.accentBlue}
                      />
                    </Pressable>
                  </ExternalLink>
                ))}
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={confirmarSaida}
              style={({ pressed }) => [
                styles.logoutButton,
                { borderColor: `${theme.danger}55`, backgroundColor: `${theme.danger}10` },
                pressed && styles.pressed,
              ]}>
              <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} size={17} tintColor={theme.danger} />
              <Text style={[styles.logoutText, { color: theme.danger }]}>Sair da conta</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 13 },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 36, gap: 14 },
  heading: { gap: 3, marginBottom: 4 },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  profileCard: { borderWidth: 1, borderRadius: 16, padding: 15 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 62, height: 62, borderWidth: 1, borderRadius: 31, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%' },
  initials: { fontSize: 20, fontWeight: '800' },
  profileCopy: { flex: 1, gap: 4 },
  profileName: { fontSize: 16, fontWeight: '800' },
  profileEmail: { fontSize: 12 },
  photoButton: { minHeight: 39, borderWidth: 1, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14 },
  photoButtonText: { fontSize: 12, fontWeight: '700' },
  photoHint: { fontSize: 10, textAlign: 'center', marginTop: 6 },
  formCard: { borderWidth: 1, borderRadius: 16, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 15 },
  permissionBox: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 15, gap: 3 },
  permissionLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.9 },
  permissionText: { fontSize: 13, fontWeight: '700' },
  aboutCard: { borderWidth: 1, borderRadius: 16, padding: 16 },
  aboutCopy: { fontSize: 13, lineHeight: 19, marginTop: -7 },
  externalLinks: { flexDirection: 'row', gap: 9, marginTop: 14 },
  externalLink: { flex: 1, minHeight: 42, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  externalLinkText: { fontSize: 12, fontWeight: '800' },
  errorText: { fontSize: 12, lineHeight: 17, marginBottom: 12 },
  saveButton: { minHeight: 45, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  logoutButton: { minHeight: 46, borderWidth: 1, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 13, fontWeight: '800' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
});
