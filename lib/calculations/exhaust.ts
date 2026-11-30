export type ExhaustEquipment = {
  equipmentNo: string;
  equipmentName: string;
  exhaustType: string;
  airflowCmm: number;
  quantity: number;
  operatingQuantity: number;
};

export type ExhaustCalculationInput = {
  equipment: ExhaustEquipment[];
  simultaneityFactor?: number;
  marginPercent?: number;
};

export function calculateExhaust(
  input: ExhaustCalculationInput
) {
  const {
    equipment,
    simultaneityFactor = 1,
    marginPercent = 10,
  } = input;

  if (
    simultaneityFactor <= 0 ||
    simultaneityFactor > 1 ||
    marginPercent < 0
  ) {
    throw new Error("동시사용률 또는 여유율을 확인해 주세요.");
  }

  const details = equipment.map((item) => {
    if (
      item.airflowCmm < 0 ||
      item.quantity < 0 ||
      item.operatingQuantity < 0 ||
      item.operatingQuantity > item.quantity
    ) {
      throw new Error(
        `${item.equipmentNo}의 장비 입력값을 확인해 주세요.`
      );
    }

    return {
      ...item,
      installedAirflowCmm:
        item.airflowCmm * item.quantity,
      operatingAirflowCmm:
        item.airflowCmm * item.operatingQuantity,
      standbyQuantity:
        item.quantity - item.operatingQuantity,
    };
  });

  const installedAirflowCmm = details.reduce(
    (sum, item) => sum + item.installedAirflowCmm,
    0
  );

  const operatingAirflowCmm = details.reduce(
    (sum, item) => sum + item.operatingAirflowCmm,
    0
  );

  const simultaneousAirflowCmm =
    operatingAirflowCmm * simultaneityFactor;

  const designAirflowCmm =
    simultaneousAirflowCmm * (1 + marginPercent / 100);

  return {
    details,
    installedAirflowCmm,
    operatingAirflowCmm,
    standbyAirflowCmm:
      installedAirflowCmm - operatingAirflowCmm,
    simultaneityFactor,
    simultaneousAirflowCmm,
    marginPercent,
    designAirflowCmm,
    designAirflowM3s: designAirflowCmm / 60,
  };
}