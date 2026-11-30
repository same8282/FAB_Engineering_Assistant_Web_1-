import { cmmToM3s } from "./airflow";

export type FanCalculationInput = {
  airflowCmm: number;
  totalPressurePa: number;
  fanEfficiency: number;
  motorEfficiency?: number;
  safetyFactor?: number;
};

export function calculateFan(
  input: FanCalculationInput
) {
  const {
    airflowCmm,
    totalPressurePa,
    fanEfficiency,
    motorEfficiency = 0.9,
    safetyFactor = 1.1,
  } = input;

  if (
    airflowCmm <= 0 ||
    totalPressurePa <= 0 ||
    fanEfficiency <= 0 ||
    fanEfficiency > 1 ||
    motorEfficiency <= 0 ||
    motorEfficiency > 1 ||
    safetyFactor < 1
  ) {
    throw new Error("팬 계산 입력값을 확인해 주세요.");
  }

  const airflowM3s = cmmToM3s(airflowCmm);

  // 공기동력(kW)
  const airPowerKw =
    (airflowM3s * totalPressurePa) / 1000;

  // 팬 축동력(kW)
  const shaftPowerKw =
    airPowerKw / fanEfficiency;

  // 모터 입력 요구동력(kW)
  const motorInputKw =
    shaftPowerKw / motorEfficiency;

  // 안전율 적용 선정 요구동력
  const requiredMotorKw =
    motorInputKw * safetyFactor;

  const standardMotorSizesKw = [
    0.75, 1.1, 1.5, 2.2, 3.7, 5.5, 7.5,
    11, 15, 18.5, 22, 30, 37, 45, 55,
    75, 90, 110, 132, 160, 200, 250,
  ];

  const recommendedMotorKw =
    standardMotorSizesKw.find(
      (size) => size >= requiredMotorKw
    ) ?? null;

  return {
    airflowCmm,
    airflowM3s,
    totalPressurePa,
    airPowerKw,
    shaftPowerKw,
    motorInputKw,
    safetyFactor,
    requiredMotorKw,
    recommendedMotorKw,
    fanEfficiency,
    motorEfficiency,
  };
}