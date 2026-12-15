import { hash } from 'bcrypt';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedStaffUser1797450000000 implements MigrationInterface {
  name = 'SeedStaffUser1797450000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const staffEmail = process.env.STAFF_EMAIL;
    const staffPassword = process.env.STAFF_PASSWORD;
    if (!staffEmail || !staffPassword) {
      throw new Error('STAFF_EMAIL and STAFF_PASSWORD must be set');
    }

    const passwordHash = await hash(staffPassword, 10);

    await queryRunner.query(
      `INSERT INTO "users" ("email", "password_hash", "role")
       VALUES ($1, $2, $3)
         ON CONFLICT ("email") DO UPDATE
         SET "password_hash" = EXCLUDED."password_hash",
           "role" = EXCLUDED."role"`,
        [staffEmail, passwordHash, 'STAFF'],
    );
  }

  async down(): Promise<void> {
    // Keep the account on rollback because it may already be in use.
  }
}