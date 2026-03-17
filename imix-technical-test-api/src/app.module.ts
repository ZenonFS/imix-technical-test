import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiService } from './ai/ai.service';
import { RequestProcess, RequestProcessSchema } from './request.schema';

@Module({
  imports: [
    MongooseModule.forRoot('mongodb://localhost:27017/imix-test '),
    MongooseModule.forFeature([
      { name: RequestProcess.name, schema: RequestProcessSchema },
    ]),
  ],
  controllers: [AppController],
  providers: [AppService, AiService],
})
export class AppModule {}
