import { useCallback, useEffect, useState } from "react";
import type * as FaceApiModule from "face-api.js";

/** face-api.js is large (~600 kB), so it is fetched with the model instead of with the form. */
type FaceApi = typeof FaceApiModule;
let faceApi: Promise<FaceApi> | null = null;
const loadFaceApi = () => (faceApi ??= import("face-api.js"));

export type FaceModelStatus = "loading" | "ready" | "unavailable";

export interface FaceCheckResult {
  valid: boolean;
  message: string;
}

const MIN_CONFIDENCE = 0.5;

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });

/**
 * Checks that a passport photo shows exactly one clear face, using the
 * tiny face detector served from /models. If the model can't load, photos are
 * accepted without the check (the backend/admin review still applies).
 */
export const useFaceDetection = () => {
  const [status, setStatus] = useState<FaceModelStatus>("loading");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let active = true;
    loadFaceApi()
      .then((faceapi) => faceapi.nets.tinyFaceDetector.loadFromUri(`${import.meta.env.BASE_URL}models`))
      .then(() => active && setStatus("ready"))
      .catch(() => active && setStatus("unavailable"));
    return () => {
      active = false;
    };
  }, []);

  const checkFace = useCallback(
    async (file: File): Promise<FaceCheckResult> => {
      if (status !== "ready") return { valid: true, message: "Photo added." };

      const url = URL.createObjectURL(file);
      setChecking(true);
      try {
        const faceapi = await loadFaceApi();
        const detections = await faceapi.detectAllFaces(await loadImage(url), new faceapi.TinyFaceDetectorOptions());
        const [first] = detections;
        if (!first) return { valid: false, message: "No face detected. Please upload a clear passport photo." };
        if (detections.length > 1) {
          return { valid: false, message: "Multiple faces detected. Please upload a photo with only one person." };
        }
        if (first.score < MIN_CONFIDENCE) {
          return { valid: false, message: "Face confidence too low. Please use a clearer photo." };
        }
        return { valid: true, message: "Face detected successfully." };
      } catch {
        // A detector failure should not block the applicant.
        return { valid: true, message: "Photo added." };
      } finally {
        URL.revokeObjectURL(url);
        setChecking(false);
      }
    },
    [status]
  );

  return { status, checking, checkFace };
};
