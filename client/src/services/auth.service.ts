import api, { setAccessToken } from './api';
import type { ApiResponse, AuthResponse, IUserResponse } from '@shared/types';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export const authService = {
  async login(credentials: LoginCredentials) {
    const response = await api.post<AuthResponse>('/auth/login', credentials);
    if (response.data.success && response.data.data) {
      setAccessToken(response.data.data.tokens.accessToken);
    }
    return response.data;
  },

  async register(data: RegisterData) {
    const response = await api.post<ApiResponse<{ user: IUserResponse }>>(
      '/auth/register',
      data
    );
    return response.data;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
    }
  },

  async getCurrentUser() {
    const response = await api.get<ApiResponse<{ user: IUserResponse }>>(
      '/auth/me'
    );
    return response.data;
  },

  async refreshToken() {
    const response = await api.post<AuthResponse>('/auth/refresh');
    if (response.data.success && response.data.data) {
      setAccessToken(response.data.data.tokens.accessToken);
    }
    return response.data;
  },
};
