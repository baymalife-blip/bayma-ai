import type { Assets, ChatMessage } from '../common/types';

export interface GenerateDto {
  templateKey?: string;
  brief?: string;
  assets?: Assets;
  history?: ChatMessage[];
}

export interface GenerateOk {
  html: string;
  remaining: number;
}

export interface GenerateLimit {
  limitReached: true;
  free: number;
  used: number;
}

export type GenerateResult = GenerateOk | GenerateLimit;
