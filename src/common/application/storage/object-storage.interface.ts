/** Token de inyección para solicitar almacenamiento sin depender del adaptador concreto. */
export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');

/** Contrato de almacenamiento de objetos independiente del proveedor utilizado. */
export interface IObjectStorage {
  /**
   * Sube los bytes de body bajo la clave key, con contentType como tipo MIME.
   * Devuelve la clave del objeto almacenado, no una URL de acceso.
   */
  upload(input: {
    key: string;
    body: Uint8Array;
    contentType: string;
  }): Promise<string>;
  /** Elimina el objeto identificado por su clave de almacenamiento. */
  delete(key: string): Promise<void>;
  /** Genera una URL temporal de lectura con una duración de expiresIn segundos. */
  getReadUrl(key: string, expiresIn: number): Promise<string>;
}
