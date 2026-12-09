import { createContext } from "react";

import type {
  AuthUser,
  LoginRequest,
} from "../../../types/auth.types";

export interface AuthContextValue {
  user: AuthUser | null;

  isAuthenticated: boolean;

  isInitializing: boolean;

  sessionError: string | null;

  login: (request: LoginRequest) => Promise<void>;

  logout: () => void;

  restoreSession: () => Promise<void>;
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined
  );