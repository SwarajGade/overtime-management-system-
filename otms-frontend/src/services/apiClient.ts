// import axios from "axios";

// import { env } from "../config/env";
// import { tokenUtils } from "../utils/tokenUtils";

// export const AUTH_EXPIRED_EVENT = "otms:auth-expired";

// export const apiClient = axios.create({
//   baseURL: env.apiBaseUrl,
//   timeout: 30000,

// });

// apiClient.interceptors.request.use(
//   (config) => {
//     const token = tokenUtils.getToken();

//     if (token && config.url !== "/auth/login") {
//       config.headers.Authorization = `Bearer ${token}`;
//     }

//     return config;
//   },

//   (error) => Promise.reject(error)
// );

// apiClient.interceptors.response.use(
//   (response) => response,

//   (error) => {
//     const currentToken = tokenUtils.getToken();

//     const requestToken =
//       error.config?.headers?.Authorization;

//     if (
//       error.response?.status === 401 &&
//       error.config?.url !== "/auth/login" &&
//       currentToken &&
//       requestToken === `Bearer ${currentToken}`
//     ) {
//       tokenUtils.removeToken();

//       window.dispatchEvent(
//         new Event(AUTH_EXPIRED_EVENT)
//       );
//     }

//     return Promise.reject(error);
//   }
// );
import axios from "axios";

import { env } from "../config/env";
import { tokenUtils } from "../utils/tokenUtils";

export const AUTH_EXPIRED_EVENT = "otms:auth-expired";

const PUBLIC_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/usernames",
  "/auth/forgot-password/send-otp",
  "/auth/forgot-password/verify-otp",
  "/auth/forgot-password/reset",
]);

function isPublicEndpoint(url?: string): boolean {
  return PUBLIC_ENDPOINTS.has(url ?? "");
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30000,
});

apiClient.interceptors.request.use(
  (config) => {
    if (isPublicEndpoint(config.url)) {
      config.headers.delete("Authorization");
      return config;
    }

    const token = tokenUtils.getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    const currentToken = tokenUtils.getToken();

    const requestToken =
      error.config?.headers?.Authorization;

    if (
      error.response?.status === 401 &&
      !isPublicEndpoint(error.config?.url) &&
      currentToken &&
      requestToken === `Bearer ${currentToken}`
    ) {
      tokenUtils.removeToken();

      window.dispatchEvent(
        new Event(AUTH_EXPIRED_EVENT)
      );
    }

    return Promise.reject(error);
  }
);