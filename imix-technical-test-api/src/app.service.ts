import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RequestProcess } from './request.schema';
import { AiService } from './ai/ai.service';

@Injectable()
export class AppService {
  constructor(
    @InjectModel(RequestProcess.name)
    private requestModel: Model<RequestProcess>,
    private aiService: AiService,
  ) {}

  async handleRequest(prompt: string) {
    // 1. Guardar en MongoDB estado PENDING
    const newRequest = new this.requestModel({ prompt, status: 'PENDING' });
    await newRequest.save();

    try {
      // 2. Simular IA (En producción esto podría ir a una cola para procesamiento asíncrono)
      const aiResponse = await this.aiService.processTextWithAI(prompt);

      // 3. Actualizar MongoDB y retornar
      newRequest.aiResult = aiResponse;
      newRequest.status = 'COMPLETED';
      return await newRequest.save();
    } catch (error) {
      newRequest.status = 'FAILED';
      await newRequest.save();
      throw new InternalServerErrorException(
        'Error procesando la solicitud en la IA',
      );
    }
  }
}
