import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Allocation } from '../models/allocation.model';

/**
 * Every call returns the full, ordered allocation list, so the component always
 * renders what the database actually holds instead of a locally patched copy.
 */
@Injectable({ providedIn: 'root' })
export class AllocationsService {
  private readonly http = inject(HttpClient);

  private url(assemblyLineId: number): string {
    return `${environment.apiUrl}/assembly-lines/${assemblyLineId}/workstations`;
  }

  list(assemblyLineId: number): Observable<Allocation[]> {
    return this.http.get<Allocation[]>(this.url(assemblyLineId));
  }

  allocate(assemblyLineId: number, workstationId: number): Observable<Allocation[]> {
    return this.http.post<Allocation[]>(this.url(assemblyLineId), { workstationId });
  }

  deallocate(assemblyLineId: number, workstationId: number): Observable<Allocation[]> {
    return this.http.delete<Allocation[]>(`${this.url(assemblyLineId)}/${workstationId}`);
  }

  reorder(assemblyLineId: number, workstationIds: number[]): Observable<Allocation[]> {
    return this.http.put<Allocation[]>(`${this.url(assemblyLineId)}/reorder`, { workstationIds });
  }
}
