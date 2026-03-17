import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RequestService, ProcessResponse } from './request';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss'],
})
export class App {
  // 🚀 Implementación de Signals para el estado reactivo
  promptInput = signal<string>('');
  isLoading = signal<boolean>(false);
  resultData = signal<ProcessResponse['data'] | null>(null);
  errorMessage = signal<string>('');

  constructor(private requestService: RequestService) {}

  submitRequest() {
    // Leemos el valor del signal con ()
    if (!this.promptInput().trim()) return;

    // Mutamos el estado con .set()
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.resultData.set(null);

    this.requestService.processPrompt(this.promptInput()).subscribe({
      next: (response) => {
        this.resultData.set(response.data);
        this.isLoading.set(false);
        this.promptInput.set(''); // Limpiamos el input
      },
      error: (err) => {
        this.errorMessage.set('Hubo un error procesando la solicitud.');
        this.isLoading.set(false);
      },
    });
  }
}
