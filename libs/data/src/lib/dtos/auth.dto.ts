import { IUser } from '../interfaces';

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponseDto {
  access_token: string;
  user: Omit<IUser, 'password'>;
}
