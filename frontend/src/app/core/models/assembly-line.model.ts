export interface AssemblyLineProduct {
  id: number;
  name: string;
}

export interface AssemblyLine {
  id: number;
  name: string;
  active: boolean;
  productId: number;
  product: AssemblyLineProduct;
  workstationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssemblyLinePayload {
  name: string;
  productId: number;
  active?: boolean;
}

/** Filters accepted by `GET /assembly-lines`; both may be used together. */
export interface AssemblyLineFilters {
  productId?: number | null;
  active?: boolean | null;
}
