import { createApiClient } from "@sheng-ci/api";

export const apiClient = createApiClient({
  baseURL: process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://api.example.com",
});
