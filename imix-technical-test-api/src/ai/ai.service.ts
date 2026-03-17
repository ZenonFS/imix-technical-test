import { Injectable } from '@nestjs/common';

@Injectable()
export class AiService {
  // Simula el llamado a Vertex AI Gemini / Langchain
  async processTextWithAI(prompt: string): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(
          `[Mock IA Enrichment]: Analicé "${prompt}" y detecté un sentimiento positivo. Categoría: Asistencia.`,
        );
      }, 2000); // 2 segundos de simulación de latencia
    });
  }
}
