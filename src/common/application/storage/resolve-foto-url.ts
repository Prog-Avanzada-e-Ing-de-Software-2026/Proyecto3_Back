import { Inject, Injectable } from '@nestjs/common';
import { OBJECT_STORAGE } from './object-storage.interface.js';
import type { IObjectStorage } from './object-storage.interface.js';

const VIGENCIA_FOTO_SEGUNDOS = 3600;

@Injectable()
export class ResolveFotoUrl {
  constructor(
    @Inject(OBJECT_STORAGE) private readonly storage: IObjectStorage,
  ) {}

  execute(clave: string | null): Promise<string | null> {
    return clave === null
      ? Promise.resolve(null)
      : this.storage.getReadUrl(clave, VIGENCIA_FOTO_SEGUNDOS);
  }
}
