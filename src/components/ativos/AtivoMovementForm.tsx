import { SymbolView } from 'expo-symbols';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AtivoSelect } from '@/components/ativos/AtivoSelect';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { getAuthToken } from '@/lib/axios';
import {
  atribuirAtivo,
  buscarColaboradores,
  devolverAtivo,
  transferirAtivo,
  type Ativo,
  type Colaborador,
} from '@/services/ativos';

export type MovementAction = 'atribuir' | 'devolver' | 'transferir';

type Props = {
  ativo: Ativo;
  action: MovementAction;
  onClose: () => void;
  onSuccess: () => void;
};

const TITLES: Record<MovementAction, string> = {
  atribuir: 'Atribuir ativo',
  devolver: 'Devolver ativo',
  transferir: 'Transferir ativo',
};

export function AtivoMovementForm({ ativo, action, onClose, onSuccess }: Props) {
  const router = useRouter();
  const theme = useTheme();
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [colaboradorId, setColaboradorId] = useState('');
  const [observacao, setObservacao] = useState('');
  const [carregandoColaboradores, setCarregandoColaboradores] = useState(
    action !== 'devolver',
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (action === 'devolver') return;

    let active = true;
    async function carregarColaboradores() {
      setCarregandoColaboradores(true);
      setErro(null);
      try {
        const token = await getAuthToken();
        if (!token) {
          router.replace('/');
          return;
        }
        const lista = await buscarColaboradores(token);
        if (active) setColaboradores(lista);
      } catch (error) {
        if (active) {
          setErro(
            error instanceof Error ? error.message : 'Não foi possível carregar colaboradores.',
          );
        }
      } finally {
        if (active) setCarregandoColaboradores(false);
      }
    }

    void carregarColaboradores();
    return () => {
      active = false;
    };
  }, [action, router]);

  async function confirmar() {
    if ((action === 'atribuir' || action === 'transferir') && !colaboradorId) {
      setErro('Selecione um colaborador.');
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const token = await getAuthToken();
      if (!token) {
        router.replace('/');
        return;
      }

      if (action === 'atribuir') {
        await atribuirAtivo(token, ativo.idativos, Number(colaboradorId), observacao.trim());
      } else if (action === 'devolver') {
        await devolverAtivo(token, ativo.idativos, observacao.trim());
      } else {
        await transferirAtivo(
          token,
          ativo.idativos,
          Number(colaboradorId),
          observacao.trim(),
        );
      }
      onSuccess();
    } catch (error) {
      console.error(`Erro ao ${action} ativo:`, error);
      setErro(error instanceof Error ? error.message : 'Não foi possível concluir a operação.');
    } finally {
      setSalvando(false);
    }
  }

  const opcoesColaboradores = [
    { label: 'Selecione um colaborador', value: '' },
    ...colaboradores.map((colaborador) => ({
      label: colaborador.nome,
      value: String(colaborador.idusuario),
    })),
  ];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.backgroundElement, borderColor: theme.border },
          ]}>
          <View style={styles.header}>
            <View style={[styles.icon, { backgroundColor: theme.backgroundSelected }]}>
              <SymbolView
                name={{
                  ios:
                    action === 'atribuir'
                      ? 'person.crop.circle.badge.plus'
                      : action === 'devolver'
                        ? 'arrow.uturn.backward.circle'
                        : 'arrow.left.arrow.right',
                  android:
                    action === 'atribuir'
                      ? 'person_add'
                      : action === 'devolver'
                        ? 'assignment_return'
                        : 'swap_horiz',
                  web:
                    action === 'atribuir'
                      ? 'person_add'
                      : action === 'devolver'
                        ? 'assignment_return'
                        : 'swap_horiz',
                }}
                size={19}
                tintColor={theme.accentBlue}
              />
            </View>
            <View style={styles.heading}>
              <ThemedText style={styles.title}>{TITLES[action]}</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.subtitle}>
                Ativo: {ativo.nome} (DTI-{ativo.idativos})
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar formulário"
              onPress={onClose}
              disabled={salvando}
              style={[styles.close, { backgroundColor: theme.backgroundSelected }]}>
              <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={15} tintColor={theme.text} />
            </Pressable>
          </View>

          <View style={[styles.responsavel, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText themeColor="textSecondary" style={styles.label}>
              Responsável atual
            </ThemedText>
            <ThemedText style={styles.responsavelName}>
              {ativo.responsavel?.nome || 'Nenhum'}
            </ThemedText>
          </View>

          {action === 'devolver' ? (
            <ThemedText themeColor="textSecondary" style={styles.description}>
              Ao confirmar, o ativo deixa de estar com o responsável atual e fica disponível novamente.
            </ThemedText>
          ) : (
            <>
              {action === 'transferir' ? (
                <ThemedText themeColor="textSecondary" style={styles.description}>
                  Selecione quem assumirá a responsabilidade pelo ativo.
                </ThemedText>
              ) : null}
              <ThemedText style={styles.fieldLabel}>
                {action === 'atribuir' ? 'Colaborador responsável *' : 'Novo colaborador responsável *'}
              </ThemedText>
              {carregandoColaboradores ? (
                <ActivityIndicator color={theme.accent} style={styles.loader} />
              ) : (
                <AtivoSelect
                  accessibilityLabel="Selecionar colaborador responsável"
                  options={opcoesColaboradores}
                  selected={colaboradorId}
                  onSelect={setColaboradorId}
                />
              )}
            </>
          )}

          <ThemedText style={styles.fieldLabel}>
            Observação <ThemedText themeColor="textSecondary">(opcional)</ThemedText>
          </ThemedText>
          <TextInput
            accessibilityLabel="Observação da movimentação"
            value={observacao}
            onChangeText={setObservacao}
            placeholder={
              action === 'devolver'
                ? 'Ex: Devolvido em perfeito estado.'
                : action === 'transferir'
                  ? 'Ex: Transferido devido à mudança de setor.'
                  : 'Ex: Entregue com carregador.'
            }
            placeholderTextColor={theme.textSecondary}
            multiline
            maxLength={500}
            textAlignVertical="top"
            style={[
              styles.textArea,
              { backgroundColor: theme.field, borderColor: theme.border, color: theme.text },
            ]}
          />

          {erro ? (
            <ThemedText style={[styles.error, { color: theme.danger }]}>{erro}</ThemedText>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              disabled={salvando}
              style={[styles.cancelButton, { borderColor: theme.border }]}>
              <ThemedText style={styles.cancelText}>Cancelar</ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void confirmar()}
              disabled={salvando || carregandoColaboradores}
              style={[
                styles.confirmButton,
                { backgroundColor: theme.accent },
                (salvando || carregandoColaboradores) && styles.disabled,
              ]}>
              {salvando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <ThemedText style={styles.confirmText}>
                  {action === 'atribuir'
                    ? 'Confirmar atribuição'
                    : action === 'devolver'
                      ? 'Confirmar devolução'
                      : 'Confirmar transferência'}
                </ThemedText>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.64)',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 430,
    padding: 15,
    borderWidth: 1,
    borderRadius: 17,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 9,
    marginTop: 2,
  },
  close: {
    width: 31,
    height: 31,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  responsavel: {
    borderRadius: 9,
    padding: 10,
    gap: 3,
  },
  label: {
    fontSize: 9,
  },
  responsavelName: {
    fontSize: 11,
    fontWeight: '700',
  },
  description: {
    fontSize: 11,
    lineHeight: 16,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: -6,
  },
  loader: {
    paddingVertical: 10,
  },
  textArea: {
    minHeight: 76,
    borderWidth: 1,
    borderRadius: 9,
    padding: 10,
    fontSize: 11,
  },
  error: {
    fontSize: 10,
    lineHeight: 15,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelButton: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 10,
    fontWeight: '600',
  },
  confirmButton: {
    minHeight: 40,
    flex: 1,
    paddingHorizontal: 11,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.6,
  },
});
