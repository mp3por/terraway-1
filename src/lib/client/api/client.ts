import axios from "axios";

declare module "axios" {
  export interface AxiosError {
    apiMessage?: string;
  }
}

const createApiClient = (defaultHeaders?: Record<string, string>) =>
  axios.create({
    baseURL: "",
    headers: defaultHeaders ?? { "Content-Type": "application/json" },
  });

const addErrorInterceptor = (client: ReturnType<typeof createApiClient>) => {
  client.interceptors.response.use(
    (res) => res,
    (err) => {
      const message = err.response?.data?.error?.message;
      if (message) err.apiMessage = message;
      return Promise.reject(err);
    }
  );
  return client;
};

const apiClient = addErrorInterceptor(createApiClient());
const formDataClient = addErrorInterceptor(createApiClient({}));

const DEFAULT_FALLBACK = "Something went wrong";

export function getApiErrorMessage(err: unknown, fallback = DEFAULT_FALLBACK): string {
  if (axios.isAxiosError(err) && err.apiMessage) return err.apiMessage;
  if (err instanceof Error) return err.message;
  return fallback;
}

export { apiClient, formDataClient };
