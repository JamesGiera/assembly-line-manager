/** One workstation allocated to an assembly line, in its current position. */
export interface Allocation {
  workstationId: number;
  position: number;
  shortName: string;
  name: string;
  pcName: string;
}
