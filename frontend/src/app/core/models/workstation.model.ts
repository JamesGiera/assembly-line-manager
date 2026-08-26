export interface Workstation {
  id: number;
  shortName: string;
  name: string;
  pcName: string;
  allocationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkstationPayload {
  shortName: string;
  name: string;
  pcName: string;
}
