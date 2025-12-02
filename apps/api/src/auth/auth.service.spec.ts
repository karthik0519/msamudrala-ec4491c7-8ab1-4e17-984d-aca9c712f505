/**
 * Feature: secure-task-management-system, Property 7: Valid credentials produce tokens
 * Feature: secure-task-management-system, Property 8: Invalid credentials are rejected
 * Feature: secure-task-management-system, Property 9: Protected endpoints require valid tokens
 * Feature: secure-task-management-system, Property 10: Invalid tokens are rejected
 * Validates: Requirements 3.1, 3.2, 3.3, 3.4
 */

import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fc from 'fast-check';
import { AuthService } from './auth.service';
import { User } from '../entities/user.entity';
import { UnauthorizedException } from '@nestjs/common';

describe('Authentication Property Tests', () => {
  let service: AuthService;
  let jwtService: JwtService;
  let usersRepository: Repository<User>;

  const mockJwtService = {
    sign: jest.fn((payload) => `mock-jwt-token-${payload.sub}`),
    verify: jest.fn(),
  };

  const mockUsersRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUsersRepository,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
    usersRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Property 7: Valid credentials produce tokens', () => {
    it(
      'should generate JWT token for any valid user credentials',
      async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              id: fc.uuid(),
              email: fc.emailAddress(),
              password: fc.string({ minLength: 8, maxLength: 50 }),
              name: fc.string({ minLength: 1, maxLength: 100 }),
              roleId: fc.uuid(),
              organizationId: fc.uuid(),
            }),
            async (userData) => {
              // Hash the password
              const hashedPassword = await service.hashPassword(
                userData.password
              );

              const mockUser = {
                ...userData,
                password: hashedPassword,
                createdAt: new Date(),
                updatedAt: new Date(),
              } as User;

              mockUsersRepository.findOne.mockResolvedValue(mockUser);

              const result = await service.login({
                email: userData.email,
                password: userData.password,
              });

              // Verify token is generated
              expect(result.access_token).toBeDefined();
              expect(typeof result.access_token).toBe('string');
              expect(result.access_token.length).toBeGreaterThan(0);

              // Verify user data is returned without password
              expect(result.user).toBeDefined();
              expect(result.user.email).toBe(userData.email);
              expect(result.user).not.toHaveProperty('password');

              // Verify JWT service was called
              expect(mockJwtService.sign).toHaveBeenCalled();
            }
          ),
          { numRuns: 20 }
        );
      },
      30000
    );
  });

  describe('Property 8: Invalid credentials are rejected', () => {
    it('should reject login attempts with non-existent email', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.emailAddress(),
          fc.string({ minLength: 8 }),
          async (email, password) => {
            mockUsersRepository.findOne.mockResolvedValue(null);

            await expect(
              service.login({ email, password })
            ).rejects.toThrow(UnauthorizedException);
          }
        ),
        { numRuns: 100 }
      );
    });

    it(
      'should reject login attempts with incorrect password',
      async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.record({
              email: fc.emailAddress(),
              correctPassword: fc.string({ minLength: 8 }),
              wrongPassword: fc.string({ minLength: 8 }),
            }),
            async ({ email, correctPassword, wrongPassword }) => {
              // Ensure passwords are different
              fc.pre(correctPassword !== wrongPassword);

              const hashedPassword = await service.hashPassword(
                correctPassword
              );

              const mockUser = {
                id: 'test-id',
                email,
                password: hashedPassword,
                name: 'Test User',
                roleId: 'role-id',
                organizationId: 'org-id',
              } as User;

              mockUsersRepository.findOne.mockResolvedValue(mockUser);

              await expect(
                service.login({ email, password: wrongPassword })
              ).rejects.toThrow(UnauthorizedException);
            }
          ),
          { numRuns: 20 }
        );
      },
      30000
    );
  });

  describe('Property 9: Protected endpoints require valid tokens', () => {
    it('should validate token payload and return user', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            sub: fc.uuid(),
            email: fc.emailAddress(),
            roleId: fc.uuid(),
            organizationId: fc.uuid(),
          }),
          async (payload) => {
            const mockUser = {
              id: payload.sub,
              email: payload.email,
              roleId: payload.roleId,
              organizationId: payload.organizationId,
              name: 'Test User',
              password: 'hashed',
            } as User;

            mockUsersRepository.findOne.mockResolvedValue(mockUser);

            const result = await service.validateToken(payload);

            expect(result).toBeDefined();
            expect(result.id).toBe(payload.sub);
            expect(result.email).toBe(payload.email);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 10: Invalid tokens are rejected', () => {
    it('should reject tokens for non-existent users', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            sub: fc.uuid(),
            email: fc.emailAddress(),
          }),
          async (payload) => {
            mockUsersRepository.findOne.mockResolvedValue(null);

            await expect(service.validateToken(payload)).rejects.toThrow(
              UnauthorizedException
            );
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Password hashing and comparison', () => {
    it(
      'should hash passwords consistently',
      async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 8, maxLength: 50 }),
            async (password) => {
              const hash1 = await service.hashPassword(password);
              const hash2 = await service.hashPassword(password);

              // Hashes should be different (due to salt)
              expect(hash1).not.toBe(hash2);

              // But both should validate against the original password
              const isValid1 = await service.comparePasswords(password, hash1);
              const isValid2 = await service.comparePasswords(password, hash2);

              expect(isValid1).toBe(true);
              expect(isValid2).toBe(true);
            }
          ),
          { numRuns: 20 }
        );
      },
      30000
    );

    it(
      'should reject incorrect passwords',
      async () => {
        await fc.assert(
          fc.asyncProperty(
            fc.string({ minLength: 8 }),
            fc.string({ minLength: 8 }),
            async (password1, password2) => {
              fc.pre(password1 !== password2);

              const hash = await service.hashPassword(password1);
              const isValid = await service.comparePasswords(password2, hash);

              expect(isValid).toBe(false);
            }
          ),
          { numRuns: 20 }
        );
      },
      30000
    );
  });
});
