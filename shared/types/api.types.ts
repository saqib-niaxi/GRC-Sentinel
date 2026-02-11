export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
    };
    tokens: AuthTokens;
  };
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface AuditAction {
  CREATE: 'CREATE';
  UPDATE: 'UPDATE';
  DELETE: 'DELETE';
  LOGIN: 'LOGIN';
  LOGOUT: 'LOGOUT';
  LOGIN_FAILED: 'LOGIN_FAILED';
  PERMISSION_DENIED: 'PERMISSION_DENIED';
  EXPORT: 'EXPORT';
}

export interface IAuditLog {
  _id: string;
  userId?: string;
  action: keyof AuditAction;
  resource: string;
  resourceId?: string;
  changes?: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}
