export interface Product {
  id: number;
  name: string;
  assemblyLineCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPayload {
  name: string;
}
