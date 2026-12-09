import { PartialType } from '@nestjs/mapped-types';
import { CreateBoothAgentDto } from './create-booth-agent.dto';

export class UpdateBoothAgentDto extends PartialType(CreateBoothAgentDto) {}
