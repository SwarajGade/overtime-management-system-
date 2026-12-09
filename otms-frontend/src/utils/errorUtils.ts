import axios from "axios";
import type { ErrorResponse } from "../types/api.types";

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ErrorResponse>(error)) {
    if (!error.response) {
      return "Unable to connect to the server.";
    }

    return (
      error.response.data?.message ||
      "The request could not be completed."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

export function getValidationErrors(
  error: unknown
): Record<string, string> {
  if (axios.isAxiosError<ErrorResponse>(error)) {
    return error.response?.data?.errors ?? {};
  }

  return {};
}