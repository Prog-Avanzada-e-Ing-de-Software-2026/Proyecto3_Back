import { raw } from '@mikro-orm/core';
import type { QBFilterQuery } from '@mikro-orm/postgresql';

// Solo admite identificadores simples en snake_case: la columna se interpola
// en el SQL y no puede contener expresiones, espacios ni nombres camelCase.
const COLUMNA = /^[a-z][a-z0-9_]*$/;

/**
 * Condición de búsqueda por coincidencia parcial sobre columnas de texto.
 *
 * La base normaliza los diacríticos y las mayúsculas en la columna y en el
 * patrón (`lower(unaccent(...))`), así que `extension` encuentra `Extensión`.
 * Recibe nombres de columna en snake_case.
 */
export class PartialMatchQueryHelper {
  static buildPartialMatchCondition<T>(
    term: string | null | undefined,
    // La tupla exige al menos una columna; keyof T limita los nombres en TypeScript.
    columns: readonly [keyof T & string, ...(keyof T & string)[]],
  ): QBFilterQuery<T> {
    // Elimina espacios de los extremos sin fallar si el término no fue enviado.
    const texto = term?.trim();

    // Un filtro vacío no agrega restricciones a la consulta que lo recibe.
    if (!texto) return {};

    // En LIKE, % representa cualquier secuencia y _ un carácter. Se escapan
    // junto con la barra inversa para buscar el texto literal del usuario.
    // $& representa la coincidencia del replace; los % externos buscan contenido.
    const patron = `%${texto.replace(/[\\%_]/g, '\\$&')}%`;

    return {
      // Basta con que el término aparezca en cualquiera de las columnas (OR).
      $or: columns.map((columna) => {
        if (!COLUMNA.test(columna)) {
          throw new Error(
            `partialMatchQueryHelper: "${columna}" no es una columna; usá su nombre en snake_case.`,
          );
        }

        return {
          // raw permite usar una expresión SQL como clave del filtro. MikroORM
          // aporta el alias de la tabla; unaccent quita diacríticos y lower baja
          // a minúsculas para comparar sin distinguir acentos ni mayúsculas.
          [raw((alias) => `lower(unaccent(${alias}.${columna}))`)]: {
            // Normaliza también el patrón. El ? recibe un parámetro separado:
            // el texto del usuario no se interpola como parte del SQL.
            $like: raw('lower(unaccent(?))', [patron]),
          },
        };
      }),
    } as QBFilterQuery<T>;
  }
}
