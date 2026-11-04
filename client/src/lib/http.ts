export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      signal: options?.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new ApiError('Unable to connect. Please check your connection and try again.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.success === false) {
    throw new ApiError(
      data?.message || (response.status === 401 ? 'Your session has expired. Please sign in again.' : 'Something went wrong. Please try again.'),
      response.status,
    );
  }
  return data as T;
}
