export const MACHINE_TYPES = ['principal', 'opcional'] as const;
export type MachineType = (typeof MACHINE_TYPES)[number];

export const MACHINE_TYPE_LABELS: Record<MachineType, string> = {
  principal: 'Principal',
  opcional: 'Opcional',
};

export interface PartNumberRow {
  id: number;
  customer: string;
  machineCode: string;
  partNumber: string;
  machineType: MachineType;
  cycleTime: number;
  ratePerHour: number;
  active: boolean;
}