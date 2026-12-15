import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { File as LocalFile } from 'expo-file-system';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AtivoSelect } from '@/components/ativos/AtivoSelect';
import { ThemedText } from '@/components/themed-text';
import { FormInput } from '@/components/ui/input';
import { useTheme } from '@/hooks/use-theme';
import { getAuthToken, setOnUnauthorized } from '@/lib/axios';
import {
  buscarCatalogosAtivo,
  cadastrarAtivo,
  enviarFotoAtivo,
  MAX_IMAGE_SIZE_BYTES,
  type CatalogoAtivo,
} from '@/services/ativos';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function parseValor(value: string) {
  const clean = value.replace(/[^\d,.-]/g, '');
  const normalized = clean.includes(',')
    ? clean.replace(/\./g, '').replace(',', '.')
    : clean;
  return Number(normalized);
}

function parseData(value: string): string | undefined {
  if (!value.trim()) return undefined;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) throw new Error('Use as datas no formato dd/mm/aaaa.');
  const [, dia, mes, ano] = match;
  const date = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
  if (
    date.getUTCDate() !== Number(dia) ||
    date.getUTCMonth() !== Number(mes) - 1 ||
    date.getUTCFullYear() !== Number(ano)
  ) {
    throw new Error('Informe uma data válida.');
  }
  return date.toISOString();
}

function opcoesCatalogo(lista: CatalogoAtivo[], id: 'idcategorias' | 'idsetor' | 'idlocalizacao') {
  return [
    { label: 'Selecione', value: '' },
    ...lista.map((item) => ({ label: item.nome, value: String(item[id]) })),
  ];
}

function nomeArquivoFoto(foto: ImagePicker.ImagePickerAsset) {
  const extensao =
    foto.mimeType === 'image/png'
      ? 'png'
      : foto.mimeType === 'image/webp'
        ? 'webp'
        : foto.mimeType === 'image/jpeg'
          ? 'jpg'
          : /\.(png|webp)$/i.exec(foto.fileName ?? foto.uri)?.[1]?.toLowerCase() ?? 'jpg';
  return `foto-ativo.${extensao}`;
}

