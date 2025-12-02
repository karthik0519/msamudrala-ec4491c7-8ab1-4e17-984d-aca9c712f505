import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Organization } from '../entities/organization.entity';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private organizationsRepository: Repository<Organization>,
  ) {}

  async create(name: string, parentId?: string): Promise<Organization> {
    // Validate parent exists if provided
    if (parentId) {
      const parent = await this.findOne(parentId);
      
      // Check hierarchy depth (max 2 levels)
      if (parent.parentId) {
        throw new BadRequestException(
          'Cannot create organization: maximum hierarchy depth (2 levels) exceeded'
        );
      }
    }

    const organization = this.organizationsRepository.create({
      name,
      parentId: parentId || null,
    });

    return this.organizationsRepository.save(organization);
  }

  async findAll(): Promise<Organization[]> {
    return this.organizationsRepository.find({
      relations: ['parent', 'children'],
    });
  }

  async findOne(id: string): Promise<Organization> {
    const organization = await this.organizationsRepository.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });

    if (!organization) {
      throw new NotFoundException(`Organization with ID ${id} not found`);
    }

    return organization;
  }

  async getChildren(parentId: string): Promise<Organization[]> {
    return this.organizationsRepository.find({
      where: { parentId },
    });
  }

  async getHierarchy(orgId: string): Promise<Organization[]> {
    const org = await this.findOne(orgId);
    const hierarchy: Organization[] = [org];

    // Get parent if exists
    if (org.parentId) {
      const parent = await this.findOne(org.parentId);
      hierarchy.unshift(parent);
    }

    // Get children
    const children = await this.getChildren(orgId);
    hierarchy.push(...children);

    return hierarchy;
  }

  async isInScope(userOrgId: string, targetOrgId: string): Promise<boolean> {
    if (userOrgId === targetOrgId) {
      return true;
    }

    const targetOrg = await this.findOne(targetOrgId);
    
    // Check if target is a child of user's org
    if (targetOrg.parentId === userOrgId) {
      return true;
    }

    // Check if target is parent of user's org
    const userOrg = await this.findOne(userOrgId);
    if (userOrg.parentId === targetOrgId) {
      return true;
    }

    return false;
  }

  async getOrganizationHierarchyMap(): Promise<Map<string, string | null>> {
    const orgs = await this.findAll();
    const map = new Map<string, string | null>();

    for (const org of orgs) {
      map.set(org.id, org.parentId);
    }

    return map;
  }

  async update(id: string, name: string): Promise<Organization> {
    const organization = await this.findOne(id);
    organization.name = name;
    return this.organizationsRepository.save(organization);
  }

  async remove(id: string): Promise<void> {
    const organization = await this.findOne(id);
    
    // Check if organization has children
    const children = await this.getChildren(id);
    if (children.length > 0) {
      throw new BadRequestException(
        'Cannot delete organization with child organizations'
      );
    }

    await this.organizationsRepository.remove(organization);
  }
}
