import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Workstation, WorkstationPayload } from '../models/workstation.model';

@Injectable({ providedIn: 'root' })
export class WorkstationsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/workstations`;

  list(): Observable<Workstation[]> {
    return this.http.get<Workstation[]>(this.baseUrl);
  }

  create(payload: WorkstationPayload): Observable<Workstation> {
    return this.http.post<Workstation>(this.baseUrl, payload);
  }

  update(id: number, payload: Partial<WorkstationPayload>): Observable<Workstation> {
    return this.http.patch<Workstation>(`${this.baseUrl}/${id}`, payload);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
