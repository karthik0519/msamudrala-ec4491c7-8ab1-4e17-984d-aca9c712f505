export interface IUser {
  id: string;
  email: string;
  name: string;
  password?: string; // Optional for responses (excluded for security)
  roleId: string;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}
