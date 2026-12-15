import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppTopBar } from '@/components/AppTopBar';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api-error';
import { getAuthToken, setOnUnauthorized } from '@/lib/axios';
import {
  atualizarCategoria,
  buscarCategorias,
  buscarPerfilUsuario,
  criarCategoria,
  inativarCategoria,
  type Categoria,
} from '@/services/gestao';

type ModalCategoria = 'criar' | 'editar' | 'inativar' | null;

export default function CategoriasScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalCategoria>(null);
  const [selecionada, setSelecionada] = useState<Categoria | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');

  useEffect(() => {
    setOnUnauthorized(() => router.replace('/'));
    return () => setOnUnauthorized(null);
  }, [router]);

  const carregarCategorias = useCallback(
    async (refresh = false) => {
      if (refresh) setAtualizando(true);
      else setCarregando(true);
      setErro(null);

      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace('/');
          return;
        }
        const perfil = await buscarPerfilUsuario();
        const permissoes = perfil.permissoes.map((permissao) =>
          permissao.toUpperCase().replace(/_/g, '-'),
        );
        if (!['ADMIN', 'OPERADOR', 'SUPER-ADMIN'].some((role) => permissoes.includes(role))) {
          setCategorias([]);
          setErro('A gestão de categorias está disponível apenas para administradores e operadores.');
          return;
        }
        setCategorias(await buscarCategorias());
      } catch (error) {
        console.error('Erro ao carregar categorias:', error);
        setErro(getApiErrorMessage(error, 'Não foi possível carregar as categorias.'));
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [router],
  );

  useFocusEffect(
    useCallback(() => {
      void carregarCategorias();
    }, [carregarCategorias]),
  );

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase();
    return categorias.filter((categoria) =>
      [categoria.nome, categoria.descricao]
        .filter((valor): valor is string => typeof valor === 'string')
        .some((valor) => valor.toLocaleLowerCase().includes(termo)),
    );
  }, [busca, categorias]);

  function abrirModal(tipo: Exclude<ModalCategoria, null>, categoria?: Categoria) {
    setSelecionada(categoria ?? null);
    setNome(categoria?.nome ?? '');
    setDescricao(categoria?.descricao ?? '');
    setModal(tipo);
  }

  function fecharModal() {
    setModal(null);
    setSelecionada(null);
  }

  async function salvarCategoria() {
    if (!nome.trim()) {
      setErro('Informe o nome da categoria.');
      return;
    }

    setSalvando(true);
    try {
      const dados = { nome: nome.trim(), descricao: descricao.trim() };
      if (modal === 'editar' && selecionada) {
        await atualizarCategoria(selecionada.idcategorias, dados);
      } else {
        await criarCategoria(dados);
      }
      fecharModal();
      await carregarCategorias(true);
    } catch (error) {
      console.error('Erro ao salvar categoria:', error);
      setErro(getApiErrorMessage(error, 'Não foi possível salvar a categoria.'));
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarInativacao() {
    if (!selecionada) return;
    setSalvando(true);
    try {
      await inativarCategoria(selecionada.idcategorias);
      fecharModal();
      await carregarCategorias(true);
    } catch (error) {
      console.error('Erro ao inativar categoria:', error);
      setErro(getApiErrorMessage(error, 'Não foi possível inativar a categoria.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppTopBar />
      <FlatList
        data={filtradas}
        keyExtractor={(item) => String(item.idcategorias)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => void carregarCategorias(true)}
            tintColor={theme.accent}
            colors={[theme.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headingRow}>
              <View style={styles.headingCopy}>
                <ThemedText style={styles.eyebrow} themeColor="textSecondary">CATÁLOGO</ThemedText>
                <ThemedText style={styles.title}>Categorias</ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => abrirModal('criar')}
                style={({ pressed }) => [styles.primaryButton, { backgroundColor: theme.accent }, pressed && styles.pressed]}>
                <Text style={styles.primaryButtonText}>+ Nova</Text>
              </Pressable>
            </View>
            <ThemedText themeColor="textSecondary" style={styles.subtitle}>
              Organize os ativos por tipo e acompanhe os itens de cada grupo.
            </ThemedText>
            <TextInput
              accessibilityLabel="Filtrar categorias"
              placeholder="Filtrar por nome ou descrição..."
              placeholderTextColor={theme.textSecondary}
              value={busca}
              onChangeText={setBusca}
              style={[styles.search, { backgroundColor: theme.backgroundElement, borderColor: theme.border, color: theme.text }]}
            />
            <View style={[styles.summary, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <ThemedText themeColor="textSecondary" style={styles.summaryLabel}>CATEGORIAS ATIVAS</ThemedText>
              <ThemedText style={styles.summaryValue}>{categorias.length}</ThemedText>
            </View>
            {erro ? (
              <Text style={[styles.errorText, { color: theme.danger }]}>{erro}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            {carregando ? (
              <ActivityIndicator color={theme.accent} />
            ) : (
              <ThemedText themeColor="textSecondary" style={styles.emptyText}>
                {erro ? 'Não foi possível carregar as categorias.' : busca ? 'Nenhuma categoria corresponde à busca.' : 'Nenhuma categoria encontrada.'}
              </ThemedText>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.categoryCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={styles.cardHeading}>
              <View style={[styles.categoryIcon, { backgroundColor: `${theme.accent}18` }]}>
                <Text style={[styles.categoryIconText, { color: theme.accent }]}>#</Text>
              </View>
              <View style={styles.categoryCopy}>
                <ThemedText style={styles.categoryName}>{item.nome}</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.categoryDescription}>
                  {item.descricao?.trim() || 'Sem descrição'}
                </ThemedText>
              </View>
              <View style={[styles.countBadge, { backgroundColor: theme.backgroundSelected }]}>
                <ThemedText style={[styles.countText, { color: theme.accentBlue }]}>
                  {item._count?.ativos ?? 0}
                </ThemedText>
              </View>
            </View>
            <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
              <ThemedText themeColor="textSecondary" style={styles.assetCount}>
                {(item._count?.ativos ?? 0) === 1 ? '1 ativo vinculado' : `${item._count?.ativos ?? 0} ativos vinculados`}
              </ThemedText>
              {item.idcategorias !== 1 ? (
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${item.nome}`}
                    onPress={() => abrirModal('editar', item)}
                    style={({ pressed }) => [styles.secondaryButton, { borderColor: theme.border }, pressed && styles.pressed]}>
                    <ThemedText style={{ color: theme.accentBlue, fontSize: 12, fontWeight: '700' }}>Editar</ThemedText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Excluir ${item.nome}`}
                    onPress={() => abrirModal('inativar', item)}
                    style={({ pressed }) => [styles.deleteButton, { borderColor: `${theme.danger}55`, backgroundColor: `${theme.danger}12` }, pressed && styles.pressed]}>
                    <Text style={{ color: theme.danger, fontSize: 12, fontWeight: '700' }}>Excluir</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        )}
      />

      <Modal transparent visible={modal !== null} animationType="fade" onRequestClose={fecharModal}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            {modal === 'inativar' ? (
              <>
                <ThemedText style={styles.modalTitle}>Excluir categoria</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.modalCopy}>
                  A categoria “{selecionada?.nome}” será inativada. Os ativos vinculados passarão para “Sem categoria”.
                </ThemedText>
              </>
            ) : (
              <>
                <ThemedText style={styles.modalTitle}>{modal === 'editar' ? 'Editar categoria' : 'Nova categoria'}</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.modalCopy}>
                  Informe os dados para manter o catálogo organizado.
                </ThemedText>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Nome da categoria</Text>
                <TextInput
                  accessibilityLabel="Nome da categoria"
                  value={nome}
                  onChangeText={setNome}
                  maxLength={100}
                  autoCapitalize="sentences"
                  placeholder="Ex.: Notebook"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.modalInput, { backgroundColor: theme.field, borderColor: theme.border, color: theme.text }]}
                />
                <Text style={[styles.inputLabel, { color: theme.text }]}>Descrição</Text>
                <TextInput
                  accessibilityLabel="Descrição da categoria"
                  value={descricao}
                  onChangeText={setDescricao}
                  maxLength={255}
                  multiline
                  textAlignVertical="top"
                  placeholder="Descrição opcional"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.modalInput, styles.multiline, { backgroundColor: theme.field, borderColor: theme.border, color: theme.text }]}
                />
              </>
            )}
            {erro ? <Text style={[styles.errorText, { color: theme.danger }]}>{erro}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={salvando}
                onPress={fecharModal}
                style={[styles.modalAction, { borderColor: theme.border }]}>
                <ThemedText style={styles.actionLabel}>Voltar</ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={salvando}
                onPress={() => void (modal === 'inativar' ? confirmarInativacao() : salvarCategoria())}
                style={[styles.modalAction, { backgroundColor: modal === 'inativar' ? theme.danger : theme.accent, borderColor: modal === 'inativar' ? theme.danger : theme.accent }, salvando && styles.disabled]}>
                <Text style={styles.primaryButtonText}>
                  {salvando ? 'Salvando...' : modal === 'inativar' ? 'Excluir' : 'Salvar'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { paddingHorizontal: 18, paddingBottom: 28, flexGrow: 1 },
  header: { gap: 12, paddingTop: 16, paddingBottom: 14 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headingCopy: { flex: 1 },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 13, lineHeight: 19 },
  primaryButton: { minHeight: 40, borderRadius: 11, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  search: { minHeight: 46, borderWidth: 1, borderRadius: 11, paddingHorizontal: 13, fontSize: 13 },
  summary: { borderWidth: 1, borderRadius: 13, paddingHorizontal: 15, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.9 },
  summaryValue: { fontSize: 22, fontWeight: '800' },
  separator: { height: 10 },
  categoryCard: { borderWidth: 1, borderRadius: 15, padding: 14, gap: 14 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  categoryIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  categoryIconText: { fontSize: 22, fontWeight: '800' },
  categoryCopy: { flex: 1, gap: 3 },
  categoryName: { fontSize: 15, fontWeight: '800' },
  categoryDescription: { fontSize: 12, lineHeight: 17 },
  countBadge: { minWidth: 34, height: 30, paddingHorizontal: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 12, fontWeight: '800' },
  cardFooter: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  assetCount: { fontSize: 11, flex: 1 },
  actions: { flexDirection: 'row', gap: 7 },
  secondaryButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10 },
  deleteButton: { borderWidth: 1, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 10 },
  emptyCard: { minHeight: 100, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', padding: 18 },
  emptyText: { textAlign: 'center', fontSize: 13 },
  errorText: { fontSize: 12, lineHeight: 17 },
  modalBackdrop: { flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 480, alignSelf: 'center', borderWidth: 1, borderRadius: 18, padding: 19 },
  modalTitle: { fontSize: 20, fontWeight: '800', marginBottom: 5 },
  modalCopy: { fontSize: 13, lineHeight: 19, marginBottom: 18 },
  inputLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  modalInput: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 14, marginBottom: 13 },
  multiline: { minHeight: 88, paddingTop: 11 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 8 },
  modalAction: { minHeight: 40, minWidth: 90, borderWidth: 1, borderRadius: 10, paddingHorizontal: 13, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
});
