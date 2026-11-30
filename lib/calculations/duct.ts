import { cmmToM3s } from "./airflow";

export type RectangularDuctResult = {
  widthMm: number;
  heightMm: number;
  areaM2: number;
  velocityMs: number;
  hydraulicDiameterMm: number;
  equivalentDiameterMm: number;
  aspectRatio: number;
};

export function calculateRectangularDuct(
  airflowCmm: number,
  widthMm: number,
  heightMm: number
): RectangularDuctResult {
  if (airflowCmm <= 0 || widthMm <= 0 || heightMm <= 0) {
    throw new Error("풍량과 덕트 치수는 0보다 커야 합니다.");
  }

  const airflowM3s = cmmToM3s(airflowCmm);
  const width = widthMm / 1000;
  const height = heightMm / 1000;

  const areaM2 = width * height;
  const velocityMs = airflowM3s / areaM2;

  const hydraulicDiameterMm =
    (2 * width * height) / (width + height) * 1000;

  // 일반적인 사각 덕트 등가직경 근사식
  const equivalentDiameterMm =
    (1.30 *
      Math.pow(width * height, 0.625) /
      Math.pow(width + height, 0.25)) * 1000;

  return {
    widthMm,
    heightMm,
    areaM2,
    velocityMs,
    hydraulicDiameterMm,
    equivalentDiameterMm,
    aspectRatio: Math.max(width, height) / Math.min(width, height),
  };
}

export function recommendRectangularDuct(
  airflowCmm: number,
  targetVelocityMs: number,
  standardSizesMm: number[] = [
    100, 150, 200, 250, 300, 350, 400, 450, 500,
    550, 600, 650, 700, 750, 800, 900, 1000,
    1100, 1200, 1300, 1400, 1500, 1600, 1800, 2000,
  ]
) {
  if (airflowCmm <= 0 || targetVelocityMs <= 0) {
    throw new Error("풍량과 목표 풍속은 0보다 커야 합니다.");
  }

  const requiredArea = cmmToM3s(airflowCmm) / targetVelocityMs;

  const candidates: RectangularDuctResult[] = [];

  for (const width of standardSizesMm) {
    for (const height of standardSizesMm) {
      if (width < height) continue;

      const result = calculateRectangularDuct(
        airflowCmm,
        width,
        height
      );

      if (
        result.areaM2 >= requiredArea &&
        result.aspectRatio <= 4
      ) {
        candidates.push(result);
      }
    }
  }

  candidates.sort((a, b) => {
    if (a.areaM2 !== b.areaM2) return a.areaM2 - b.areaM2;
    return a.aspectRatio - b.aspectRatio;
  });

  return candidates.slice(0, 10);
}