export interface BulkUpdateCadreFieldsDto {
  boothNo?: string | null;
  panchayat?: string | null;
  village?: string | null;
  area?: string | null;
  remarks?: string | null;
}

export interface BulkUpdateKilaiCadreItemDto extends BulkUpdateCadreFieldsDto {
  cadreId: string;
}

export class BulkUpdateKilaiCadresDto {
  cadreIds?: string[];
  fields?: BulkUpdateCadreFieldsDto;
  items?: BulkUpdateKilaiCadreItemDto[];
}
