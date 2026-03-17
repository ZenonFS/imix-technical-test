import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface ProcessResponse {
  success: boolean;
  data: {
    _id: string;
    prompt: string;
    status: string;
    aiResult: string;
    createdAt: string;
  };
}

@Injectable({ providedIn: 'root' })
export class RequestService {
  private apiUrl = 'http://localhost:3000/api/v1/requests/process';

  constructor(private http: HttpClient) {}

  processPrompt(prompt: string): Observable<ProcessResponse> {
    return this.http.post<ProcessResponse>(this.apiUrl, { prompt });
  }
}
