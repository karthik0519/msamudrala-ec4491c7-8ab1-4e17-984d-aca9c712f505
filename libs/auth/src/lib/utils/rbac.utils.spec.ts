/**
 * Feature: secure-task-management-system, Property 11: Permission verification for actions
 * Feature: secure-task-management-system, Property 12: Multi-factor permission checking
 * Feature: secure-task-management-system, Property 13: Role inheritance hierarchy
 * Validates: Requirements 4.1, 4.2, 4.3
 */

import * as fc from 'fast-check';
import { RbacUtils } from './rbac.utils';
import { IUser, IPermission, RoleName } from '@workspace/data';

describe('RBAC Property Tests', () => {
  describe('Property 11: Permission verification for actions', () => {
    it('should verify user permissions for any action on any resource', () => {
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.uuid(),
            email: fc.emailAddress(),
            name: fc.string({ minLength: 1 }),
            roleId: fc.uuid(),
            roleName: fc.constantFrom<RoleName>('Owner', 'Admin', 'Viewer'),
            organizationId: fc.uuid(),
            resource: fc.string({ minLength: 1 }),
            action: fc.constantFrom('create', 'read', 'update', 'delete'),
          }),
          (data) => {
            const permission: IPermission = {
              id: fc.sample(fc.uuid(), 1)[0],
              resource: data.resource,
              action: data.action as 'create' | 'read' | 'update' | 'delete',
              roleId: data.roleId,
              createdAt: new Date(),
              updatedAt: new Date(),
            };

            const user: IUser & {
              role: { name: RoleName; permissions: IPermission[] };
            } = {
              id: data.userId,
              email: data.email,
              name: data.name,
              roleId: data.roleId,
              organizationId: data.organizationId,
              createdAt: new Date(),
              updatedAt: new Date(),
              role: {
                name: data.roleName,
                permissions: [permission],
              },
            };

            const hasPermission = RbacUtils.hasPermission(
              user,
              data.resource,
              data.action
            );

            // User should have permission for the exact resource and action
            expect(hasPermission).toBe(true);

            // User should not have permission for different resource (unless it's read for Owner/Admin)
            const hasDifferentResource = RbacUtils.hasPermission(
              user,
              'different-resource',
              data.action
            );
            
            // Owner and Admin have read access to all resources (inherited)
            if ((data.roleName === 'Owner' || data.roleName === 'Admin') && data.action === 'read') {
              expect(hasDifferentResource).toBe(true);
            } else {
              expect(hasDifferentResource).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 12: Multi-factor permission checking', () => {
    it('should consider role, organization, and resource ownership', () => {
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.uuid(),
            roleId: fc.uuid(),
            organizationId: fc.uuid(),
            targetOrgId: fc.uuid(),
            roleName: fc.constantFrom<RoleName>('Owner', 'Admin', 'Viewer'),
          }),
          (data) => {
            const user: IUser & { role: { name: RoleName } } = {
              id: data.userId,
              email: 'test@example.com',
              name: 'Test User',
              roleId: data.roleId,
              organizationId: data.organizationId,
              createdAt: new Date(),
              updatedAt: new Date(),
              role: {
                name: data.roleName,
              },
            };

            // Test organizational access
            const canAccessOwnOrg = RbacUtils.canAccessOrganization(
              user,
              data.organizationId
            );

            // User should always be able to access their own organization
            expect(canAccessOwnOrg).toBe(true);

            // Test access to different organization
            const canAccessOtherOrg = RbacUtils.canAccessOrganization(
              user,
              data.targetOrgId
            );

            // Only Owner should have access to other orgs without hierarchy info
            if (data.roleName === 'Owner') {
              expect(canAccessOtherOrg).toBe(true);
            } else if (data.organizationId !== data.targetOrgId) {
              expect(canAccessOtherOrg).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 13: Role inheritance hierarchy', () => {
    it('should enforce Owner > Admin > Viewer hierarchy', () => {
      fc.assert(
        fc.property(
          fc.constantFrom<RoleName>('Owner', 'Admin', 'Viewer'),
          fc.constantFrom<RoleName>('Owner', 'Admin', 'Viewer'),
          (userRole, requiredRole) => {
            const hasAccess = RbacUtils.hasHigherOrEqualRole(
              userRole,
              requiredRole
            );

            const userLevel = RbacUtils.getRoleLevel(userRole);
            const requiredLevel = RbacUtils.getRoleLevel(requiredRole);

            // Verify hierarchy is consistent
            expect(hasAccess).toBe(userLevel >= requiredLevel);

            // Verify specific hierarchy rules
            if (userRole === 'Owner') {
              // Owner should have access to everything
              expect(hasAccess).toBe(true);
            } else if (userRole === 'Admin') {
              // Admin should have access to Admin and Viewer
              if (requiredRole === 'Owner') {
                expect(hasAccess).toBe(false);
              } else {
                expect(hasAccess).toBe(true);
              }
            } else if (userRole === 'Viewer') {
              // Viewer should only have access to Viewer
              if (requiredRole === 'Viewer') {
                expect(hasAccess).toBe(true);
              } else {
                expect(hasAccess).toBe(false);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should verify role levels are correctly ordered', () => {
      const ownerLevel = RbacUtils.getRoleLevel('Owner');
      const adminLevel = RbacUtils.getRoleLevel('Admin');
      const viewerLevel = RbacUtils.getRoleLevel('Viewer');

      expect(ownerLevel).toBeGreaterThan(adminLevel);
      expect(adminLevel).toBeGreaterThan(viewerLevel);
      expect(ownerLevel).toBeGreaterThan(viewerLevel);
    });
  });

  describe('Organizational hierarchy access', () => {
    it('should correctly determine accessible organizations', () => {
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.uuid(),
            userOrgId: fc.uuid(),
            roleName: fc.constantFrom<RoleName>('Owner', 'Admin', 'Viewer'),
          }),
          (data) => {
            const user: IUser & { role: { name: RoleName } } = {
              id: data.userId,
              email: 'test@example.com',
              name: 'Test User',
              roleId: fc.sample(fc.uuid(), 1)[0],
              organizationId: data.userOrgId,
              createdAt: new Date(),
              updatedAt: new Date(),
              role: {
                name: data.roleName,
              },
            };

            // Without hierarchy, should return at least user's own org
            const accessible = RbacUtils.getAccessibleOrganizations(user);

            expect(accessible).toContain(data.userOrgId);
            expect(accessible.length).toBeGreaterThanOrEqual(1);

            // Viewer should only have access to their own org
            if (data.roleName === 'Viewer') {
              expect(accessible).toEqual([data.userOrgId]);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle organizational hierarchy correctly', () => {
      // Create a simple 2-level hierarchy
      const rootOrgId = 'root-org';
      const childOrgId = 'child-org';

      const hierarchy = new Map<string, string | null>([
        [rootOrgId, null],
        [childOrgId, rootOrgId],
      ]);

      // Test Owner access
      const owner: IUser & { role: { name: RoleName } } = {
        id: 'owner-id',
        email: 'owner@example.com',
        name: 'Owner',
        roleId: 'role-id',
        organizationId: rootOrgId,
        createdAt: new Date(),
        updatedAt: new Date(),
        role: { name: 'Owner' },
      };

      const ownerAccessible = RbacUtils.getAccessibleOrganizations(
        owner,
        hierarchy
      );
      expect(ownerAccessible).toContain(rootOrgId);
      expect(ownerAccessible).toContain(childOrgId);

      // Test Admin access
      const admin: IUser & { role: { name: RoleName } } = {
        id: 'admin-id',
        email: 'admin@example.com',
        name: 'Admin',
        roleId: 'role-id',
        organizationId: rootOrgId,
        createdAt: new Date(),
        updatedAt: new Date(),
        role: { name: 'Admin' },
      };

      const adminAccessible = RbacUtils.getAccessibleOrganizations(
        admin,
        hierarchy
      );
      expect(adminAccessible).toContain(rootOrgId);
      expect(adminAccessible).toContain(childOrgId);

      // Test Viewer access
      const viewer: IUser & { role: { name: RoleName } } = {
        id: 'viewer-id',
        email: 'viewer@example.com',
        name: 'Viewer',
        roleId: 'role-id',
        organizationId: childOrgId,
        createdAt: new Date(),
        updatedAt: new Date(),
        role: { name: 'Viewer' },
      };

      const viewerAccessible = RbacUtils.getAccessibleOrganizations(
        viewer,
        hierarchy
      );
      expect(viewerAccessible).toEqual([childOrgId]);
      expect(viewerAccessible).not.toContain(rootOrgId);
    });
  });
});
