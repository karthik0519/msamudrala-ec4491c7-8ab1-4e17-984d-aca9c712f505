export type PermissionAction = 'create' | 'read' | 'update' | 'delete';

export interface IPermission {
  id: string;
  resource: string;
  action: PermissionAction;
  roleId: string;
  createdAt: Date;
  updatedAt: Date;
}
