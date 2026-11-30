import { cmmToM3s } from "./airflow";

export type PressureLossInput = {
  airflowCmm: number;
  diameterMm: number;
  lengthM: number;

  // 공기 물성 및 덕트 조건
  airDensity?: number;
  airViscosity?: number;
  roughnessMm?: number;

  // 국부손실계수: 엘보, 티, 댐퍼 등의 K값
  localLossCoefficients?: number[];

  // 국부손실계수 합계를 직접 입력하는 방식도 지원
  localLossK?: number;
};

export type PressureLossResult = {
  airflowCmm: number;
  airflowM3s: number;
  diameterMm: number;
  lengthM: number;
  areaM2: number;
  velocityMs: number;
  reynoldsNumber: number;
  frictionFactor: number;
  dynamicPressurePa: number;
  straightLossPa: number;
  localLossK: number;
  localLossPa: number;
  totalPressureLossPa: number;
  totalPressurePa: number;
};

export function calculatePressureLoss(
  input: PressureLossInput
): PressureLossResult {
  const {
    airflowCmm,
    diameterMm,
    lengthM,
    airDensity = 1.2,
    airViscosity = 1.81e-5,
    roughnessMm = 0.15,
    localLossCoefficients = [],
    localLossK,
  } = input;

  // 입력값 검증
  if (
    airflowCmm <= 0 ||
    diameterMm <= 0 ||
    lengthM < 0 ||
    airDensity <= 0 ||
    airViscosity <= 0 ||
    roughnessMm < 0
  ) {
    throw new Error("압력손실 계산 입력값을 확인해 주세요.");
  }

  if (
    localLossCoefficients.some(
      (coefficient) =>
        !Number.isFinite(coefficient) || coefficient < 0
    ) ||
    (localLossK !== undefined &&
      (!Number.isFinite(localLossK) || localLossK < 0))
  ) {
    throw new Error("국부손실계수 K값은 0 이상이어야 합니다.");
  }

  const airflowM3s = cmmToM3s(airflowCmm);
  const diameterM = diameterMm / 1000;
  const roughnessM = roughnessMm / 1000;

  // 원형 덕트 단면적
  const areaM2 = (Math.PI * diameterM ** 2) / 4;

  // 덕트 내부 풍속
  const velocityMs = airflowM3s / areaM2;

  // 레이놀즈수
  const reynoldsNumber =
    (airDensity * velocityMs * diameterM) / airViscosity;

  // 마찰계수 계산
  let frictionFactor: number;

  if (reynoldsNumber < 2300) {
    // 층류
    frictionFactor = 64 / reynoldsNumber;
  } else {
    // 난류: Swamee-Jain 식으로 초기값 산정
    const relativeRoughness = roughnessM / diameterM;

    frictionFactor =
      0.25 /
      Math.pow(
        Math.log10(
          relativeRoughness / 3.7 +
            5.74 / Math.pow(reynoldsNumber, 0.9)
        ),
        2
      );

    // Colebrook-White 반복 계산
    for (let i = 0; i < 20; i++) {
      const nextFactor =
        1 /
        Math.pow(
          -2 *
            Math.log10(
              relativeRoughness / 3.7 +
                2.51 /
                  (reynoldsNumber * Math.sqrt(frictionFactor))
            ),
          2
        );

      if (Math.abs(nextFactor - frictionFactor) < 1e-8) {
        frictionFactor = nextFactor;
        break;
      }

      frictionFactor = nextFactor;
    }
  }

  // 동압(Pa)
  const dynamicPressurePa =
    (airDensity * velocityMs ** 2) / 2;

  // 직관 마찰손실(Pa): Darcy-Weisbach
  const straightLossPa =
    frictionFactor *
    (lengthM / diameterM) *
    dynamicPressurePa;

  // 국부손실계수 합계
  const calculatedLocalLossK =
    localLossCoefficients.reduce(
      (sum, coefficient) => sum + coefficient,
      0
    );

  const totalLocalLossK =
    localLossK !== undefined
      ? localLossK
      : calculatedLocalLossK;

  // 국부손실(Pa)
  const localLossPa =
    totalLocalLossK * dynamicPressurePa;

  // 총 압력손실(Pa)
  const totalPressureLossPa =
    straightLossPa + localLossPa;

  return {
    airflowCmm,
    airflowM3s,
    diameterMm,
    lengthM,
    areaM2,
    velocityMs,
    reynoldsNumber,
    frictionFactor,
    dynamicPressurePa,
    straightLossPa,
    localLossK: totalLocalLossK,
    localLossPa,
    totalPressureLossPa,
    totalPressurePa: totalPressureLossPa,
  };
}