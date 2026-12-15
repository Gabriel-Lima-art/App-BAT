import { fetch as expoFetch } from 'expo/fetch';
import { clearAuthSession } from '@/lib/axios';

export interface Ativo {
  idativos: number | string;
  nome: string;
  status?: string | null;
  foto?: string | null;
  descricao?: string | null;
  setor?: string | null;
  localizacao?: string | null;
  valor?: number | string | null;
  codigo?: string | null;
  qrCode?: string | null;
  numero_serie?: string | null;
  data_compra?: string | null;
  data_garantia?: string | null;
  categoria?: { nome?: string | null } | null;
  responsavel?: { nome?: string | null } | null;
  ordens_servico?: { tecnico?: { nome?: string | null } | null }[] | null;
}

export interface Movimentacao {
  idmovimentacao: number;
  tipo: string;
  data_criacao?: string | null;
  observacao?: string | null;
  responsavel?: { nome?: string | null } | null;
  operador?: { nome?: string | null } | null;
}

export interface CatalogoAtivo {
  idcategorias?: number;
  idsetor?: number;
  idlocalizacao?: number;
  nome: string;
  ativo?: boolean;
}

export interface Colaborador {
  idusuario: number;
  nome: string;
}

export interface NovoAtivo {
  nome: string;
  valor: number;
  idcategorias: number;
  descricao?: string;
  setor?: string;
  localizacao?: string;
  numero_serie?: string;
  data_compra?: string;
  data_garantia?: string;
}

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

// Configure EXPO_PUBLIC_API_URL for the mobile app. The fallback mirrors the
// current VITE_API_URL in the web project's .env for local development.
export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL?.trim() || 'http://10.10.104.82:3003'
).replace(/\/+$/, '');

type ApiRequestInit = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>;
};

async function requestApi<T>(
  path: string,
  token?: string,
  options: ApiRequestInit = {},
  fallbackMessage = 'A solicitação falhou',
): Promise<T> {
  const response = await expoFetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (response.status === 401) {
    await clearAuthSession();
  }
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      typeof body === 'object' && body !== null && 'message' in body
        ? body.message
        : undefined;
    const message = Array.isArray(detail)
      ? detail.filter((item): item is string => typeof item === 'string').join(', ')
      : typeof detail === 'string'
        ? detail
        : undefined;
    throw new Error(
      message || `${fallbackMessage} (HTTP ${response.status}).`,
    );
  }

  return body as T;
}

export async function buscarAtivos(token?: string, idAtivo?: string): Promise<Ativo[]> {
  const query = idAtivo ? `?idativos=${encodeURIComponent(idAtivo)}` : '';
  const data = await requestApi<unknown>(
    `/ativos/buscar${query}`,
    token,
    {},
    'Não foi possível carregar os ativos',
  );
  if (!Array.isArray(data)) {
    throw new Error('A resposta da API não contém uma lista de ativos válida.');
  }

  return data as Ativo[];
}

export async function buscarHistoricoMovimentacoes(
  idAtivo: string,
  token?: string,
): Promise<Movimentacao[]> {
  const data = await requestApi<unknown>(
    `/movimentacao/ativo/${encodeURIComponent(idAtivo)}`,
    token,
    {},
    'Não foi possível carregar o histórico',
  );
  if (Array.isArray(data)) {
    return data as Movimentacao[];
  }
  if (
    typeof data === 'object' &&
    data !== null &&
    'historico' in data &&
    Array.isArray(data.historico)
  ) {
    return data.historico as Movimentacao[];
  }
  throw new Error('A resposta da API não contém um histórico válido.');
}

export async function buscarCatalogosAtivo(token: string) {
  const [categorias, setores, localizacoes] = await Promise.all([
    requestApi<CatalogoAtivo[]>('/categorias/buscar', token),
    requestApi<CatalogoAtivo[]>('/setores/buscar', token),
    requestApi<CatalogoAtivo[]>('/localizacoes/buscar', token),
  ]);
  return {
    categorias: categorias.filter((item) => item.ativo !== false),
    setores: setores.filter((item) => item.ativo !== false),
    localizacoes: localizacoes.filter((item) => item.ativo !== false),
  };
}

export function buscarColaboradores(token: string) {
  return requestApi<Colaborador[]>('/usuarios/colaboradores', token);
}

export function cadastrarAtivo(token: string, ativo: NovoAtivo) {
  return requestApi<Ativo>('/ativos/criar', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ativo),
  });
}

export async function enviarFotoAtivo(
  token: string,
  idAtivo: number | string,
  foto: Blob,
  nomeArquivo: string,
) {
  if (foto.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('A imagem não pode ultrapassar 5 MB.');
  }
  const formData = new FormData();
  formData.append('foto', foto, nomeArquivo);
  return requestApi<Ativo>(`/ativos/${idAtivo}/foto`, token, {
    method: 'POST',
    body: formData,
  });
}

export function atribuirAtivo(
  token: string,
  idAtivo: number | string,
  userId: number,
  observacao: string,
) {
  return requestApi<Ativo>(`/movimentacao/${idAtivo}/atribuir`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, ...(observacao && { observacao }) }),
  });
}

export function devolverAtivo(
  token: string,
  idAtivo: number | string,
  observacao: string,
) {
  return requestApi<Ativo>(`/movimentacao/${idAtivo}/devolver`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ observacao }),
  });
}

export function transferirAtivo(
  token: string,
  idAtivo: number | string,
  novoResponsavelId: number,
  observacao: string,
) {
  return requestApi<Ativo>(`/movimentacao/${idAtivo}/transferir`, token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ novoResponsavelId, ...(observacao && { observacao }) }),
  });
}

export function getAtivoImageUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;

  try {
    return new URL(path, `${API_BASE_URL}/`).toString();
  } catch {
    return undefined;
  }
}

