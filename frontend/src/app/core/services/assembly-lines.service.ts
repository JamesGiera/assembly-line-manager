import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AssemblyLine,
  AssemblyLineFilters,
  AssemblyLinePayload,
} from '../models/assembly-line.model';

@Injectable({ providedIn: 'root' })
export class AssemblyLinesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/assembly-lines`;

  /** Only the filters that are actually set are sent, so "no filter" stays "no filter". */
  list(filters: AssemblyLineFilters = {}): Observable<AssemblyLine[]> {
    let params = new HttpParams();

    if (filters.productId !== null && filters.productId !== undefined) {
      params = params.set('productId', filters.productId);
    }
    if (filters.active !== null && filters.active !== undefined) {
      params = params.set('active', filters.active);
    }

    return this.http.get<AssemblyLine[]>(this.baseUrl, { params });
  }

  get(id: number): Observable<AssemblyLine> {
    return this.http.get<AssemblyLine>(`${this.baseUrl}/${id}`);
  }

  create(payload: AssemblyLinePayload): Observable<AssemblyLine> {
    return this.http.post<AssemblyLine>(this.baseUrl, payload);
  }

  update(id: number, payload: Partial<AssemblyLinePayload>): Observable<AssemblyLine> {
    return this.http.patch<AssemblyLine>(`${this.baseUrl}/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
