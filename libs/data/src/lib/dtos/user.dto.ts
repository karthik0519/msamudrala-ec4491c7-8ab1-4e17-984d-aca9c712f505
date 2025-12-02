export interface CreateUserDto {
  email: string;
  password: string;
  name: string;
  roleId: string;
  organizationId: string;
}

export interface UpdateUserDto {
  email?: string;
  name?: string;
  roleId?: string;
  organizationId?: string;
}
