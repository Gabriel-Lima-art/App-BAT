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
import { AtivoSelect } from '@/components/ativos/AtivoSelect';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api-error';
import { getAuthToken, setOnUnauthorized } from '@/lib/axios';
import { buscarAtivos, type Ativo } from '@/services/ativos';
import {
  assumirOrdemServico,
  buscarOrdensServico,
  buscarPerfilUsuario,
  cancelarOrdemServico,
  concluirOrdemServico,
  criarOrdemServico,
  type DestinoConclusao,
  type OrdemServico,
  type PerfilUsuario,
  type StatusOrdemServico,
} from '@/services/gestao';

type ModalAcao = 'criar' | 'assumir' | 'concluir' | 'cancelar' | null;
type FiltroOption = { label: string; value: string };

const STATUS: Record<StatusOrdemServico, string> = {
  ABERTA: 'Aberta',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

function dataCurta(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('pt-BR');
}

function moeda(value?: number | string | null) {
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    : '—';
}

function normalizarPermissoes(permissoes: string[] = []) {
  return permissoes.map((permissao) => permissao.toUpperCase().replace(/_/g, '-'));
}

export default function OrdensServicoScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [ativos, setAtivos] = useState<Ativo[]>([]);
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroTecnico, setFiltroTecnico] = useState('');
  const [filtroAtivo, setFiltroAtivo] = useState('');
  const [ordemId, setOrdemId] = useState<'asc' | 'desc'>('asc');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [executando, setExecutando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalAcao>(null);
  const [selecionada, setSelecionada] = useState<OrdemServico | null>(null);
  const [ativoNovoId, setAtivoNovoId] = useState('');
  const [descricaoNova, setDescricaoNova] = useState('');
  const [custo, setCusto] = useState('0');
  const [destino, setDestino] = useState<DestinoConclusao>('disponivel');

  useEffect(() => {
    setOnUnauthorized(() => router.replace('/'));
    return () => setOnUnauthorized(null);
  }, [router]);

  const carregarOrdens = useCallback(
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
        const [listaOrdens, listaAtivos, dadosPerfil] = await Promise.all([
          buscarOrdensServico(),
          buscarAtivos(token),
          buscarPerfilUsuario(),
        ]);
        setOrdens(listaOrdens);
        setAtivos(listaAtivos);
        setPerfil(dadosPerfil);
      } catch (error) {
        console.error('Erro ao carregar ordens de serviço:', error);
        setErro(getApiErrorMessage(error, 'Não foi possível carregar as ordens de serviço.'));
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [router],
  );

  useFocusEffect(
    useCallback(() => {
      void carregarOrdens();
    }, [carregarOrdens]),
  );

  const permissoes = normalizarPermissoes(perfil?.permissoes);
  const podeCriar = ['ADMIN', 'OPERADOR', 'SUPER-ADMIN', 'VISUALIZADOR'].some((role) =>
    permissoes.includes(role),
  );
  const podeGerenciar = ['ADMIN', 'OPERADOR', 'SUPER-ADMIN'].some((role) =>
    permissoes.includes(role),
  );
  const podeCancelar = permissoes.includes('ADMIN') || permissoes.includes('SUPER-ADMIN');

  const tecnicos = useMemo(() => {
    const map = new Map<string, string>();
    ordens.forEach((ordem) => {
      const id = ordem.tecnico?.idusuario;
      if (id !== undefined && id !== null) map.set(String(id), ordem.tecnico?.nome || `Técnico #${id}`);
    });
    return [...map.entries()]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  }, [ordens]);

  const ativosDisponiveis = useMemo(
    () =>
      ativos
        .filter((ativo) => {
          const status = (ativo.status ?? '').toLocaleLowerCase();
          return status !== 'manutencao' && status !== 'descarte' && status !== 'descartado';
        })
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [ativos],
  );

  const ativosFiltro = useMemo(() => {
    const map = new Map<string, string>();
    ordens.forEach((ordem) => {
      const id = ordem.ativo?.idativos;
      if (id !== undefined && id !== null) {
        map.set(String(id), `${ordem.ativo?.codigo || `DTI-${id}`} · ${ordem.ativo?.nome || `Ativo #${id}`}`);
      }
    });
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [ordens]);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase();
    return ordens
      .filter((ordem) => {
        const correspondeBusca =
          !termo ||
          [
            ordem.idos,
            ordem.ativo?.nome,
            ordem.ativo?.codigo,
            ordem.solicitante?.nome,
            ordem.tecnico?.nome,
          ].some((valor) => String(valor ?? '').toLocaleLowerCase().includes(termo));
        return (
          correspondeBusca &&
          (!filtroStatus || ordem.status_os === filtroStatus) &&
          (!filtroTecnico || String(ordem.tecnico?.idusuario ?? '') === filtroTecnico) &&
          (!filtroAtivo || String(ordem.ativo?.idativos ?? '') === filtroAtivo)
        );
      })
      .sort((a, b) => {
        const diferenca = Number(a.idos) - Number(b.idos);
        return ordemId === 'asc' ? diferenca : -diferenca;
      });
  }, [busca, filtroAtivo, filtroStatus, filtroTecnico, ordemId, ordens]);

  const opcoesStatus: FiltroOption[] = [
    { label: 'Todos os status', value: '' },
    { label: 'Abertas', value: 'ABERTA' },
    { label: 'Em andamento', value: 'EM_ANDAMENTO' },
    { label: 'Concluídas', value: 'CONCLUIDA' },
    { label: 'Canceladas', value: 'CANCELADA' },
  ];
  const opcoesTecnico: FiltroOption[] = [
    { label: 'Todos os técnicos', value: '' },
    ...tecnicos,
  ];
  const opcoesAtivo: FiltroOption[] = [
    { label: 'Todos os ativos', value: '' },
    ...ativosFiltro,
  ];
  const opcoesAtivoNovo: FiltroOption[] = ativosDisponiveis.map((ativo) => ({
    value: String(ativo.idativos),
    label: `${ativo.codigo || `DTI-${ativo.idativos}`} · ${ativo.nome}`,
  }));
  const opcoesDestino: FiltroOption[] = [
    { label: 'Disponível', value: 'disponivel' },
    { label: 'Devolver ao responsável anterior', value: 'devolver' },
    { label: 'Descartar', value: 'descartado' },
  ];
  const opcoesDestinoCancelamento: FiltroOption[] = [
    { label: 'Disponível', value: 'disponivel' },
    { label: 'Descartado', value: 'descartado' },
  ];

  function abrirModal(acao: Exclude<ModalAcao, null>, ordem?: OrdemServico) {
    setSelecionada(ordem ?? null);
    setErro(null);
    if (acao === 'criar') {
      setAtivoNovoId('');
      setDescricaoNova('');
    }
    if (acao === 'concluir') {
      setCusto('0');
      setDestino('disponivel');
    }
    if (acao === 'cancelar') setDestino('disponivel');
    setModal(acao);
  }

  function fecharModal() {
    setModal(null);
    setSelecionada(null);
  }

  async function executarAcao() {
    setErro(null);
    setExecutando(true);
    try {
      if (modal === 'criar') {
        if (!ativoNovoId) throw new Error('Selecione um ativo para abrir a ordem.');
        await criarOrdemServico(Number(ativoNovoId), descricaoNova.trim());
      } else if (selecionada && modal === 'assumir') {
        await assumirOrdemServico(selecionada.idos);
      } else if (selecionada && modal === 'concluir') {
        const custoNumerico = Number(custo.replace(',', '.'));
        if (!Number.isFinite(custoNumerico) || custoNumerico < 0) {
          throw new Error('Informe um custo válido, igual ou maior que zero.');
        }
        await concluirOrdemServico(selecionada.idos, { custo: custoNumerico, destino });
      } else if (selecionada && modal === 'cancelar') {
        if (destino === 'devolver') throw new Error('Escolha um destino válido para cancelar a ordem.');
        await cancelarOrdemServico(selecionada.idos, destino);
      } else {
        throw new Error('Não foi possível identificar a ação solicitada.');
      }
      fecharModal();
      await carregarOrdens(true);
    } catch (error) {
      console.error('Erro ao executar ação da ordem de serviço:', error);
      setErro(getApiErrorMessage(error, 'Não foi possível concluir a ação.'));
    } finally {
      setExecutando(false);
    }
  }

  function corStatus(status: StatusOrdemServico) {
    if (status === 'ABERTA') return theme.accent;
    if (status === 'EM_ANDAMENTO') return theme.accentBlue;
    if (status === 'CONCLUIDA') return theme.success;
    return theme.danger;
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppTopBar />
      <FlatList
        data={filtradas}
        keyExtractor={(item) => String(item.idos)}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => void carregarOrdens(true)}
            tintColor={theme.accent}
            colors={[theme.accent]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headingRow}>
              <View style={styles.headingCopy}>
                <ThemedText themeColor="textSecondary" style={styles.eyebrow}>MANUTENÇÃO</ThemedText>
                <ThemedText style={styles.title}>Ordens de serviço</ThemedText>
              </View>
              {podeCriar ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => abrirModal('criar')}
                  style={({ pressed }) => [styles.primaryButton, { backgroundColor: theme.accent }, pressed && styles.pressed]}>
                  <Text style={styles.primaryButtonText}>+ Nova OS</Text>
                </Pressable>
              ) : null}
            </View>
            <ThemedText themeColor="textSecondary" style={styles.subtitle}>
              Acompanhe solicitações, técnicos e andamento dos reparos.
            </ThemedText>
            <View style={styles.summaryRow}>
              {([
                ['ABERTA', 'Abertas', theme.accent],
                ['EM_ANDAMENTO', 'Em andamento', theme.accentBlue],
                ['CONCLUIDA', 'Concluídas', theme.success],
              ] as const).map(([status, label, color]) => (
                <View key={status} style={[styles.summaryCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                  <ThemedText style={styles.summaryValue}>
                    {ordens.filter((ordem) => ordem.status_os === status).length}
                  </ThemedText>
                  <View style={styles.summaryLabelRow}>
                    <View style={[styles.dot, { backgroundColor: color }]} />
                    <ThemedText themeColor="textSecondary" style={styles.summaryLabel}>{label}</ThemedText>
                  </View>
                </View>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Buscar ordens de serviço"
              placeholder="Buscar por OS, ativo, código ou pessoa..."
              placeholderTextColor={theme.textSecondary}
              value={busca}
              onChangeText={setBusca}
              style={[styles.search, { backgroundColor: theme.backgroundElement, borderColor: theme.border, color: theme.text }]}
            />
            <View style={styles.filterRow}>
              <View style={styles.filterItem}>
                <AtivoSelect accessibilityLabel="Filtrar por status" options={opcoesStatus} selected={filtroStatus} onSelect={setFiltroStatus} />
              </View>
              <View style={styles.filterItem}>
                <AtivoSelect accessibilityLabel="Filtrar por técnico" options={opcoesTecnico} selected={filtroTecnico} onSelect={setFiltroTecnico} />
              </View>
            </View>
            <View style={styles.filterRow}>
              <View style={styles.filterItem}>
                <AtivoSelect accessibilityLabel="Filtrar por ativo" options={opcoesAtivo} selected={filtroAtivo} onSelect={setFiltroAtivo} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Alternar ordem das ordens de serviço"
                onPress={() => setOrdemId((atual) => (atual === 'asc' ? 'desc' : 'asc'))}
                style={[styles.sortButton, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                <ThemedText themeColor="textSecondary" style={styles.sortText}>
                  {ordemId === 'asc' ? '↑ Recentes' : '↓ Antigas'}
                </ThemedText>
              </Pressable>
            </View>
            <View style={styles.listHeading}>
              <ThemedText style={styles.listTitle}>Solicitações</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.listCount}>{filtradas.length} de {ordens.length}</ThemedText>
            </View>
            {erro && modal === null ? <Text style={[styles.errorText, { color: theme.danger }]}>{erro}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            {carregando ? (
              <ActivityIndicator color={theme.accent} />
            ) : (
              <ThemedText themeColor="textSecondary" style={styles.emptyText}>
                {erro ? 'Não foi possível carregar as ordens de serviço.' : busca || filtroStatus || filtroTecnico || filtroAtivo ? 'Nenhuma ordem corresponde aos filtros.' : 'Nenhuma ordem de serviço encontrada.'}
              </ThemedText>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const cor = corStatus(item.status_os);
          const finalizada = item.status_os === 'CONCLUIDA' || item.status_os === 'CANCELADA';
          return (
            <View style={[styles.orderCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <View style={styles.cardTop}>
                <View style={styles.orderIdentity}>
                  <ThemedText style={[styles.orderNumber, { color: theme.accent }]}>OS #{item.idos}</ThemedText>
                  <ThemedText style={styles.assetName} numberOfLines={2}>{item.ativo?.nome || 'Ativo não informado'}</ThemedText>
                  <ThemedText themeColor="textSecondary" style={styles.assetCode}>{item.ativo?.codigo || `DTI-${item.ativo?.idativos ?? '—'}`}</ThemedText>
                </View>
                <View style={[styles.statusBadge, { borderColor: `${cor}55`, backgroundColor: `${cor}18` }]}>
                  <ThemedText style={[styles.statusText, { color: cor }]}>{STATUS[item.status_os] ?? item.status_os}</ThemedText>
                </View>
              </View>
              {item.descricao ? (
                <ThemedText themeColor="textSecondary" style={[styles.description, { backgroundColor: theme.backgroundSelected, borderColor: theme.border }]} numberOfLines={3}>
                  {item.descricao}
                </ThemedText>
              ) : null}
              <View style={styles.details}>
                <ThemedText themeColor="textSecondary" style={styles.detailText}>
                  Solicitante: <ThemedText style={styles.detailStrong}>{item.solicitante?.nome || '—'}</ThemedText>
                </ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.detailText}>
                  Técnico: <ThemedText style={styles.detailStrong}>{item.tecnico?.nome || 'Aguardando atribuição'}</ThemedText>
                </ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.detailText}>
                  Abertura: <ThemedText style={styles.detailStrong}>{dataCurta(item.abertura)}</ThemedText>
                </ThemedText>
                {item.custo !== undefined && item.custo !== null ? (
                  <ThemedText themeColor="textSecondary" style={styles.detailText}>
                    Custo: <ThemedText style={styles.detailStrong}>{moeda(item.custo)}</ThemedText>
                  </ThemedText>
                ) : null}
              </View>
              {!finalizada && podeGerenciar ? (
                <View style={[styles.actions, { borderTopColor: theme.border }]}>
                  {item.status_os === 'ABERTA' ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => abrirModal('assumir', item)}
                      style={({ pressed }) => [styles.actionButton, { backgroundColor: `${theme.accentBlue}17`, borderColor: `${theme.accentBlue}55` }, pressed && styles.pressed]}>
                      <Text style={[styles.actionText, { color: theme.accentBlue }]}>Assumir</Text>
                    </Pressable>
                  ) : null}
                  {item.status_os === 'EM_ANDAMENTO' ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => abrirModal('concluir', item)}
                      style={({ pressed }) => [styles.actionButton, { backgroundColor: `${theme.success}17`, borderColor: `${theme.success}55` }, pressed && styles.pressed]}>
                      <Text style={[styles.actionText, { color: theme.success }]}>Concluir</Text>
                    </Pressable>
                  ) : null}
                  {podeCancelar ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => abrirModal('cancelar', item)}
                      style={({ pressed }) => [styles.actionButton, { backgroundColor: `${theme.danger}12`, borderColor: `${theme.danger}55` }, pressed && styles.pressed]}>
                      <Text style={[styles.actionText, { color: theme.danger }]}>Cancelar</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        }}
      />

      <Modal transparent visible={modal !== null} animationType="fade" onRequestClose={fecharModal}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <ThemedText style={styles.modalTitle}>
              {modal === 'criar' ? 'Abrir ordem de serviço' : modal === 'assumir' ? 'Assumir ordem' : modal === 'concluir' ? 'Concluir ordem' : 'Cancelar ordem'}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.modalCopy}>
              {modal === 'criar'
                ? 'Selecione o ativo e descreva o problema.'
                : modal === 'assumir'
                  ? `Assumir a OS #${selecionada?.idos} como técnico responsável?`
                  : modal === 'concluir'
                    ? `Informe o custo e o destino do ativo da OS #${selecionada?.idos}.`
                    : `Escolha o destino do ativo ao cancelar a OS #${selecionada?.idos}.`}
            </ThemedText>
            {modal === 'criar' ? (
              <>
                {opcoesAtivoNovo.length ? (
                  <AtivoSelect
                    accessibilityLabel="Selecionar ativo"
                    options={[{ label: 'Selecione um ativo', value: '' }, ...opcoesAtivoNovo]}
                    selected={ativoNovoId}
                    onSelect={setAtivoNovoId}
                  />
                ) : (
                  <ThemedText themeColor="textSecondary" style={styles.modalCopy}>
                    Não há ativos disponíveis para abrir uma ordem.
                  </ThemedText>
                )}
                <TextInput
                  accessibilityLabel="Descrição do problema"
                  placeholder="Descreva o problema ou serviço..."
                  placeholderTextColor={theme.textSecondary}
                  value={descricaoNova}
                  onChangeText={setDescricaoNova}
                  multiline
                  textAlignVertical="top"
                  maxLength={1000}
                  style={[styles.modalInput, styles.multiline, { backgroundColor: theme.field, borderColor: theme.border, color: theme.text }]}
                />
              </>
            ) : null}
            {modal === 'concluir' ? (
              <>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Custo do serviço (R$)</Text>
                <TextInput
                  accessibilityLabel="Custo do serviço"
                  value={custo}
                  onChangeText={setCusto}
                  keyboardType="decimal-pad"
                  placeholder="0,00"
                  placeholderTextColor={theme.textSecondary}
                  style={[styles.modalInput, { backgroundColor: theme.field, borderColor: theme.border, color: theme.text }]}
                />
                <Text style={[styles.inputLabel, { color: theme.text }]}>Destino do ativo</Text>
                <AtivoSelect
                  accessibilityLabel="Destino do ativo após conclusão"
                  options={opcoesDestino}
                  selected={destino}
                  onSelect={(value) => setDestino(value as DestinoConclusao)}
                />
              </>
            ) : null}
            {modal === 'cancelar' ? (
              <>
                <Text style={[styles.inputLabel, { color: theme.text }]}>Destino do ativo</Text>
                <AtivoSelect
                  accessibilityLabel="Destino do ativo após cancelamento"
                  options={opcoesDestinoCancelamento}
                  selected={destino}
                  onSelect={(value) => setDestino(value as DestinoConclusao)}
                />
              </>
            ) : null}
            {erro ? <Text style={[styles.errorText, { color: theme.danger }]}>{erro}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                disabled={executando}
                onPress={fecharModal}
                style={[styles.modalAction, { borderColor: theme.border }]}>
                <ThemedText style={styles.actionLabel}>Voltar</ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={executando || (modal === 'criar' && opcoesAtivoNovo.length === 0)}
                onPress={() => void executarAcao()}
                style={[styles.modalAction, { backgroundColor: theme.accent, borderColor: theme.accent }, (executando || (modal === 'criar' && opcoesAtivoNovo.length === 0)) && styles.disabled]}>
                <Text style={styles.primaryButtonText}>
                  {executando ? 'Processando...' : modal === 'criar' ? 'Criar OS' : modal === 'assumir' ? 'Assumir' : modal === 'concluir' ? 'Concluir' : 'Cancelar OS'}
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
  content: { paddingHorizontal: 16, paddingBottom: 28, flexGrow: 1 },
  header: { gap: 12, paddingTop: 16, paddingBottom: 14 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headingCopy: { flex: 1 },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontSize: 25, lineHeight: 31, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 12, lineHeight: 18 },
  primaryButton: { minHeight: 40, borderRadius: 11, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  primaryButtonText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  summaryRow: { flexDirection: 'row', gap: 7 },
  summaryCard: { flex: 1, borderWidth: 1, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 9, alignItems: 'center', gap: 4 },
  summaryValue: { fontSize: 20, fontWeight: '800' },
  summaryLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  summaryLabel: { fontSize: 9, textAlign: 'center' },
  search: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 12 },
  filterRow: { flexDirection: 'row', gap: 7 },
  filterItem: { flex: 1 },
  sortButton: { minHeight: 44, borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, flex: 1, alignItems: 'center', justifyContent: 'center' },
  sortText: { fontSize: 11, fontWeight: '700' },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  listTitle: { fontSize: 16, fontWeight: '800' },
  listCount: { fontSize: 11 },
  separator: { height: 10 },
  orderCard: { borderWidth: 1, borderRadius: 15, padding: 14, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  orderIdentity: { flex: 1, gap: 3 },
  orderNumber: { fontSize: 11, fontWeight: '800' },
  assetName: { fontSize: 15, lineHeight: 20, fontWeight: '800' },
  assetCode: { fontSize: 10 },
  statusBadge: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 },
  statusText: { fontSize: 10, fontWeight: '800' },
  description: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 9, padding: 9, fontSize: 11, lineHeight: 16 },
  details: { gap: 5 },
  detailText: { fontSize: 11, lineHeight: 16 },
  detailStrong: { fontWeight: '700' },
  actions: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 7 },
  actionButton: { minHeight: 33, borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 11, fontWeight: '800' },
  emptyCard: { minHeight: 100, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', padding: 18 },
  emptyText: { fontSize: 13, textAlign: 'center' },
  errorText: { fontSize: 12, lineHeight: 17 },
  modalBackdrop: { flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 18 },
  modalCard: { width: '100%', maxWidth: 480, maxHeight: '90%', alignSelf: 'center', borderWidth: 1, borderRadius: 18, padding: 18, gap: 10 },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  modalCopy: { fontSize: 13, lineHeight: 19, marginBottom: 5 },
  inputLabel: { fontSize: 12, fontWeight: '700', marginBottom: -4 },
  modalInput: { minHeight: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 14 },
  multiline: { minHeight: 90, paddingTop: 11 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 9, marginTop: 7 },
  modalAction: { minHeight: 40, minWidth: 90, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
});
