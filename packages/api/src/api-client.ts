import { AxiosError, InternalAxiosRequestConfig, create } from "axios";

export type CreateApiClientOptions = {
  /** Absolute origin of the API. Each app reads its own env var and passes it in. */
  baseURL: string;
  timeout?: number;
};

export function createApiClient({ baseURL, timeout = 15000 }: CreateApiClientOptions) {
  const client = create({
    baseURL,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    timeout,
  });

  client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  return client;
}
