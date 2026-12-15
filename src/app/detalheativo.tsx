import { useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AtivoMovementForm, type MovementAction } from '@/components/ativos/AtivoMovementForm';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { getAuthToken, setOnUnauthorized } from '@/lib/axios';
import {
  API_BASE_URL,
  buscarAtivos,
  buscarHistoricoMovimentacoes,
  type Ativo,
  type Movimentacao,
} from '@/services/ativos';

const STATUS_LABELS: Record<string, string> = {
  disponivel: 'Disponível',
  em_uso: 'Em uso',
  EM_USO: 'Em uso',
  manutencao: 'Manutenção',
  descarte: 'Descartado',
};

function formatCurrency(value?: string | number | null) {
  const amount = Number(value);
  return value == null || !Number.isFinite(amount)
    ? 'Não informado'
    : amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(value?: string | null) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Não informado' : date.toLocaleDateString('pt-BR');
}

export default function DetalheAtivo() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [ativo, setAtivo] = useState<Ativo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [movimentacoesAbertas, setMovimentacoesAbertas] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [historico, setHistorico] = useState<Movimentacao[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);
  const [formAction, setFormAction] = useState<MovementAction | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const carregarHistorico = useCallback(async () => {
    if (!id) return;
    setCarregandoHistorico(true);
    setErroHistorico(null);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.replace('/');
        return;
      }
      setHistorico(await buscarHistoricoMovimentacoes(id, token));
    } catch (error) {
      console.error('Erro ao carregar histórico de movimentações:', error);
      setErroHistorico(
        error instanceof Error ? error.message : 'Não foi possível carregar o histórico.',
      );
    } finally {
      setCarregandoHistorico(false);
    }
  }, [id, router]);

  useEffect(() => {
    setOnUnauthorized(() => router.replace('/'));
    let active = true;

    async function carregarAtivo() {
      if (!id || !/^\d+$/.test(id)) {
        setErro('Identificador de ativo inválido.');
        setCarregando(false);
        return;
      }

      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace('/');
          return;
        }
        const encontrados = await buscarAtivos(token, id);
        if (!encontrados[0]) {
          throw new Error('Ativo não encontrado.');
        }
        if (active) setAtivo(encontrados[0]);
      } catch (error) {
        console.error('Erro ao carregar detalhes do ativo:', error);
        if (active) {
          setErro(error instanceof Error ? error.message : 'Não foi possível carregar o ativo.');
        }
      } finally {
        if (active) setCarregando(false);
      }
    }

    void carregarAtivo();
    return () => {
      active = false;
      setOnUnauthorized(null);
    };
  }, [id, router]);

  const emUso = ativo?.status?.toLowerCase() === 'em_uso';
  const descartado = ativo?.status?.toLowerCase() === 'descarte';
  const possuiOrdemAtiva = Boolean(ativo?.ordens_servico?.length);
  const status = ativo?.status ? STATUS_LABELS[ativo.status] ?? ativo.status : 'Indefinido';

  function abrirFormulario(action: MovementAction) {
    setMovimentacoesAbertas(false);
    setMensagemSucesso(null);
    setFormAction(action);
  }

  async function concluirMovimentacao() {
    setFormAction(null);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.replace('/');
        return;
      }
      const encontrados = await buscarAtivos(token, id);
      if (!encontrados[0]) throw new Error('Ativo não encontrado após a movimentação.');
      setAtivo(encontrados[0]);
      setMensagemSucesso('Movimentação registrada com sucesso.');
    } catch (error) {
      console.error('Erro ao atualizar ativo após movimentação:', error);
      setErro(error instanceof Error ? error.message : 'Ativo atualizado; não foi possível recarregar os dados.');
    } finally {
      setMovimentacoesAbertas(true);
    }
  }

  function abrirHistorico() {
    setMovimentacoesAbertas(false);
    setHistoricoAberto(true);
    void carregarHistorico();
  }

  if (carregando) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: theme.background }]}>
        <ActivityIndicator color={theme.accent} />
        <ThemedText themeColor="textSecondary" style={styles.loadingText}>
          Carregando ativo...
        </ThemedText>
      </SafeAreaView>
    );
  }

  if (!ativo) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={19} tintColor={theme.text} />
          <ThemedText>Voltar</ThemedText>
        </Pressable>
        <View style={styles.errorContent}>
          <ThemedText style={styles.errorTitle}>Não foi possível abrir o ativo</ThemedText>
          <ThemedText themeColor="textSecondary">{erro ?? 'Ativo não encontrado.'}</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar para ativos"
          onPress={() => router.back()}
          style={styles.backButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={19} tintColor={theme.text} />
          <ThemedText>Ativos</ThemedText>
        </Pressable>
        <ThemedText style={styles.topBarTitle}>Detalhes do ativo</ThemedText>
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {erro ? (
          <ThemedText style={{ color: theme.danger, fontSize: 11 }}>{erro}</ThemedText>
        ) : null}
        <View style={[styles.assetCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <View style={styles.assetHeading}>
            <View style={[styles.assetIcon, { backgroundColor: theme.backgroundSelected }]}>
              {ativo.foto ? (
                <Image
                  source={{
                    uri: /^(https?:\/\/|data:|blob:)/i.test(ativo.foto)
                      ? ativo.foto
                      : `${API_BASE_URL}${ativo.foto.startsWith('/') ? ativo.foto : `/${ativo.foto}`}`,
                  }}
                  style={{ width: 48, height: 48, borderRadius: 12 }}
                  resizeMode="cover"
                />
              ) : (
                <SymbolView
                  name={{ ios: 'desktopcomputer', android: 'devices', web: 'devices' }}
                  size={23}
                  tintColor={theme.accentBlue}
                />
              )}
            </View>
            <View style={styles.assetTitleColumn}>
              <ThemedText themeColor="textSecondary" style={styles.assetId}>
                DTI-{ativo.idativos}
              </ThemedText>
              <ThemedText style={styles.assetName}>{ativo.nome}</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.categoryName}>
                {ativo.categoria?.nome ?? 'Sem categoria'}
              </ThemedText>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.statusDot, { backgroundColor: theme.accentBlue }]} />
            <ThemedText style={[styles.statusText, { color: theme.accentBlue }]}>{status}</ThemedText>
          </View>
        </View>

        <ThemedText style={styles.sectionTitle}>Informações do ativo</ThemedText>
        <View style={[styles.infoCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
          <InfoField label="Setor" value={ativo.setor || 'Não informado'} />
          <InfoField label="Categoria" value={ativo.categoria?.nome || 'Não informada'} />
          <InfoField label="Valor de compra" value={formatCurrency(ativo.valor)} />
          <InfoField label="Data de compra" value={formatDate(ativo.data_compra)} />
          <InfoField label="Responsável atual" value={ativo.responsavel?.nome || 'Nenhum'} fullWidth />
          {ativo.localizacao ? <InfoField label="Localização" value={ativo.localizacao} /> : null}
          {ativo.numero_serie ? <InfoField label="Número de série" value={ativo.numero_serie} /> : null}
          {ativo.descricao ? <InfoField label="Descrição" value={ativo.descricao} fullWidth /> : null}
        </View>

        <View style={[styles.noteCard, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText themeColor="textSecondary" style={styles.noteText}>
            {possuiOrdemAtiva
              ? 'Este ativo possui uma ordem de serviço ativa e não pode ser movimentado.'
              : 'Consulte o histórico ou gerencie as movimentações deste ativo.'}
          </ThemedText>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: theme.background }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setHistoricoAberto(false);
            setMovimentacoesAbertas(true);
          }}
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: theme.accent },
            pressed && styles.pressed,
          ]}>
          <ThemedText style={styles.primaryButtonText}>Movimentações</ThemedText>
        </Pressable>
        <ThemedText themeColor="textSecondary" style={styles.footerHint}>
          Consulte o histórico deste ativo.
        </ThemedText>
      </View>

      <Modal
        visible={movimentacoesAbertas}
        transparent
        animationType="fade"
        onRequestClose={() => setMovimentacoesAbertas(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleColumn}>
                <ThemedText style={styles.modalTitle}>Movimentações</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.modalSubtitle}>
                  {ativo.nome} · DTI-{ativo.idativos}
                </ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar movimentações"
                onPress={() => setMovimentacoesAbertas(false)}
                style={[styles.closeButton, { backgroundColor: theme.backgroundSelected }]}>
                <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={16} tintColor={theme.text} />
              </Pressable>
            </View>

            <View style={[styles.currentInfo, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText themeColor="textSecondary" style={styles.currentInfoText}>
                Status atual: <ThemedText style={styles.currentInfoValue}>{status}</ThemedText>
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.currentInfoText}>
                Responsável: <ThemedText style={styles.currentInfoValue}>{ativo.responsavel?.nome || 'Nenhum'}</ThemedText>
              </ThemedText>
            </View>
            {mensagemSucesso ? (
              <ThemedText style={{ color: theme.success, fontSize: 11, fontWeight: '700' }}>
                {mensagemSucesso}
              </ThemedText>
            ) : null}

            {possuiOrdemAtiva ? (
              <ThemedText style={[styles.warningText, { color: theme.accent }]}>
                Ordem de serviço ativa: movimentações bloqueadas.
              </ThemedText>
            ) : null}
            <ThemedText themeColor="textSecondary" style={styles.chooseText}>
              Selecione uma operação:
            </ThemedText>

            <MovementOption
              title="Atribuição de responsável"
              description="Vincular o ativo a um colaborador."
              icon={{ ios: 'person.crop.circle.badge.plus', android: 'person_add', web: 'person_add' }}
              disabled={possuiOrdemAtiva || emUso || descartado}
              onPress={() => abrirFormulario('atribuir')}
              theme={theme}
            />
            <MovementOption
              title="Devolver ativo"
              description="Tornar o ativo disponível novamente."
              icon={{ ios: 'arrow.uturn.backward.circle', android: 'assignment_return', web: 'assignment_return' }}
              disabled={possuiOrdemAtiva || !emUso}
              onPress={() => abrirFormulario('devolver')}
              theme={theme}
            />
            <MovementOption
              title="Transferir ativo"
              description="Alterar o responsável atual."
              icon={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
              disabled={possuiOrdemAtiva || !emUso}
              onPress={() => abrirFormulario('transferir')}
              theme={theme}
            />

            <Pressable
              accessibilityRole="button"
              onPress={abrirHistorico}
              style={({ pressed }) => [
                styles.historyButton,
                { borderColor: theme.border, backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <SymbolView name={{ ios: 'clock.arrow.circlepath', android: 'history', web: 'history' }} size={17} tintColor={theme.accentBlue} />
              <ThemedText style={styles.historyButtonText}>Histórico do ativo</ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => setMovimentacoesAbertas(false)}
              style={[styles.secondaryButton, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText style={styles.secondaryButtonText}>Fechar</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={historicoAberto}
        transparent
        animationType="fade"
        onRequestClose={() => setHistoricoAberto(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.historyModalCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleColumn}>
                <ThemedText style={styles.modalTitle}>Histórico do ativo</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.modalSubtitle}>
                  {ativo.nome} · DTI-{ativo.idativos}
                </ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar histórico"
                onPress={() => setHistoricoAberto(false)}
                style={[styles.closeButton, { backgroundColor: theme.backgroundSelected }]}>
                <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={16} tintColor={theme.text} />
              </Pressable>
            </View>

            {carregandoHistorico ? (
              <ActivityIndicator color={theme.accent} style={styles.historyState} />
            ) : erroHistorico ? (
              <View style={styles.historyState}>
                <ThemedText style={{ color: theme.danger }}>{erroHistorico}</ThemedText>
                <Pressable onPress={() => void carregarHistorico()} style={styles.retryButton}>
                  <ThemedText style={{ color: theme.accentBlue }}>Tentar novamente</ThemedText>
                </Pressable>
              </View>
            ) : historico.length === 0 ? (
              <ThemedText themeColor="textSecondary" style={styles.historyState}>
                Nenhuma movimentação registrada para este ativo.
              </ThemedText>
            ) : (
              <ScrollView style={styles.historyList}>
                {historico.map((movimentacao) => (
                  <View
                    key={movimentacao.idmovimentacao}
                    style={[styles.historyItem, { backgroundColor: theme.backgroundSelected }]}>
                    <View style={styles.historyItemHeader}>
                      <ThemedText style={[styles.historyType, { color: theme.accentBlue }]}>
                        {movimentacao.tipo.replaceAll('_', ' ')}
                      </ThemedText>
                      <ThemedText themeColor="textSecondary" style={styles.historyDate}>
                        {formatDate(movimentacao.data_criacao)}
                      </ThemedText>
                    </View>
                    <ThemedText themeColor="textSecondary" style={styles.historyDetail}>
                      Responsável: {movimentacao.responsavel?.nome || 'Nenhum'}
                    </ThemedText>
                    <ThemedText themeColor="textSecondary" style={styles.historyDetail}>
                      Operador: {movimentacao.operador?.nome || 'Sistema'}
                    </ThemedText>
                    {movimentacao.observacao ? (
                      <ThemedText themeColor="textSecondary" style={styles.historyDetail}>
                        {movimentacao.observacao}
                      </ThemedText>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setHistoricoAberto(false);
                setMovimentacoesAbertas(true);
              }}
              style={[styles.secondaryButton, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText style={styles.secondaryButtonText}>Voltar</ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
      {formAction ? (
        <AtivoMovementForm
          ativo={ativo}
          action={formAction}
          onClose={() => setFormAction(null)}
          onSuccess={() => void concluirMovimentacao()}
        />
      ) : null}
    </SafeAreaView>
  );
}

function InfoField({
  label,
  value,
  fullWidth = false,
}: {
  label: string;
  value: string;
  fullWidth?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.infoField, fullWidth && styles.fullWidth]}>
      <ThemedText themeColor="textSecondary" style={styles.infoLabel}>
        {label}
      </ThemedText>
      <ThemedText style={[styles.infoValue, { color: theme.text }]}>{value}</ThemedText>
    </View>
  );
}

function MovementOption({
  title,
  description,
  icon,
  disabled,
  onPress,
  theme,
}: {
  title: string;
  description: string;
  icon: ComponentProps<typeof SymbolView>['name'];
  disabled: boolean;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.movementOption,
        { backgroundColor: theme.backgroundSelected, borderColor: theme.border },
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}>
      <View style={[styles.movementIcon, { backgroundColor: theme.backgroundElement }]}>
        <SymbolView name={icon} size={19} tintColor={theme.accentBlue} />
      </View>
      <View style={styles.movementCopy}>
        <ThemedText style={styles.movementTitle}>{title}</ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.movementDescription}>
          {description}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
  topBar: {
    minHeight: 52,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  topBarTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  topBarSpacer: {
    width: 52,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 20,
    gap: 14,
  },
  assetCard: {
    padding: 16,
    borderWidth: 1,
    borderRadius: 16,
    gap: 14,
  },
  assetHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  assetIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  assetTitleColumn: {
    flex: 1,
  },
  assetId: {
    fontSize: 10,
    fontWeight: '600',
  },
  assetName: {
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 23,
  },
  categoryName: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 16,
  },
  infoField: {
    width: '48%',
    gap: 4,
  },
  fullWidth: {
    width: '100%',
  },
  infoLabel: {
    fontSize: 10,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteCard: {
    padding: 12,
    borderRadius: 10,
  },
  noteText: {
    fontSize: 11,
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 6,
  },
  primaryButton: {
    width: '100%',
    minHeight: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footerHint: {
    fontSize: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '92%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  historyModalCard: {
    minHeight: 260,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 4,
  },
  modalTitleColumn: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: 10,
    marginTop: 2,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentInfo: {
    padding: 10,
    borderRadius: 9,
    gap: 4,
  },
  currentInfoText: {
    fontSize: 11,
  },
  currentInfoValue: {
    fontWeight: '700',
  },
  warningText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chooseText: {
    fontSize: 12,
  },
  movementOption: {
    minHeight: 62,
    borderWidth: 1,
    borderRadius: 11,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  movementIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  movementCopy: {
    flex: 1,
    gap: 3,
  },
  movementTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  movementDescription: {
    fontSize: 10,
    lineHeight: 14,
  },
  disabled: {
    opacity: 0.45,
  },
  historyButton: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  historyButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  secondaryButton: {
    minHeight: 40,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  historyState: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  retryButton: {
    padding: 8,
  },
  historyList: {
    flexShrink: 1,
  },
  historyItem: {
    borderRadius: 9,
    padding: 11,
    marginBottom: 8,
    gap: 4,
  },
  historyItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  historyType: {
    fontSize: 11,
    fontWeight: '700',
  },
  historyDate: {
    fontSize: 9,
  },
  historyDetail: {
    fontSize: 10,
    lineHeight: 15,
  },
  errorContent: {
    padding: 24,
    gap: 8,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
