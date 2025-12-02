import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../entities/role.entity';
import { Permission } from '../../entities/permission.entity';
import { Organization } from '../../entities/organization.entity';
import { User } from '../../entities/user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionsRepository: Repository<Permission>,
    @InjectRepository(Organization)
    private organizationsRepository: Repository<Organization>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async seed() {
    console.log('🌱 Starting database seeding...');

    // Seed Roles
    const roles = await this.seedRoles();
    console.log('✅ Roles seeded');

    // Seed Permissions
    await this.seedPermissions(roles);
    console.log('✅ Permissions seeded');

    // Seed Organizations
    const organizations = await this.seedOrganizations();
    console.log('✅ Organizations seeded');

    // Seed Users
    await this.seedUsers(roles, organizations);
    console.log('✅ Users seeded');

    console.log('🎉 Database seeding completed!');
  }

  private async seedRoles(): Promise<{ owner: Role; admin: Role; viewer: Role }> {
    // Check if roles already exist
    const existingRoles = await this.rolesRepository.find();
    if (existingRoles.length > 0) {
      console.log('Roles already exist, skipping...');
      return {
        owner: existingRoles.find((r) => r.name === 'Owner')!,
        admin: existingRoles.find((r) => r.name === 'Admin')!,
        viewer: existingRoles.find((r) => r.name === 'Viewer')!,
      };
    }

    const owner = this.rolesRepository.create({ name: 'Owner' });
    const admin = this.rolesRepository.create({ name: 'Admin' });
    const viewer = this.rolesRepository.create({ name: 'Viewer' });

    await this.rolesRepository.save([owner, admin, viewer]);

    return { owner, admin, viewer };
  }

  private async seedPermissions(roles: {
    owner: Role;
    admin: Role;
    viewer: Role;
  }) {
    // Check if permissions already exist
    const existingPermissions = await this.permissionsRepository.find();
    if (existingPermissions.length > 0) {
      console.log('Permissions already exist, skipping...');
      return;
    }

    const permissions: Partial<Permission>[] = [];

    // Viewer permissions (read only)
    permissions.push(
      { resource: 'tasks', action: 'read', roleId: roles.viewer.id }
    );

    // Admin permissions (read, create, update)
    permissions.push(
      { resource: 'tasks', action: 'read', roleId: roles.admin.id },
      { resource: 'tasks', action: 'create', roleId: roles.admin.id },
      { resource: 'tasks', action: 'update', roleId: roles.admin.id }
    );

    // Owner permissions (all actions)
    permissions.push(
      { resource: 'tasks', action: 'read', roleId: roles.owner.id },
      { resource: 'tasks', action: 'create', roleId: roles.owner.id },
      { resource: 'tasks', action: 'update', roleId: roles.owner.id },
      { resource: 'tasks', action: 'delete', roleId: roles.owner.id }
    );

    // Audit log permissions (Owner and Admin only)
    permissions.push(
      { resource: 'audit-logs', action: 'read', roleId: roles.owner.id },
      { resource: 'audit-logs', action: 'read', roleId: roles.admin.id }
    );

    const permissionEntities = permissions.map((p) =>
      this.permissionsRepository.create(p)
    );
    await this.permissionsRepository.save(permissionEntities);
  }

  private async seedOrganizations(): Promise<{
    root: Organization;
    child1: Organization;
    child2: Organization;
  }> {
    // Check if organizations already exist
    const existingOrgs = await this.organizationsRepository.find();
    if (existingOrgs.length > 0) {
      console.log('Organizations already exist, skipping...');
      return {
        root: existingOrgs.find((o) => o.parentId === null)!,
        child1: existingOrgs.find((o) => o.parentId !== null)!,
        child2: existingOrgs.find(
          (o) => o.parentId !== null && o.id !== existingOrgs.find((x) => x.parentId !== null)?.id
        )!,
      };
    }

    // Create root organization
    const root = this.organizationsRepository.create({
      name: 'Acme Corporation',
      parentId: null,
    });
    await this.organizationsRepository.save(root);

    // Create child organizations
    const child1 = this.organizationsRepository.create({
      name: 'Engineering Department',
      parentId: root.id,
    });

    const child2 = this.organizationsRepository.create({
      name: 'Sales Department',
      parentId: root.id,
    });

    await this.organizationsRepository.save([child1, child2]);

    return { root, child1, child2 };
  }

  private async seedUsers(
    roles: { owner: Role; admin: Role; viewer: Role },
    organizations: { root: Organization; child1: Organization; child2: Organization }
  ) {
    // Check if users already exist
    const existingUsers = await this.usersRepository.find();
    if (existingUsers.length > 0) {
      console.log('Users already exist, skipping...');
      return;
    }

    const hashedPassword = await bcrypt.hash('password123', 10);

    const users = [
      {
        email: 'owner@acme.com',
        password: hashedPassword,
        name: 'John Owner',
        roleId: roles.owner.id,
        organizationId: organizations.root.id,
      },
      {
        email: 'admin@acme.com',
        password: hashedPassword,
        name: 'Jane Admin',
        roleId: roles.admin.id,
        organizationId: organizations.child1.id,
      },
      {
        email: 'viewer@acme.com',
        password: hashedPassword,
        name: 'Bob Viewer',
        roleId: roles.viewer.id,
        organizationId: organizations.child2.id,
      },
    ];

    const userEntities = users.map((u) => this.usersRepository.create(u));
    await this.usersRepository.save(userEntities);

    console.log('\n📧 Test Users Created:');
    console.log('  Owner: owner@acme.com / password123');
    console.log('  Admin: admin@acme.com / password123');
    console.log('  Viewer: viewer@acme.com / password123\n');
  }
}
