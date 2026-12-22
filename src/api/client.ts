import {session} from "@/utils";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "https://boogieback.bond";

export class HttpError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(status: number, data: unknown) {
    super(`HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
    this.data = data;
  }

  // Server error payloads look like {message} or {error}.
  get serverMessage(): string {
    if (this.data && typeof this.data === "object") {
      const {message, error} = this.data as {
        message?: unknown;
        error?: unknown;
      };
      return String(message ?? error ?? "");
    }
    return typeof this.data === "string" ? this.data : "";
  }
}

export const isHttpError = (
  error: unknown,
  status?: number,
): error is HttpError =>
  error instanceof HttpError &&
  (status === undefined || error.status === status);

type Params = Record<string, string | number | boolean | undefined | null>;

type RequestOptions = {params?: Params; body?: unknown; signal?: AbortSignal};

const buildUrl = (path: string, params?: Params) => {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }
  return url;
};

const parseBody = async (response: Response) => {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};

const request = async <T>(
  method: string,
  path: string,
  {params, body, signal}: RequestOptions = {},
): Promise<T> => {
  const headers = new Headers();
  const token = session.getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  // FormData sets its own multipart boundary; everything else is JSON.
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm)
    headers.set("Content-Type", "application/json");

  const response = await fetch(buildUrl(path, params), {
    method,
    headers,
    signal,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  const data = await parseBody(response);

  if (!response.ok) {
    // An expired or revoked token: drop the session and start over.
    if (response.status === 401 && token) {
      session.clear();
      window.location.replace("/sign-in");
    }
    throw new HttpError(response.status, data);
  }

  return data as T;
};

export const http = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, {...options, body}),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, {...options, body}),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, {...options, body}),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>("DELETE", path, options),
};

// The upload endpoints never documented their multipart field name, so the RN
// app probed several names and moved on when the server answered
// "Unexpected field". Kept in one place until the backend contract is fixed.
const UPLOAD_FIELD_NAMES = ["file", "image", "coverImage", "cover"];

export const uploadWithFieldFallback = async <T>(path: string, file: Blob) => {
  let lastError: unknown;
  for (const fieldName of UPLOAD_FIELD_NAMES) {
    const form = new FormData();
    form.append(fieldName, file);
    try {
      return await http.post<T>(path, form);
    } catch (error) {
      lastError = error;
      if (
        isHttpError(error) &&
        error.serverMessage.toLowerCase().includes("unexpected field")
      ) {
        continue;
      }
      throw error;
    }
  }
  throw lastError;
};
