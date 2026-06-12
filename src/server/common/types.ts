// Доменные типы, общие для всех модулей.

export interface User {
  id: string;
  name: string;
  login: string;
  salt: string;
  pass: string;
  token: string;
  createdAt: number;
  gensUsed?: number;
  bonusGens?: number;
}

export type UsersMap = Record<string, User>;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Assets {
  logo?: string;
  photos?: string[];
}

export interface Project {
  id: string;
  userId: string;
  createdAt: number;
  updatedAt: number;
  title: string;
  templateKey: string;
  brief: string;
  history: ChatMessage[];
  html: string;
  url: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  updatedAt: number;
  url: string;
}

export interface AccessCode {
  used?: boolean;
  usedAt?: number;
  usedBy?: string;
}

export type CodesMap = Record<string, AccessCode>;

// Данные «цифрового паспорта» приходят как произвольный JSON от модели.
export type PassportData = Record<string, any>;
