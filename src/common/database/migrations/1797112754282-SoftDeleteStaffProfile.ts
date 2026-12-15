import { MigrationInterface, QueryRunner } from 'typeorm';

const staffProfileDeletedAt = new Date('2026-12-12T21:59:14.282Z');

export class SoftDeleteStaffProfile1797112754282
  implements MigrationInterface
{
  name = 'SoftDeleteStaffProfile1797112754282';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "profiles" AS profile
       SET "deleted_at" = $1
       FROM "users" AS "user"
       WHERE profile."user_id" = "user"."id"
         AND "user"."email" = $2
         AND "user"."role" = $3
         AND profile."deleted_at" IS NULL`,
      [staffProfileDeletedAt, 'staff@pokecafe.com', 'STAFF'],
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "profiles" AS profile
       SET "deleted_at" = NULL
       FROM "users" AS "user"
       WHERE profile."user_id" = "user"."id"
         AND "user"."email" = $1
         AND "user"."role" = $2
         AND profile."deleted_at" = $3`,
      ['staff@pokecafe.com', 'STAFF', staffProfileDeletedAt],
    );
  }
}
