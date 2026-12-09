const ACCESS_TOKEN_KEY = "otms_access_token";
const EXPIRATION_KEY = "otms_token_expiration";

export const tokenUtils = {
  getToken(): string | null {
    return sessionStorage.getItem(ACCESS_TOKEN_KEY);
  },

  getExpiration(): number | null {
    const value = sessionStorage.getItem(EXPIRATION_KEY);

    if (!value) {
      return null;
    }

    const expiration = Number(value);

    return Number.isFinite(expiration)
      ? expiration
      : null;
  },

  setToken(
    token: string,
    expiresIn: number
  ): void {
    const expiration = Date.now() + expiresIn * 1000;

    sessionStorage.setItem(
      ACCESS_TOKEN_KEY,
      token
    );

    sessionStorage.setItem(
      EXPIRATION_KEY,
      String(expiration)
    );
  },

  isExpired(): boolean {
    const expiration = this.getExpiration();

    return (
      expiration === null ||
      Date.now() >= expiration
    );
  },

  removeToken(): void {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(EXPIRATION_KEY);
  },
};