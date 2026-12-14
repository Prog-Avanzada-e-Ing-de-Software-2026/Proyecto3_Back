import { Module } from '@nestjs/common';
import { AppModule } from '../app.module.js';
import { ObjectStorageModule } from '../common/infrastructure/storage/object-storage.module.js';

@Module({ imports: [AppModule, ObjectStorageModule] })
export class CatalogoSeedModule {}
