# Proposal

## Why

El Alumno y su Profesor necesitan evaluar la constancia y el progreso sin recorrer el detalle de cada entrenamiento. La vista por semana o mes permite comparar las mejores series en períodos largos.

## What Changes

- Ofrecer fechas de asistencia y conteos opcionales por semana o mes, incluidos los intervalos vacíos (HU 11, RN-40).
- Consultar el récord histórico de un ejercicio (HU 12, RN-41 y RN-42).
- Mostrar la evolución por entrenamiento, semana o mes y el intervalo calendario de las mejores series agrupadas y las mejores series de la primera y la última sesión del período. Actualizar la HU 13 y la RN-42 para reflejar los agrupamientos (RN-40 a RN-42).
- Limitar las consultas al titular activo y a su Profesor activo asignado (HU 11 a HU 13, RN-34 y RN-35).

## Capabilities

### New Capabilities

- `seguimiento` — consultas de asistencias, récord histórico y evolución por ejercicio.

### Modified Capabilities

Ninguna.

## Impact

Seguimiento expone tres consultas HTTP. Entrenamientos aporta fechas y series, Ejercicios resuelve el ejercicio y Alumnos y Profesores permiten comprobar el acceso. Se reutilizan las tablas existentes.

## Fuera de alcance

La selección de alumnos, la búsqueda por nombre y la representación de listas y gráficos corresponden al frontend con las consultas disponibles. Quedan fuera la escritura de entrenamientos y la persistencia de estadísticas.
