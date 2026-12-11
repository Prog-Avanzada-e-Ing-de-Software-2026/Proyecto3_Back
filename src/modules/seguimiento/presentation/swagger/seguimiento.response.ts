import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class IntervaloResponse {
  @ApiProperty({ type: String, format: 'date' }) desde!: string;

  @ApiProperty({ type: String, format: 'date' }) hasta!: string;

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

class VariacionResponse {
  @ApiProperty() cantidad!: number;

  @ApiProperty({ type: Number, nullable: true }) peso!: number | null;
}

class MarcaResponse {
  @ApiProperty({ type: String, format: 'date-time' }) fecha!: Date;

  @ApiProperty() cantidad!: number;

  @ApiProperty({ type: Number, nullable: true }) peso!: number | null;
}

export class RecordResponse {
  @ApiProperty({ type: MarcaResponse, nullable: true })
  record!: MarcaResponse | null;
}

export class EvolucionResponse {
  @ApiProperty({ type: [MarcaResponse] }) series!: MarcaResponse[];

  @ApiProperty({ type: MarcaResponse, nullable: true })
  primera!: MarcaResponse | null;

  @ApiProperty({ type: MarcaResponse, nullable: true })
  ultima!: MarcaResponse | null;

  @ApiProperty({
    type: VariacionResponse,
    nullable: true,
    description:
      'Diferencia entre la última y la primera sesión del período, independiente del agrupamiento.',
  })
  variacion!: VariacionResponse | null;
}
