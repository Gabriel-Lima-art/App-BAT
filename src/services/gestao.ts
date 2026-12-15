import { api } from '@/lib/axios';

export interface Categoria {
  idcategorias: number;
  nome: string;
  descricao?: string | null;
  ativo?: boolean;
  _count?: { ativos: number };
}

export interface PerfilUsuario {
  idusuario: number;
  nome: string;
  email: string;
  setor?: string | null;
  foto?: string | null;
  data_criacao?: string | null;
  permissoes: string[];
}

export type StatusOrdemServico = 'ABERTA' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA';
export type DestinoConclusao = 'disponivel' | 'devolver' | 'descartado';

export interface OrdemServico {
  idos: number | string;
  descricao?: string | null;
  status_os: StatusOrdemServico;
  abertura: string;
  fechamento?: string | null;
  custo?: number | string | null;
  ativo?: {
    idativos?: number | string;
    nome?: string | null;
    codigo?: string | null;
    status?: string | null;
  } | null;
  solicitante?: { nome?: string | null } | null;
  tecnico?: { idusuario?: number | string; nome?: string | null } | null;
}

export async function buscarCategorias() {
  const { data } = await api.get<Categoria[]>('/categorias/buscar');
  if (!Array.isArray(data)) {
    throw new Error('A resposta da API não contém uma lista de categorias válida.');
  }
  return data;
}

export function criarCategoria(dados: { nome: string; descricao: string }) {
  return api.post<Categoria>('/categorias/criar', dados);
}

export function atualizarCategoria(
  id: number,
  dados: { nome: string; descricao: string },
) {
  return api.patch<Categoria>(`/categorias/${id}/atualizar`, dados);
}

export function inativarCategoria(id: number) {
  return api.patch(`/categorias/${id}/inativar`);
}

export async function buscarPerfilUsuario() {
  const { data } = await api.get<PerfilUsuario>('/usuarios/me');
  return data;
}

export function atualizarPerfilUsuario(dados: Pick<PerfilUsuario, 'nome' | 'email' | 'setor'>) {
  return api.patch<PerfilUsuario>('/usuarios/me', dados);
}

export function atualizarFotoPerfil(foto: Blob, nomeArquivo: string) {
  const dados = new FormData();
  dados.append('foto', foto, nomeArquivo);
  return api.post<PerfilUsuario>('/usuarios/me/foto', dados, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export function getPerfilImageUrl(path?: string | null) {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;

  const baseUrl = api.defaults.baseURL;
  if (!baseUrl) return undefined;
  try {
    return new URL(path, `${baseUrl.replace(/\/+$/, '')}/`).toString();
  } catch {
    return undefined;
  }
}

export async function buscarOrdensServico() {
  const { data } = await api.get<OrdemServico[]>('/os');
  if (!Array.isArray(data)) {
    throw new Error('A resposta da API não contém uma lista de ordens válida.');
  }
  return data;
}

export function criarOrdemServico(idativo: number, descricao: string) {
  return api.post<OrdemServico>('/os', { idativo, descricao });
}

export function assumirOrdemServico(id: number | string) {
  return api.patch(`/os/${id}/assumir`);
}

export function concluirOrdemServico(
  id: number | string,
  dados: { custo: number; destino: DestinoConclusao },
) {
  return api.patch(`/os/${id}/concluir`, dados);
}

export function cancelarOrdemServico(
  id: number | string,
  destino: 'disponivel' | 'descartado',
) {
  return api.patch(`/os/${id}/cancelar`, { destino });
}
