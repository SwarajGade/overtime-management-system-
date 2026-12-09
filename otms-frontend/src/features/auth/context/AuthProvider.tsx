import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

import type { ReactNode } from "react";

import { useQueryClient } from "@tanstack/react-query";

import axios from "axios";

import { AuthContext } from "./authContext";
import { authApi } from "../api/authApi";

import { tokenUtils } from "../../../utils/tokenUtils";

import {
  AUTH_EXPIRED_EVENT,
} from "../../../services/apiClient";

import type {
  AuthUser,
  LoginRequest,
} from "../../../types/auth.types";

interface AuthProviderProps {
  children: ReactNode;
}

export default function AuthProvider({
  children,
}: AuthProviderProps) {
  const queryClient = useQueryClient();

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [isInitializing, setIsInitializing] =
    useState(true);

  const [sessionError, setSessionError] =
    useState<string | null>(null);

  const sessionVersion = useRef(0);

  const logout = useCallback(() => {
    sessionVersion.current += 1;

    tokenUtils.removeToken();

    setUser(null);
    setSessionError(null);
    setIsInitializing(false);

    void queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);

  const restoreSession = useCallback(async () => {
    const version = ++sessionVersion.current;

    const token = tokenUtils.getToken();

    setIsInitializing(true);
    setSessionError(null);

    if (!token || tokenUtils.isExpired()) {
      logout();
      return;
    }

    try {
      const currentUser =
        await authApi.getCurrentUser();

      if (version !== sessionVersion.current) {
        return;
      }

      if (!currentUser.active) {
        logout();
        return;
      }

      setUser(currentUser);
    } catch (error) {
      if (version !== sessionVersion.current) {
        return;
      }

      if (
        axios.isAxiosError(error) &&
        [401, 403].includes(
          error.response?.status ?? 0
        )
      ) {
        logout();
      } else {
        setUser(null);

        setSessionError(
          "Unable to verify your session. " +
          "Please check the server connection."
        );
      }
    } finally {
      if (version === sessionVersion.current) {
        setIsInitializing(false);
      }
    }
  }, [logout]);

  useEffect(() => {
    void restoreSession();

    return () => {
      sessionVersion.current += 1;
    };
  }, [restoreSession]);

  const login = useCallback(
    async (request: LoginRequest) => {
      const version = ++sessionVersion.current;

      const response = await authApi.login(request);

      if (version !== sessionVersion.current) {
        return;
      }

      if (
        !response.accessToken ||
        !response.user.active ||
        !Number.isFinite(response.expiresIn) ||
        response.expiresIn <= 0
      ) {
        throw new Error(
          "Invalid authentication response."
        );
      }

      await queryClient.cancelQueries();

      if (version !== sessionVersion.current) {
        return;
      }

      queryClient.clear();

      tokenUtils.setToken(
        response.accessToken,
        response.expiresIn
      );

      setUser(response.user);
      setSessionError(null);
      setIsInitializing(false);
    },
    [queryClient]
  );

  useEffect(() => {
    const handleExpiredSession = () => {
      logout();
    };

    window.addEventListener(
      AUTH_EXPIRED_EVENT,
      handleExpiredSession
    );

    return () => {
      window.removeEventListener(
        AUTH_EXPIRED_EVENT,
        handleExpiredSession
      );
    };
  }, [logout]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const expiration = tokenUtils.getExpiration();

    if (!expiration) {
      logout();
      return;
    }

    const remainingTime = expiration - Date.now();

    if (remainingTime <= 0) {
      logout();
      return;
    }

    const timeoutId = window.setTimeout(
      logout,
      remainingTime
    );

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [user, logout]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      sessionError,
      login,
      logout,
      restoreSession,
    }),
    [
      user,
      isInitializing,
      sessionError,
      login,
      logout,
      restoreSession,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}