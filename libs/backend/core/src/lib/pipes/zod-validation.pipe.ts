import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { ZodSchema } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw new BadRequestException({
        error: 'VALIDATION_ERROR',
        message:
          details.map((detail) => detail.message).join('. ') ||
          'Validation failed',
        details,
      });
    }
    return result.data;
  }
}

export function ZodBody(schema: ZodSchema): ZodValidationPipe {
  return new ZodValidationPipe(schema);
}
