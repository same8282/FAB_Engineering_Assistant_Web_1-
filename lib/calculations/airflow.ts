export type AirflowResult = {
  airflowCmm: number;
  airflowM3s: number;
  velocityMs: number;
  areaM2: number;
};

export const STANDARD_ROUND_DIAMETERS = [
  100, 125, 150, 175, 200, 225, 250, 275, 300,
  325, 350, 375, 400, 450, 500, 550, 600, 650,
  700, 750, 800, 850, 900, 1000, 1100, 1200,
  1300, 1400, 1500, 1600, 1800, 2000,
];

export function cmmToM3s(cmm: number): number {
  return cmm / 60;
}

export function m3sToCmm(m3s: number): number {
  return m3s * 60;
}

export function calculateAirflow(
  airflowCmm: number,
  velocityMs: number
): AirflowResult {
  if (airflowCmm <= 0 || velocityMs <= 0) {
    throw new Error("풍량과 풍속은 0보다 커야 합니다.");
  }

  const airflowM3s = cmmToM3s(airflowCmm);
  const areaM2 = airflowM3s / velocityMs;

  return {
    airflowCmm,
    airflowM3s,
    velocityMs,
    areaM2,
  };
}

export function calculateRoundDuctDiameter(
  airflowCmm: number,
  velocityMs: number
) {
  const result = calculateAirflow(airflowCmm, velocityMs);

  const diameterMm = Math.sqrt(
    (4 * result.areaM2) / Math.PI
  ) * 1000;

  const standardDiameter = STANDARD_ROUND_DIAMETERS.find(
    (diameter) => diameter >= diameterMm
  );

  const selectedDiameterMm =
    standardDiameter ?? Math.ceil(diameterMm / 100) * 100;

  const actualArea =
    (Math.PI * Math.pow(selectedDiameterMm / 1000, 2)) / 4;

  return {
    ...result,
    theoreticalDiameterMm: diameterMm,
    selectedDiameterMm,
    actualVelocityMs: result.airflowM3s / actualArea,
  };
}