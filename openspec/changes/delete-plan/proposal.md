# Proposal

## Why

El backend ya permite registrar (HU 1), consultar el plan vigente (HU 3), listar e historial (HU 4), pero no eliminar planes. La HU 7 necesita que el profesor elimine un plan cargado que todavía no fue utilizado, sin afectar el historial de entrenamientos, y hoy no existe endpoint ni baja para `Plan`.

## What Changes

- Agregar `DELETE /api/planes/:planId` para dar de baja lógica un plan del profesor autenticado sobre un alumno asignado.
- Impedir la eliminación de un plan con entrenamientos asociados (RN-15) consultando un caso de uso del módulo `entrenamientos`, sin acoplar repositorios de otros agregados.
- Registrar la baja con la auditoría existente (`deletedAt`, `deletedById`, `updatedAt`, `updatedById`) y excluir el plan de las lecturas habituales.
- Cubrir con pruebas de dominio, aplicación, persistencia y HTTP los escenarios de la HU 7.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `planes`: agrega la baja lógica de un plan a la capacidad existente de alta, consulta y listado.

## Impact

- **Endpoint:** `DELETE /api/planes/:planId` con permiso `plan:eliminar`.
- **Módulo `planes`:** `DeletePlanUseCase`, `Plan.darDeBaja`, `IPlanRepository.eliminar`, ruta, Swagger y pruebas.
- **Módulo `entrenamientos`:** `ExistsEntrenamientosByPlanUseCase` exportado para verificar RN-15.
- **Base de datos:** sin migración; se usan las columnas de baja y auditoría existentes.
- **Frontend:** habilita la acción «Eliminar» con confirmación (HU 7).
- **Permisos:** `plan:eliminar` ya existe en el catálogo; no se agregan permisos.

## Fuera de alcance

- Modificar un plan (HU 6).
- Consultar alumnos sin plan o por terminar (HU 5).
- Borrado físico, migraciones y cambios de esquema.
- Cambios de roles, permisos o del catálogo.
