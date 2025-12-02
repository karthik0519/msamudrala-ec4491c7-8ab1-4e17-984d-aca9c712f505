import { IPermission } from './permission.interface';

export type RoleName = 'Owner' | 'Admin' | 'Viewer';

export interface IRole {
  id: string;
  name: RoleName;
  permissions?: IPermission[];
  createdAt: Date;
  updatedAt: Date;
}
