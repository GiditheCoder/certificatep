/**
 * Rules for a passport-style headshot, checked against the face the detector found.
 * Pure functions (no face-api import), so they are cheap to test and tune.
 *
 * The detector's box covers roughly eyebrows to chin, not the whole head, so the size limits
 * are for that box: in a head-and-shoulders photo it is about a third to a half of the height.
 */

export const HEADSHOT_RULES = {
  /** Shortest side of the image, in pixels, so it prints clearly. */
  minSide: 300,
  /** Width ÷ height above this is a landscape photo. */
  maxAspect: 1.1,
  /** Face box height as a share of the image height. */
  minFaceHeight: 0.25,
  maxFaceHeight: 0.8,
  /** How far the face centre may sit from the middle, as a share of the width. */
  maxCentreOffsetX: 0.2,
  /** Face centre must fall between these shares of the height (upper-middle). */
  minCentreY: 0.2,
  maxCentreY: 0.65,
  /** Room needed above the face box (for the forehead and hair) and at the other edges. */
  minTopMargin: 0.06,
  minSideMargin: 0.01,
  /** Head tilt: angle of the line between the eyes, in degrees. */
  maxTiltDegrees: 12,
  /** Nose tip position between the eyes (0 = left eye, 1 = right eye); outside this is a side view. */
  minNoseRatio: 0.3,
  maxNoseRatio: 0.7,
} as const;

export interface Point {
  x: number;
  y: number;
}

export interface FaceGeometry {
  imageWidth: number;
  imageHeight: number;
  box: { x: number; y: number; width: number; height: number };
  /** Present when the landmark model loaded; without it the facing checks are skipped. */
  landmarks?: { leftEye: Point[]; rightEye: Point[]; noseTip: Point };
}

const centre = (points: Point[]): Point => ({
  x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
  y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
});

const FACE_THE_CAMERA = "Face the camera directly, with your head straight.";

/**
 * The first rule the photo breaks, as a message for the applicant, or null for a good headshot.
 */
export const headshotProblem = ({ imageWidth: width, imageHeight: height, box, landmarks }: FaceGeometry): string | null => {
  const rules = HEADSHOT_RULES;

  if (Math.min(width, height) < rules.minSide) {
    return `This photo is too small (${width} × ${height} pixels). Use one at least ${rules.minSide} × ${rules.minSide} pixels.`;
  }
  if (width / height > rules.maxAspect) {
    return "Use a portrait or square photo, not a landscape one.";
  }

  const faceHeight = box.height / height;
  if (faceHeight < rules.minFaceHeight) {
    return "Your face is too small in this photo. Upload a close-up headshot showing just your head and shoulders.";
  }
  if (faceHeight > rules.maxFaceHeight) {
    return "The photo is too close. Leave some space around your head and shoulders.";
  }

  const outside =
    box.y < height * rules.minTopMargin ||
    box.x < width * rules.minSideMargin ||
    box.x + box.width > width * (1 - rules.minSideMargin) ||
    box.y + box.height > height * (1 - rules.minSideMargin);
  if (outside) {
    return "Part of your head is cut off. Make sure your whole head fits in the photo, with space above it.";
  }

  const centreX = (box.x + box.width / 2) / width;
  const centreY = (box.y + box.height / 2) / height;
  if (Math.abs(centreX - 0.5) > rules.maxCentreOffsetX || centreY < rules.minCentreY || centreY > rules.maxCentreY) {
    return "Centre your face in the photo.";
  }

  if (landmarks) {
    const left = centre(landmarks.leftEye);
    const right = centre(landmarks.rightEye);
    const tilt = Math.abs((Math.atan2(right.y - left.y, right.x - left.x) * 180) / Math.PI);
    if (tilt > rules.maxTiltDegrees) return FACE_THE_CAMERA;

    const eyeSpan = right.x - left.x;
    const noseRatio = eyeSpan > 0 ? (landmarks.noseTip.x - left.x) / eyeSpan : 0.5;
    if (noseRatio < rules.minNoseRatio || noseRatio > rules.maxNoseRatio) return FACE_THE_CAMERA;
  }

  return null;
};
