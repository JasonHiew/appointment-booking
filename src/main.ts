import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import configuration from './config/configuration';
import { ValidationPipe } from '@nestjs/common';

const config = configuration();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable validation pipe (for DTO validation)
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    transformOptions: {
      enableImplicitConversion: true
    },
    whitelist: true, // Strips out properties not in DTO
  }));

  await app.listen(config.port);
}
bootstrap();
