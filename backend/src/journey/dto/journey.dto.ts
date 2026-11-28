import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  IsEnum,
  IsDateString,
  IsArray,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum JourneyEventStatusDto {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum JourneyCategoryDto {
  MAJOR_EVENT = 'MAJOR_EVENT',
  WELFARE_ACTIVITY = 'WELFARE_ACTIVITY',
  ADMIN_MEETING = 'ADMIN_MEETING',
  PUBLIC_SERVICE = 'PUBLIC_SERVICE',
  CAMPAIGN = 'CAMPAIGN',
  GENERAL = 'GENERAL',
}

export interface JourneyMediaItem {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  url: string;
  thumbnailUrl?: string;
  caption?: string;
  captionTa?: string;
}

export interface JourneyHighlightItem {
  text: string;
  textTa?: string;
}

export class JourneyFilterDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @IsOptional()
  @IsEnum(JourneyCategoryDto)
  category?: JourneyCategoryDto;

  @IsOptional()
  @IsEnum(JourneyEventStatusDto)
  status?: JourneyEventStatusDto;

  @IsOptional()
  @IsString()
  search?: string;
}

export class CreateJourneyEventDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  titleTa?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  descriptionTa?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  locationTa?: string;

  @IsOptional()
  @IsString()
  chiefGuest?: string;

  @IsOptional()
  @IsString()
  chiefGuestTa?: string;

  @IsDateString()
  eventDate: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @IsOptional()
  @IsEnum(JourneyCategoryDto)
  category?: JourneyCategoryDto;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  participantsCount?: number;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsArray()
  media?: JourneyMediaItem[];

  @IsOptional()
  @IsEnum(JourneyEventStatusDto)
  status?: JourneyEventStatusDto;
}

export class UpdateJourneyEventDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  titleTa?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  descriptionTa?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  locationTa?: string;

  @IsOptional()
  @IsString()
  chiefGuest?: string;

  @IsOptional()
  @IsString()
  chiefGuestTa?: string;

  @IsOptional()
  @IsDateString()
  eventDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @IsOptional()
  @IsEnum(JourneyCategoryDto)
  category?: JourneyCategoryDto;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  participantsCount?: number;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @IsOptional()
  @IsArray()
  media?: JourneyMediaItem[];

  @IsOptional()
  @IsEnum(JourneyEventStatusDto)
  status?: JourneyEventStatusDto;
}

export class UpdateJourneyStatusDto {
  @IsEnum(JourneyEventStatusDto)
  status: JourneyEventStatusDto;
}

export class UpsertYearConfigDto {
  @IsOptional()
  @IsBoolean()
  isUpcoming?: boolean;

  @IsOptional()
  @IsArray()
  highlights?: JourneyHighlightItem[];
}
