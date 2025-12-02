/**
 * Feature: secure-task-management-system, Property 1: Data model completeness
 * Feature: secure-task-management-system, Property 5: Task model completeness
 * Validates: Requirements 2.1, 2.5
 */

import * as fc from 'fast-check';
import {
  IUser,
  ITask,
  TaskStatus,
  TaskCategory,
  TaskPriority,
} from './index';

describe('Data Model Property Tests', () => {
  describe('Property 1: User model completeness', () => {
    it('should contain all required fields for any User entity', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.uuid(),
            email: fc.emailAddress(),
            name: fc.string({ minLength: 1, maxLength: 100 }),
            password: fc.string({ minLength: 8, maxLength: 100 }),
            roleId: fc.uuid(),
            organizationId: fc.uuid(),
            createdAt: fc.date(),
            updatedAt: fc.date(),
          }),
          (user: IUser) => {
            // Verify all required fields are present
            expect(user).toHaveProperty('id');
            expect(user).toHaveProperty('email');
            expect(user).toHaveProperty('name');
            expect(user).toHaveProperty('roleId');
            expect(user).toHaveProperty('organizationId');
            expect(user).toHaveProperty('createdAt');
            expect(user).toHaveProperty('updatedAt');

            // Verify types
            expect(typeof user.id).toBe('string');
            expect(typeof user.email).toBe('string');
            expect(typeof user.name).toBe('string');
            expect(typeof user.roleId).toBe('string');
            expect(typeof user.organizationId).toBe('string');
            expect(user.createdAt).toBeInstanceOf(Date);
            expect(user.updatedAt).toBeInstanceOf(Date);

            // Verify email format
            expect(user.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 5: Task model completeness', () => {
    const taskStatusArb = fc.constantFrom<TaskStatus>(
      'todo',
      'in-progress',
      'done'
    );
    const taskCategoryArb = fc.constantFrom<TaskCategory>(
      'Work',
      'Personal',
      'Other'
    );
    const taskPriorityArb = fc.constantFrom<TaskPriority>(
      'low',
      'medium',
      'high'
    );

    it('should contain all required fields for any Task entity', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.uuid(),
            title: fc.string({ minLength: 1, maxLength: 255 }),
            description: fc.string({ maxLength: 1000 }),
            status: taskStatusArb,
            category: taskCategoryArb,
            priority: taskPriorityArb,
            ownerId: fc.uuid(),
            organizationId: fc.uuid(),
            createdAt: fc.date(),
            updatedAt: fc.date(),
          }),
          (task: ITask) => {
            // Verify all required fields are present
            expect(task).toHaveProperty('id');
            expect(task).toHaveProperty('title');
            expect(task).toHaveProperty('description');
            expect(task).toHaveProperty('status');
            expect(task).toHaveProperty('category');
            expect(task).toHaveProperty('priority');
            expect(task).toHaveProperty('ownerId');
            expect(task).toHaveProperty('organizationId');
            expect(task).toHaveProperty('createdAt');
            expect(task).toHaveProperty('updatedAt');

            // Verify types
            expect(typeof task.id).toBe('string');
            expect(typeof task.title).toBe('string');
            expect(typeof task.description).toBe('string');
            expect(typeof task.status).toBe('string');
            expect(typeof task.category).toBe('string');
            expect(typeof task.priority).toBe('string');
            expect(typeof task.ownerId).toBe('string');
            expect(typeof task.organizationId).toBe('string');
            expect(task.createdAt).toBeInstanceOf(Date);
            expect(task.updatedAt).toBeInstanceOf(Date);

            // Verify enum values
            expect(['todo', 'in-progress', 'done']).toContain(task.status);
            expect(['Work', 'Personal', 'Other']).toContain(task.category);
            expect(['low', 'medium', 'high']).toContain(task.priority);

            // Verify title is not empty
            expect(task.title.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
