import { OmitType } from '@nestjs/mapped-types';
import { CreatePlanDto } from './create-plan.dto.js';

/**
 * Igual que el alta, sin `alumnoId`: la HU 6 prohíbe cambiar el alumno ni el
 * número de plan. El `ValidationPipe` rechaza esas propiedades con `400`.
 */
export class UpdatePlanDto extends OmitType(CreatePlanDto, [
  'alumnoId',
] as const) {}