export default function CadastrarAtivoScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [nome, setNome] = useState('');
  const [setor, setSetor] = useState('');
  const [localizacao, setLocalizacao] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [valor, setValor] = useState('');
  const [dataCompra, setDataCompra] = useState('');
  const [dataGarantia, setDataGarantia] = useState('');
  const [numeroSerie, setNumeroSerie] = useState('');
  const [descricao, setDescricao] = useState('');
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [categorias, setCategorias] = useState<CatalogoAtivo[]>([]);
  const [setores, setSetores] = useState<CatalogoAtivo[]>([]);
  const [localizacoes, setLocalizacoes] = useState<CatalogoAtivo[]>([]);
  const [carregandoCatalogos, setCarregandoCatalogos] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroCatalogos, setErroCatalogos] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setOnUnauthorized(() => router.replace('/'));
    let active = true;

    async function carregarCatalogos() {
      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace('/');
          return;
        }
        const dados = await buscarCatalogosAtivo(token);
        if (!active) return;
        setCategorias(dados.categorias);
        setSetores(dados.setores);
        setLocalizacoes(dados.localizacoes);
      } catch (error) {
        console.error('Erro ao carregar catálogos do ativo:', error);
        if (active) {
          setErroCatalogos(
            error instanceof Error ? error.message : 'Não foi possível carregar os catálogos.',
          );
        }
      } finally {
        if (active) setCarregandoCatalogos(false);
      }
    }

    void carregarCatalogos();
    return () => {
      active = false;
      setOnUnauthorized(null);
    };
  }, [router]);

  async function selecionarFoto(usarCamera: boolean) {
    try {
      if (usarCamera) {
        const permissao = await ImagePicker.requestCameraPermissionsAsync();
        if (!permissao.granted) {
          Alert.alert('Permissão necessária', 'Libere o acesso à câmera para fotografar o ativo.');
          return;
        }
      }
      const resultado = usarCamera
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.85,
          });
      if (resultado.canceled) return;

      const selecionada = resultado.assets[0];
      if (selecionada.fileSize && selecionada.fileSize > MAX_IMAGE_SIZE_BYTES) {
        Alert.alert('Imagem muito grande', 'Escolha uma imagem de até 5 MB.');
        return;
      }
      if (selecionada.mimeType && !IMAGE_TYPES.includes(selecionada.mimeType)) {
        Alert.alert('Formato inválido', 'Use uma imagem JPG, PNG ou WEBP.');
        return;
      }
      setFoto(selecionada);
      setErro(null);
    } catch (error) {
      console.error('Erro ao selecionar foto do ativo:', error);
      Alert.alert(
        'Não foi possível abrir as fotos',
        error instanceof Error ? error.message : 'Tente novamente.',
      );
    }
  }

  function abrirSeletorDeFoto() {
    if (Platform.OS === 'web') {
      void selecionarFoto(false);
      return;
    }
    Alert.alert('Foto do ativo', 'Escolha como deseja adicionar a imagem.', [
      { text: 'Tirar foto', onPress: () => void selecionarFoto(true) },
      { text: 'Escolher da galeria', onPress: () => void selecionarFoto(false) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }

  async function salvarAtivo() {
    setErro(null);
    const nomeLimpo = nome.trim();
    const valorNumerico = parseValor(valor);

    if (!nomeLimpo) {
      setErro('Informe o nome do ativo.');
      return;
    }
    if (!valor.trim() || !Number.isFinite(valorNumerico) || valorNumerico < 0) {
      setErro('Informe um valor válido e não negativo.');
      return;
    }
    if (!categoriaId || !Number.isInteger(Number(categoriaId))) {
      setErro('Selecione uma categoria.');
      return;
    }

    let compra: string | undefined;
    let garantia: string | undefined;
    try {
      compra = parseData(dataCompra);
      garantia = parseData(dataGarantia);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Verifique as datas informadas.');
      return;
    }

    setSalvando(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.replace('/');
        return;
      }

      const novoAtivo = await cadastrarAtivo(token, {
        nome: nomeLimpo,
        valor: valorNumerico,
        idcategorias: Number(categoriaId),
        ...(setor && { setor }),
        ...(localizacao && { localizacao }),
        ...(descricao.trim() && { descricao: descricao.trim() }),
        ...(numeroSerie.trim() && { numero_serie: numeroSerie.trim() }),
        ...(compra && { data_compra: compra }),
        ...(garantia && { data_garantia: garantia }),
      });

      if (foto) {
        try {
          const arquivo =
            foto.file ??
            (foto.uri.startsWith('file:') ? new LocalFile(foto.uri) : undefined);
          if (!arquivo) {
            throw new Error('Não foi possível acessar a imagem selecionada.');
          }
          await enviarFotoAtivo(token, novoAtivo.idativos, arquivo, nomeArquivoFoto(foto));
        } catch (uploadError) {
          const mensagem =
            uploadError instanceof Error ? uploadError.message : 'Não foi possível enviar a foto.';
          Alert.alert('Ativo cadastrado sem foto', mensagem);
          router.replace('/ativos');
          return;
        }
      }

      Alert.alert('Ativo cadastrado', 'O ativo foi criado com sucesso.');
      router.replace('/ativos');
    } catch (error) {
      console.error('Erro ao cadastrar ativo:', error);
      setErro(error instanceof Error ? error.message : 'Não foi possível cadastrar o ativo.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={17} tintColor={theme.accentBlue} />
          <ThemedText style={{ color: theme.accentBlue }}>Ativos</ThemedText>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>
        <ThemedText style={styles.title}>Cadastrar novo ativo</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          Informe os dados principais para registrar o item.
        </ThemedText>

        <FormInput
          label="Nome do ativo"
          placeholder="Ex: Notebook Dell"
          value={nome}
          onChangeText={setNome}
          maxLength={100}
          autoCapitalize="sentences"
        />

        <View style={styles.row}>
          <View style={styles.column}>
            <ThemedText style={styles.fieldLabel}>Setor</ThemedText>
            <AtivoSelect
              accessibilityLabel="Selecionar setor"
              options={opcoesCatalogo(setores, 'idsetor')}
              selected={setor ? String(setores.find((item) => item.nome === setor)?.idsetor ?? '') : ''}
              onSelect={(value) => setSetor(setores.find((item) => String(item.idsetor) === value)?.nome ?? '')}
            />
          </View>
          <View style={styles.column}>
            <ThemedText style={styles.fieldLabel}>Localização</ThemedText>
            <AtivoSelect
              accessibilityLabel="Selecionar localização"
              options={opcoesCatalogo(localizacoes, 'idlocalizacao')}
              selected={
                localizacao
                  ? String(localizacoes.find((item) => item.nome === localizacao)?.idlocalizacao ?? '')
                  : ''
              }
              onSelect={(value) =>
                setLocalizacao(
                  localizacoes.find((item) => String(item.idlocalizacao) === value)?.nome ?? '',
                )
              }
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.column}>
            <ThemedText style={styles.fieldLabel}>Categoria *</ThemedText>
            <AtivoSelect
              accessibilityLabel="Selecionar categoria"
              options={opcoesCatalogo(categorias, 'idcategorias')}
              selected={categoriaId}
              onSelect={setCategoriaId}
            />
          </View>
          <View style={styles.column}>
            <FormInput
              label="Valor"
              placeholder="Ex: 2.999,99"
              value={valor}
              onChangeText={setValor}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {carregandoCatalogos ? (
          <ActivityIndicator color={theme.accent} style={styles.catalogLoader} />
        ) : erroCatalogos ? (
          <ThemedText style={{ color: theme.danger, fontSize: 11 }}>{erroCatalogos}</ThemedText>
        ) : null}

        <View style={styles.row}>
          <View style={styles.column}>
            <FormInput
              label="Data de compra"
              placeholder="dd/mm/aaaa"
              value={dataCompra}
              onChangeText={setDataCompra}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </View>
          <View style={styles.column}>
            <FormInput
              label="Data da garantia"
              placeholder="dd/mm/aaaa"
              value={dataGarantia}
              onChangeText={setDataGarantia}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </View>
        </View>

        <FormInput
          label="Número de série"
          placeholder="Ex: SN123456"
          value={numeroSerie}
          onChangeText={setNumeroSerie}
          maxLength={64}
        />

        <FormInput
          label="Descrição"
          placeholder="Ex: 16 GB de RAM, processador i5..."
          value={descricao}
          onChangeText={setDescricao}
          multiline
          maxLength={1000}
          style={styles.descriptionInput}
        />

        <ThemedText style={styles.fieldLabel}>Foto do ativo (máximo 5 MB)</ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={abrirSeletorDeFoto}
          disabled={salvando}
          style={[
            styles.photoPicker,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          {foto ? (
            <Image source={{ uri: foto.uri }} contentFit="cover" style={styles.preview} />
          ) : (
            <View style={[styles.photoIcon, { backgroundColor: theme.backgroundSelected }]}>
              <SymbolView name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }} size={18} tintColor={theme.accent} />
            </View>
          )}
          <View style={styles.photoCopy}>
            <ThemedText style={styles.photoTitle}>{foto?.fileName ?? 'Adicionar foto'}</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.photoHint}>
              {foto ? 'Toque para trocar a imagem' : 'Toque para escolher JPG, PNG ou WEBP'}
            </ThemedText>
          </View>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={17} tintColor={theme.textSecondary} />
        </Pressable>
        {foto ? (
          <Pressable onPress={() => setFoto(null)} style={styles.removePhoto}>
            <ThemedText style={{ color: theme.danger, fontSize: 10 }}>Remover foto</ThemedText>
          </Pressable>
        ) : null}

        {erro ? <ThemedText style={[styles.formError, { color: theme.danger }]}>{erro}</ThemedText> : null}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: theme.background, borderTopColor: theme.border }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          disabled={salvando}
          style={[styles.cancelButton, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <ThemedText style={styles.cancelText}>Cancelar</ThemedText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void salvarAtivo()}
          disabled={salvando || carregandoCatalogos || Boolean(erroCatalogos)}
          style={[
            styles.saveButton,
            { backgroundColor: theme.accent },
            (salvando || carregandoCatalogos || Boolean(erroCatalogos)) && styles.disabled,
          ]}>
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <ThemedText style={styles.saveText}>Salvar ativo</ThemedText>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 20,
    minHeight: 34,
    justifyContent: 'center',
  },
  backButton: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 18,
  },
  title: {
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 17,
  },
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  column: {
    flex: 1,
    minWidth: 0,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 7,
  },
  catalogLoader: {
    paddingVertical: 6,
  },
  descriptionInput: {
    minHeight: 62,
    textAlignVertical: 'top',
  },
  photoPicker: {
    minHeight: 62,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  photoIcon: {
    width: 35,
    height: 35,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCopy: {
    flex: 1,
    minWidth: 0,
  },
  photoTitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  photoHint: {
    fontSize: 9,
    marginTop: 2,
  },
  preview: {
    width: 39,
    height: 39,
    borderRadius: 8,
  },
  removePhoto: {
    alignSelf: 'flex-end',
    paddingVertical: 5,
  },
  formError: {
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    minHeight: 42,
    minWidth: 78,
    borderWidth: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelText: {
    fontSize: 11,
    fontWeight: '600',
  },
  saveButton: {
    minHeight: 42,
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disabled: {
    opacity: 0.6,
  },
});
