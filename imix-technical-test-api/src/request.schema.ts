import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class RequestProcess extends Document {
  @Prop({ required: true })
  prompt: string;

  @Prop({ default: 'PENDING', enum:['PENDING', 'COMPLETED', 'FAILED'] })
  status: string;

  @Prop()
  aiResult: string;
}

export const RequestProcessSchema = SchemaFactory.createForClass(RequestProcess);