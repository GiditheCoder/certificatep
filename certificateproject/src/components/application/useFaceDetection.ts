import { useCallback, useEffect, useState } from "react";
import type * as FaceApiModule from "face-api.js";
import { headshotProblem } from "./headshot";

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
/** Detector input sizes, tried in turn until a face is found. */
const DETECTOR_SIZES = [416, 320, 512] as const;

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });

/**
 * Checks that a passport photo is a headshot: exactly one clear face, big enough, centred, not cut
 * off, facing the camera (see headshot.ts). Uses the tiny face detector and the tiny 68-point
 * landmark model served from /models. If the detector can't load, photos are accepted without the
 * check; if only the landmark model fails, the facing checks are skipped. Admin review still applies.
 */
export const useFaceDetection = () => {
  const [status, setStatus] = useState<FaceModelStatus>("loading");
  const [checking, setChecking] = useState(false);
  const [landmarksReady, setLandmarksReady] = useState(false);

  useEffect(() => {
    let active = true;
    const models = `${import.meta.env.BASE_URL}models`;
    loadFaceApi()
      .then((faceapi) => {
        // The landmark model is optional: without it, the facing-the-camera checks are skipped.
        faceapi.nets.faceLandmark68TinyNet
          .loadFromUri(models)
          .then(() => active && setLandmarksReady(true))
          .catch(() => undefined);
        return faceapi.nets.tinyFaceDetector.loadFromUri(models);
      })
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
        const image = await loadImage(url);
        const detect = async (inputSize: number) => {
          const options = new faceapi.TinyFaceDetectorOptions({ inputSize });
          return landmarksReady
            ? (await faceapi.detectAllFaces(image, options).withFaceLandmarks(true)).map((result) => ({
                detection: result.detection,
                landmarks: result.landmarks,
              }))
            : (await faceapi.detectAllFaces(image, options)).map((detection) => ({ detection, landmarks: undefined }));
        };
        // The detector can miss a clear face at one scale and find it at another, so retry.
        let detections = await detect(DETECTOR_SIZES[0]);
        for (const size of DETECTOR_SIZES.slice(1)) {
          if (detections.length > 0) break;
          detections = await detect(size);
        }

        const [first] = detections;
        if (!first) return { valid: false, message: "No face found. Upload a clear, close-up headshot of just your head and shoulders, facing the camera." };
        if (detections.length > 1) {
          return { valid: false, message: "Multiple faces detected. Please upload a photo with only one person." };
        }
        if (first.detection.score < MIN_CONFIDENCE) {
          return { valid: false, message: "Face confidence too low. Please use a clearer photo." };
        }

        const { box } = first.detection;
        const problem = headshotProblem({
          imageWidth: image.naturalWidth,
          imageHeight: image.naturalHeight,
          box: { x: box.x, y: box.y, width: box.width, height: box.height },
          landmarks: first.landmarks && {
            leftEye: first.landmarks.getLeftEye(),
            rightEye: first.landmarks.getRightEye(),
            // Points 27–35 are the nose; index 3 of them (point 30) is the tip.
            noseTip: first.landmarks.getNose()[3] ?? first.landmarks.getNose()[0]!,
          },
        });
        if (problem) return { valid: false, message: problem };
        return { valid: true, message: "Headshot looks good." };
      } catch {
        // A detector failure should not block the applicant.
        return { valid: true, message: "Photo added." };
      } finally {
        URL.revokeObjectURL(url);
        setChecking(false);
      }
    },
    [status, landmarksReady]
  );

  return { status, checking, checkFace };
};
