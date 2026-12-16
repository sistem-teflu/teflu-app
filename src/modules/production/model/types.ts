export const DOBLADO_MACHINES = ['D-228', 'D-229', 'D-232', 'D-233', 'D-236'] as const;
export type DobladoMachine = (typeof DOBLADO_MACHINES)[number];

export interface ProductionLog {
  id: number;
  componente: string;
  machineCode: string;
  pieces: number;
  hadChange: boolean;
  comments: string | null;
  turno: string;
  adjusterId: string;
  adjusterName: string;
  createdAt: Date;
}