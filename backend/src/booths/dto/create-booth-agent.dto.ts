import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBoothAgentDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  tamilName?: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsOptional()
  @IsString()
  unionId?: string;

  @IsOptional()
  @IsString()
  panchayat?: string;

  @IsOptional()
  @IsString()
  panchayatId?: string;

  @IsOptional()
  @IsString()
  village?: string;

  @IsOptional()
  @IsString()
  villageId?: string;
}
