import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';

/**
 * Everything that has to be true for both the real server and the integration
 * tests. Keeping it here means the tests exercise the same pipes, filters and
 * serialization rules as production.
 */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip properties without a decorator
      forbidNonWhitelisted: true, // ...and reject the request if there were any
      transform: true, // turn payloads into DTO instances
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useGlobalFilters(new PrismaExceptionFilter());
}

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Assembly Lines API')
    .setDescription(
      'REST API for managing products, assembly lines, workstations and the ordered ' +
        'allocation of workstations to assembly lines.\n\n' +
        'Sign in with `POST /auth/login` (demo user `admin@example.com` / `Admin123!`), ' +
        'then press **Authorize** and paste the returned `accessToken`.',
    )
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' }, 'bearer')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });
}
