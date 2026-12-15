export function getApiErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const data = (error as { response?: { data?: { message?: unknown; erro?: unknown } } }).response?.data;
    const detail = data?.message ?? data?.erro;
    if (Array.isArray(detail)) {
      const message = detail.filter((item): item is string => typeof item === 'string').join(', ');
      if (message) return message;
    }
    if (typeof detail === 'string' && detail) return detail;
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
