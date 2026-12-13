import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class PeriodoResponse {
  @ApiProperty({ type: String, format: 'date' }) desde!: string;

  @ApiProperty({ type: String, format: 'date' }) hasta!: string;
}

class IntervaloResponse extends PeriodoResponse {
  @ApiProperty({ minimum: 0 }) cantidad!: number;
}

export class AsistenciasResponse {
  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'date-time' },
  })
  fechas!: Date[];

  @ApiPropertyOptional({ type: [IntervaloResponse] })
  agrupacion?: IntervaloResponse[];
}

class MejorSerieResponse {
  @ApiProperty({ type: String, format: 'date-time' }) fecha!: Date;

  @ApiProperty() cantidad!: number;

  @ApiProperty({ type: Number, nullable: true }) peso!: number | null;
}

export class RecordResponse {
  @ApiProperty({ type: MejorSerieResponse, nullable: true })
  record!: MejorSerieResponse | null;
}

class PuntoEvolucionResponse extends MejorSerieResponse {
  @ApiPropertyOptional({
    type: PeriodoResponse,
    description:
      'Intervalo semanal o mensual recortado al período consultado, inclusive.',
  })
  intervalo?: PeriodoResponse;
}

export class EvolucionResponse {
  @ApiProperty({ type: [PuntoEvolucionResponse] })
  series!: PuntoEvolucionResponse[];

  @ApiProperty({ type: MejorSerieResponse, nullable: true })
  primera!: MejorSerieResponse | null;

  @ApiProperty({ type: MejorSerieResponse, nullable: true })
  ultima!: MejorSerieResponse | null;
}
