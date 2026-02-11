export type UserRole = 'admin' | 'manager' | 'analyst' | 'viewer';

export interface IUser {
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date;
}

export interface IUserCreate {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
}

export interface IUserUpdate {
  email?: string;
  name?: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface IUserLogin {
  email: string;
  password: string;
}

export interface IUserResponse {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}
