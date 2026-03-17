import { Controller, Post, Body } from '@nestjs/common';
import { AppService } from './app.service';

@Controller('api/v1/requests')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Post('process')
  async processRequest(@Body('prompt') prompt: string) {
    if (!prompt) {
      return { statusCode: 400, message: 'El prompt es requerido' };
    }
    const result = await this.appService.handleRequest(prompt);
    return {
      success: true,
      data: result,
    };
  }
}
