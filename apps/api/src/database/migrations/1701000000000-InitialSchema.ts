import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1701000000000 implements MigrationInterface {
  name = 'InitialSchema1701000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create organizations table
    await queryRunner.query(`
      CREATE TABLE "organizations" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(255) NOT NULL,
        "parent_id" varchar,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY ("parent_id") REFERENCES "organizations" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);

    // Create index on parent_id
    await queryRunner.query(`
      CREATE INDEX "IDX_organizations_parent_id" ON "organizations" ("parent_id")
    `);

    // Create roles table
    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id" varchar PRIMARY KEY NOT NULL,
        "name" varchar(50) NOT NULL UNIQUE,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now'))
      )
    `);

    // Create permissions table
    await queryRunner.query(`
      CREATE TABLE "permissions" (
        "id" varchar PRIMARY KEY NOT NULL,
        "resource" varchar(100) NOT NULL,
        "action" varchar(20) NOT NULL,
        "role_id" varchar NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        UNIQUE ("resource", "action", "role_id")
      )
    `);

    // Create index on role_id
    await queryRunner.query(`
      CREATE INDEX "IDX_permissions_role_id" ON "permissions" ("role_id")
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" varchar PRIMARY KEY NOT NULL,
        "email" varchar(255) NOT NULL UNIQUE,
        "password" varchar(255) NOT NULL,
        "name" varchar(255) NOT NULL,
        "role_id" varchar NOT NULL,
        "organization_id" varchar NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
        FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);

    // Create indexes on users
    await queryRunner.query(`
      CREATE INDEX "IDX_users_email" ON "users" ("email")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_users_role_id" ON "users" ("role_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_users_organization_id" ON "users" ("organization_id")
    `);

    // Create tasks table
    await queryRunner.query(`
      CREATE TABLE "tasks" (
        "id" varchar PRIMARY KEY NOT NULL,
        "title" varchar(255) NOT NULL,
        "description" text NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'todo',
        "category" varchar(20) NOT NULL DEFAULT 'Other',
        "priority" varchar(20) NOT NULL DEFAULT 'medium',
        "owner_id" varchar NOT NULL,
        "organization_id" varchar NOT NULL,
        "created_at" datetime NOT NULL DEFAULT (datetime('now')),
        "updated_at" datetime NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY ("owner_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);

    // Create indexes on tasks for frequently queried fields
    await queryRunner.query(`
      CREATE INDEX "IDX_tasks_owner_id" ON "tasks" ("owner_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_tasks_organization_id" ON "tasks" ("organization_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_tasks_status" ON "tasks" ("status")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_tasks_category" ON "tasks" ("category")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_tasks_priority" ON "tasks" ("priority")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_tasks_created_at" ON "tasks" ("created_at")
    `);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" varchar PRIMARY KEY NOT NULL,
        "user_id" varchar NOT NULL,
        "action" varchar(100) NOT NULL,
        "resource" varchar(100) NOT NULL,
        "resource_id" varchar,
        "timestamp" datetime NOT NULL DEFAULT (datetime('now')),
        "details" text NOT NULL,
        FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);

    // Create indexes on audit_logs
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_user_id" ON "audit_logs" ("user_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_resource" ON "audit_logs" ("resource")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_timestamp" ON "audit_logs" ("timestamp")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse order to respect foreign key constraints
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "permissions"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(`DROP TABLE "organizations"`);
  }
}
