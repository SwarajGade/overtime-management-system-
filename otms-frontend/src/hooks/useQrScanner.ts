import { useEffect, useRef } from "react";

import {
  BrowserQRCodeReader,
  type IScannerControls,
} from "@zxing/browser";

interface UseQrScannerOptions {
  enabled: boolean;
  onScan: (value: string) => void;
  onError: (message: string) => void;
}

function getCameraErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Unable to access the camera.";
  }

  switch (error.name) {
    case "NotAllowedError":
      return "Camera permission denied. Allow camera access in your browser and tablet settings.";

    case "PermissionDeniedError":
      return "Camera permission denied.";

    case "NotFoundError":
      return "No camera was found on this device.";

    case "NotReadableError":
      return "Camera is unavailable or being used by another application.";

    case "OverconstrainedError":
      return "The camera does not support the requested configuration.";

    case "SecurityError":
      return "Camera access is blocked by browser security settings.";

    case "AbortError":
      return "Camera initialization was interrupted.";

    default:
      return `${error.name}: ${error.message}`;
  }
}

export function useQrScanner({
  enabled,
  onScan,
  onError,
}: UseQrScannerOptions) {
  const videoRef = useRef<HTMLVideoElement>(null);

  const callbacksRef = useRef({
    onScan,
    onError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onScan,
      onError,
    };
  }, [onScan, onError]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    // Explicit non-nullable type
    const video: HTMLVideoElement = videoElement;

    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      callbacksRef.current.onError(
        "Camera access requires trusted HTTPS or localhost.",
      );

      return;
    }

    const reader = new BrowserQRCodeReader();

    let cancelled = false;
    let consumed = false;

    let stream: MediaStream | undefined;
    let controls: IScannerControls | undefined;

    function stopCamera() {
      try {
        if (controls) {
          const activeControls = controls;
          controls = undefined;

          void Promise.resolve(activeControls.stop())
            .catch(error => {
              console.warn("Scanner cleanup failed:", error);
            });
        }
      } catch (error) {
        console.warn("Camera cleanup failed:", error);
      } finally {
        stream?.getTracks().forEach(track => {
          track.stop();
        });

        if (video.srcObject === stream) {
          video.srcObject = null;
        }
      }
    }

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: {
              ideal: "environment",
            },
            width: {
              ideal: 1280,
            },
            height: {
              ideal: 720,
            },
          },
        });

        if (cancelled) {
          stopCamera();
          return;
        }

        controls = await reader.decodeFromStream(
          stream,
          video,
          result => {
            if (
              cancelled ||
              consumed ||
              !result
            ) {
              return;
            }

            consumed = true;

            const value = result.getText();

            stopCamera();

            callbacksRef.current.onScan(value);
          },
        );

        if (cancelled || consumed) {
          stopCamera();
        }
      } catch (error) {
        stopCamera();

        if (!cancelled && !consumed) {
          console.error(
            "Camera initialization failed:",
            error,
          );

          callbacksRef.current.onError(
            getCameraErrorMessage(error),
          );
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [enabled]);

  return {
    videoRef,
  };
}