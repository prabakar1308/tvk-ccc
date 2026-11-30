import { IsOptional, IsString, IsNumber, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ReportFilterDto {
  @ApiPropertyOptional({ description: 'District ID' })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiPropertyOptional({ description: 'Constituency / District Group' })
  @IsOptional()
  @IsString()
  constituency?: string;

  @ApiPropertyOptional({ description: 'Block name or code (KURINJIPADI / CUDDALORE)' })
  @IsOptional()
  @IsString()
  block?: string;

  @ApiPropertyOptional({ description: 'Union ID' })
  @IsOptional()
  @IsString()
  unionId?: string;

  @ApiPropertyOptional({ description: 'Panchayat ID' })
  @IsOptional()
  @IsString()
  panchayatId?: string;

  @ApiPropertyOptional({ description: 'Village ID' })
  @IsOptional()
  @IsString()
  villageId?: string;

  @ApiPropertyOptional({ description: 'Kilai ID' })
  @IsOptional()
  @IsString()
  kilaiId?: string;

  @ApiPropertyOptional({ description: 'Wing ID' })
  @IsOptional()
  @IsString()
  wingId?: string;

  @ApiPropertyOptional({ description: 'Start Date (ISO 8601 string)' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End Date (ISO 8601 string)' })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Election Year (e.g. 2026, 2024)' })
  @IsOptional()
  @IsString()
  electionYear?: string;

  @ApiPropertyOptional({ description: 'Search term' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Tab to query', enum: ['unions', 'kilais', 'wings', 'activities', 'booths'] })
  @IsOptional()
  @IsIn(['unions', 'kilais', 'wings', 'activities', 'booths'])
  tab?: 'unions' | 'kilais' | 'wings' | 'activities' | 'booths';

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Limit per page', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 10;

  @ApiPropertyOptional({ description: 'Sort column name' })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ description: 'Sort direction', enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'asc';
}
