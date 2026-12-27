interface Problem {
  title?: string;
  detail?: string;
  /** Validation messages by field. */
  errors?: Record<string, string[]>;
}

/** Any response outside 2xx. The API always answers with ProblemDetails, but a proxy in between may not. */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem;

  constructor(status: number, problem: Problem) {
    super(problem.detail ?? problem.title ?? `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

/** The type Orval gives to errors in generated hooks. */
export type ErrorType<_Problem> = ApiError;

interface ApiConfig {
  baseUrl: string;
  headers: Record<string, string>;
  getAccessToken: () => string | null;
  /** Returns a new access token, or null when the session is over. */
  refreshAccessToken: () => Promise<string | null>;
}

let config: ApiConfig = {
  baseUrl: '',
  headers: {},
  getAccessToken: () => null,
  refreshAccessToken: () => Promise.resolve(null),
};

/** Each app plugs in its own token storage: a cookie on the web, secure storage on mobile. */
export function configureApi(options: Partial<ApiConfig>) {
  config = { ...config, ...options };
}

/** Used by all generated functions. An expired access token is refreshed and the request repeated once. */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = config.getAccessToken();
  let response = await send(url, init, token);

  if (response.status === 401 && token && !url.includes('/auth/')) {
    // Another request may have refreshed already while this one was under way.
    const current = config.getAccessToken();
    const fresh = current && current !== token ? current : await config.refreshAccessToken();
    if (fresh) response = await send(url, init, fresh);
  }

  if (!response.ok) throw new ApiError(response.status, await readProblem(response));
  return (response.status === 204 ? undefined : await response.json()) as T;
}

function send(url: string, init: RequestInit, token: string | null) {
  const headers = new Headers(init.headers);
  for (const [name, value] of Object.entries(config.headers)) headers.set(name, value);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(config.baseUrl + url, { ...init, headers });
}

async function readProblem(response: Response): Promise<Problem> {
  try {
    return (await response.json()) as Problem;
  } catch {
    return {};
  }
}
