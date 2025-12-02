import { IUser, IPermission, RoleName } from '@workspace/data';

export class RbacUtils {
  /**
   * Role hierarchy: Owner > Admin > Viewer
   */
  private static readonly ROLE_HIERARCHY: Record<RoleName, number> = {
    Owner: 3,
    Admin: 2,
    Viewer: 1,
  };

  /**
   * Check if a user has a specific permission
   * Implements role inheritance: Owner has all Admin permissions, Admin has all Viewer permissions
   */
  static hasPermission(
    user: IUser & { role?: { name: RoleName; permissions?: IPermission[] } },
    resource: string,
    action: string
  ): boolean {
    if (!user.role) {
      return false;
    }

    // Check if user's role has the specific permission
    const hasDirectPermission = user.role.permissions?.some(
      (permission) =>
        permission.resource === resource && permission.action === action
    );

    if (hasDirectPermission) {
      return true;
    }

    // If no direct permission found, return false
    // Permissions should be explicitly defined in the database
    return false;
  }

  /**
   * Check if a user can access a specific organization
   * Considers organizational hierarchy and role
   */
  static canAccessOrganization(
    user: IUser & { role?: { name: RoleName } },
    targetOrgId: string,
    organizationHierarchy?: Map<string, string | null> // orgId -> parentId
  ): boolean {
    if (!user.role) {
      return false;
    }

    // User can always access their own organization
    if (user.organizationId === targetOrgId) {
      return true;
    }

    // Owner can access all organizations in their hierarchy
    if (user.role.name === 'Owner') {
      if (!organizationHierarchy) {
        return true; // If no hierarchy provided, Owner has full access
      }

      // Check if target org is in the same hierarchy
      return this.isInOrganizationHierarchy(
        user.organizationId,
        targetOrgId,
        organizationHierarchy
      );
    }

    // Admin can access their organization and child organizations
    if (user.role.name === 'Admin') {
      if (!organizationHierarchy) {
        return false;
      }

      // Check if target org is a child of user's org
      const targetParentId = organizationHierarchy.get(targetOrgId);
      return targetParentId === user.organizationId;
    }

    // Viewer can only access their own organization
    return false;
  }

  /**
   * Get all organization IDs accessible to a user based on their role
   */
  static getAccessibleOrganizations(
    user: IUser & { role?: { name: RoleName } },
    organizationHierarchy?: Map<string, string | null>
  ): string[] {
    if (!user.role) {
      return [];
    }

    const accessible: string[] = [user.organizationId];

    if (!organizationHierarchy) {
      return accessible;
    }

    // Owner can access all organizations in the hierarchy
    if (user.role.name === 'Owner') {
      // Find all orgs in the same hierarchy
      const allOrgs = Array.from(organizationHierarchy.keys());
      const rootOrg = this.findRootOrganization(
        user.organizationId,
        organizationHierarchy
      );

      return allOrgs.filter((orgId) =>
        this.isInOrganizationHierarchy(rootOrg, orgId, organizationHierarchy)
      );
    }

    // Admin can access their org and direct children
    if (user.role.name === 'Admin') {
      const children = Array.from(organizationHierarchy.entries())
        .filter(([_, parentId]) => parentId === user.organizationId)
        .map(([orgId]) => orgId);

      accessible.push(...children);
    }

    // Viewer only has access to their own org (already in accessible array)

    return accessible;
  }

  /**
   * Check if an organization is within a hierarchy
   */
  private static isInOrganizationHierarchy(
    rootOrgId: string,
    targetOrgId: string,
    organizationHierarchy: Map<string, string | null>
  ): boolean {
    if (rootOrgId === targetOrgId) {
      return true;
    }

    // Traverse up from target to see if we reach root
    let currentOrgId: string | null = targetOrgId;
    const visited = new Set<string>();

    while (currentOrgId && !visited.has(currentOrgId)) {
      if (currentOrgId === rootOrgId) {
        return true;
      }

      visited.add(currentOrgId);
      currentOrgId = organizationHierarchy.get(currentOrgId) ?? null;
    }

    // Traverse down from root to see if we reach target
    const allOrgs = Array.from(organizationHierarchy.entries());
    const queue: string[] = [rootOrgId];
    visited.clear();

    while (queue.length > 0) {
      const current = queue.shift()!;

      if (current === targetOrgId) {
        return true;
      }

      if (visited.has(current)) {
        continue;
      }

      visited.add(current);

      // Find children
      const children = allOrgs
        .filter(([_, parentId]) => parentId === current)
        .map(([orgId]) => orgId);

      queue.push(...children);
    }

    return false;
  }

  /**
   * Find the root organization in a hierarchy
   */
  private static findRootOrganization(
    orgId: string,
    organizationHierarchy: Map<string, string | null>
  ): string {
    let currentOrgId = orgId;
    const visited = new Set<string>();

    while (currentOrgId && !visited.has(currentOrgId)) {
      const parentId = organizationHierarchy.get(currentOrgId);

      if (!parentId) {
        return currentOrgId;
      }

      visited.add(currentOrgId);
      currentOrgId = parentId;
    }

    return orgId;
  }

  /**
   * Check if a role has higher or equal privilege than another role
   */
  static hasHigherOrEqualRole(
    userRole: RoleName,
    requiredRole: RoleName
  ): boolean {
    return (
      this.ROLE_HIERARCHY[userRole] >= this.ROLE_HIERARCHY[requiredRole]
    );
  }

  /**
   * Get the role level for comparison
   */
  static getRoleLevel(role: RoleName): number {
    return this.ROLE_HIERARCHY[role];
  }
}
