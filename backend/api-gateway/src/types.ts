export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'customer' | 'restaurant' | 'admin';
}

export interface AuthTokenPayload extends AuthUser {
  iat?: number;
  exp?: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role?: 'customer' | 'restaurant' | 'admin';
}

export interface ApiErrorShape {
  message: string;
  code?: string;
}
