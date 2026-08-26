import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { Response } from 'express';

/**
 * Last line of defence for database constraint violations.
 *
 * The services translate the *expected* conflicts into explicit HTTP exceptions
 * themselves (with a message the user can act on). This filter exists so that a
 * race condition between the check and the write still produces a proper 4xx
 * instead of a 500 with a Prisma stack trace.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter<Prisma.PrismaClientKnownRequestError> {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    switch (exception.code) {
      case 'P2002':
        return this.send(response, HttpStatus.CONFLICT, 'Conflict', this.uniqueMessage(exception));
      case 'P2003':
        return this.send(
          response,
          HttpStatus.BAD_REQUEST,
          'Bad Request',
          'The request references a related record that does not exist',
        );
      case 'P2025':
        return this.send(
          response,
          HttpStatus.NOT_FOUND,
          'Not Found',
          'The requested record was not found',
        );
      default:
        this.logger.error(`Unhandled Prisma error ${exception.code}`, exception.stack);
        return this.send(
          response,
          HttpStatus.INTERNAL_SERVER_ERROR,
          'Internal Server Error',
          'Unexpected database error',
        );
    }
  }

  /** `meta.target` holds the columns of the violated unique index, when Prisma knows them. */
  private uniqueMessage(exception: Prisma.PrismaClientKnownRequestError): string {
    const target = exception.meta?.['target'];

    let fields = 'value';
    if (Array.isArray(target)) {
      fields = target.join(', ');
    } else if (typeof target === 'string') {
      fields = target;
    }

    return `A record with the same ${fields} already exists`;
  }

  private send(response: Response, statusCode: number, error: string, message: string): void {
    response.status(statusCode).json({ statusCode, message, error });
  }
}
