import { useRef } from "react";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  flowApi,
  type GateScanRequest,
} from "../flowApi";

export function useOutpassGateScanner() {

  const queryClient = useQueryClient();

  const busyRef = useRef(false);

  const mutation = useMutation({

    mutationFn: flowApi.scanGate,

    retry: false,

    onSuccess: () => {

      void queryClient.invalidateQueries({
        queryKey: ["outpass"],
      });
    },
  });

  async function scan(
    request: GateScanRequest,
  ): Promise<void> {

    if (busyRef.current) {
      return;
    }

    busyRef.current = true;

    try {

      await mutation.mutateAsync(request);

    } catch {

      // React Query stores the error.
      // The scanner component displays it.

    } finally {

      busyRef.current = false;
    }
  }

  return {
    scan,
    result: mutation.data,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
}