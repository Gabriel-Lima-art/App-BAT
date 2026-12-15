import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AtivoCard } from '@/components/ativos/AtivoCard';
import { AtivosEmptyState } from '@/components/ativos/AtivosEmptyState';
import { AtivosListHeader, type FilterOption } from '@/components/ativos/AtivosListHeader';
import { AppTopBar } from '@/components/AppTopBar';
import { useTheme } from '@/hooks/use-theme';
import { getAuthToken, setOnUnauthorized } from '@/lib/axios';
import { buscarAtivos, type Ativo } from '@/services/ativos';

const STATUS_LABELS: Record<string, string> = {
  disponivel: 'Disponível',
  em_uso: 'Em uso',
  EM_USO: 'Em uso',
  manutencao: 'Manutenção',
  descarte: 'Descartado',
};

export default function AtivosScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [ativos, setAtivos] = useState<Ativo[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [ordemId, setOrdemId] = useState<'asc' | 'desc'>('asc');
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setOnUnauthorized(() => {
      router.replace('/');
    });
    return () => setOnUnauthorized(null);
  }, [router]);

  const carregarAtivos = useCallback(
    async (refresh = false) => {
      if (refresh) {
        setAtualizando(true);
      } else {
        setCarregando(true);
      }
      setErro(null);

      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace('/');
          return;
        }

        const dados = await buscarAtivos(token);
        setAtivos(dados);
      } catch (error) {
        console.error('Erro ao buscar ativos:', error);
        const mensagem =
          error instanceof Error
            ? error.message
            : 'Erro ao carregar a lista de ativos.';
        setErro(mensagem);

        if (mensagem.toLowerCase().includes('token')) {
          router.replace('/');
        }
      } finally {
        setCarregando(false);
        setAtualizando(false);
      }
    },
    [router],
  );

  useFocusEffect(
    useCallback(() => {
      void carregarAtivos();
    }, [carregarAtivos]),
  );

  const statusDisponiveis = useMemo(
    () =>
      [...new Set(ativos.map((ativo) => ativo.status).filter((status): status is string => Boolean(status)))].sort(),
    [ativos],
  );
  const categoriasDisponiveis = useMemo(
    () =>
      [...new Set(ativos.map((ativo) => ativo.categoria?.nome).filter((nome): nome is string => Boolean(nome)))].sort(),
    [ativos],
  );

  const ativosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase();

    return ativos
      .filter((ativo) => {
        const correspondeBusca =
          !termo ||
          [
            ativo.nome,
            ativo.categoria?.nome,
            ativo.setor,
            ativo.responsavel?.nome,
            ativo.idativos,
          ].some((valor) => String(valor ?? '').toLocaleLowerCase().includes(termo));
        const correspondeStatus = !filtroStatus || ativo.status === filtroStatus;
        const correspondeCategoria =
          !filtroCategoria || ativo.categoria?.nome === filtroCategoria;

        return correspondeBusca && correspondeStatus && correspondeCategoria;
      })
      .sort((a, b) => {
        const diferenca = Number(a.idativos) - Number(b.idativos);
        return ordemId === 'asc' ? diferenca : -diferenca;
      });
  }, [ativos, busca, filtroCategoria, filtroStatus, ordemId]);

  const statusOptions = useMemo<FilterOption[]>(
    () => [
      { label: 'Todos os status', value: '' },
      ...statusDisponiveis.map((status) => ({
        label: STATUS_LABELS[status] ?? status,
        value: status,
      })),
    ],
    [statusDisponiveis],
  );
  const categoriaOptions = useMemo<FilterOption[]>(
    () => [
      { label: 'Todas as categorias', value: '' },
      ...categoriasDisponiveis.map((categoria) => ({ label: categoria, value: categoria })),
    ],
    [categoriasDisponiveis],
  );
  const ordemOptions: FilterOption[] = [
    { label: '↑  Mais Recentes', value: 'asc' },
    { label: '↓  Mais Antigos', value: 'desc' },
  ];

  function avisarAcaoIndisponivel(acao: string) {
    Alert.alert(
      `${acao} ainda não disponível`,
      'Esta ação será conectada quando a autenticação e os fluxos de gestão estiverem disponíveis no app móvel.',
    );
  }

  function tratarAcao(acao: string) {
    if (acao === 'Cadastro de ativo') {
      router.push('/cadastrarativo');
      return;
    }
    avisarAcaoIndisponivel(acao);
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <AppTopBar />
      <FlatList
        data={ativosFiltrados}
        keyExtractor={(ativo) => String(ativo.idativos)}
        renderItem={({ item }) => (
          <AtivoCard
            ativo={item}
            onPress={() =>
              router.push({
                pathname: '/detalheativo',
                params: { id: String(item.idativos) },
              })
            }
          />
        )}
        ListHeaderComponent={
          <AtivosListHeader
            totalAtivos={ativos.length}
            disponiveis={ativos.filter((ativo) => ativo.status === 'disponivel').length}
            emUso={ativos.filter((ativo) => ativo.status === 'em_uso' || ativo.status === 'EM_USO').length}
            manutencao={ativos.filter((ativo) => ativo.status === 'manutencao').length}
            busca={busca}
            onChangeBusca={setBusca}
            statusOptions={statusOptions}
            filtroStatus={filtroStatus}
            onChangeStatus={setFiltroStatus}
            categoriaOptions={categoriaOptions}
            filtroCategoria={filtroCategoria}
            onChangeCategoria={setFiltroCategoria}
            ordemOptions={ordemOptions}
            ordemId={ordemId}
            onChangeOrdem={(value) => setOrdemId(value as 'asc' | 'desc')}
            erro={erro}
            onAction={tratarAcao}
          />
        }
        ListEmptyComponent={
          <AtivosEmptyState
            carregando={carregando}
            erro={erro}
            totalAtivos={ativos.length}
            onRetry={() => void carregarAtivos()}
          />
        }
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => void carregarAtivos(true)}
            tintColor={theme.accent}
            colors={[theme.accent]}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    flexGrow: 1,
  },
  separator: {
    height: 10,
  },
});