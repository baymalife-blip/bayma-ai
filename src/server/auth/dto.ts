export interface RegisterDto {
  name?: string;
  login?: string;
  password?: string;
}

export interface LoginDto {
  login?: string;
  password?: string;
}

export interface AuthResult {
  token: string;
  name: string;
}

export interface MeResult {
  id: string;
  name: string;
  login: string;
  free: number;
  used: number;
  bonus: number;
  remaining: number;
}
