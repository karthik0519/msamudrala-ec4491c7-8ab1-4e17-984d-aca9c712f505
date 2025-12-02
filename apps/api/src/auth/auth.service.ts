import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { LoginDto, AuthResponseDto } from '@workspace/data';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService
  ) {}

  async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
  }

  async comparePasswords(
    plainPassword: string,
    hashedPassword: string
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.usersRepository.findOne({
      where: { email },
    });

    if (!user) {
      return null;
    }

    const isPasswordValid = await this.comparePasswords(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    try {
      console.log('Login attempt for:', loginDto.email);
      const user = await this.validateUser(loginDto.email, loginDto.password);
      console.log('User found:', user ? 'yes' : 'no');

      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const payload = {
        sub: user.id,
        email: user.email,
        roleId: user.roleId,
        organizationId: user.organizationId,
      };

      console.log('Signing JWT with payload:', payload);
      const access_token = this.jwtService.sign(payload);
      console.log('JWT signed successfully');

      // Remove password from response
      const { password, ...userWithoutPassword } = user;

      return {
        access_token,
        user: userWithoutPassword,
      };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async validateToken(payload: any): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id: payload.sub },
      relations: ['role', 'role.permissions', 'organization'],
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }
}
