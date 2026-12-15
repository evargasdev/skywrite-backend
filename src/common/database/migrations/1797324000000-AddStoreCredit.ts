import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddStoreCredit1797324000000 implements MigrationInterface {
  name = 'AddStoreCredit1797324000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "profiles" ADD "credit_balance" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "profiles" ADD CONSTRAINT "CHK_profiles_credit_balance_nonnegative" CHECK ("credit_balance" >= 0)`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."credit_transactions_type_enum" AS ENUM('TOURNAMENT_PRIZE', 'TRADE_IN', 'STORE_PURCHASE', 'PREORDER_PAYMENT', 'REFUND', 'MANUAL_ADJUSTMENT')`,
    );
    await queryRunner.query(
      `CREATE TABLE "credit_transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "profile_id" uuid NOT NULL, "staff_id" uuid, "preorder_id" uuid, "type" "public"."credit_transactions_type_enum" NOT NULL, "amount" numeric(10,2) NOT NULL, "balance_after" numeric(10,2) NOT NULL, "notes" text, CONSTRAINT "CHK_credit_transactions_amount_nonzero" CHECK ("amount" <> 0), CONSTRAINT "CHK_credit_transactions_balance_after_nonnegative" CHECK ("balance_after" >= 0), CONSTRAINT "PK_credit_transactions" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "credit_transactions" ADD CONSTRAINT "FK_credit_transactions_profile_id_profiles_id" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "credit_transactions" ADD CONSTRAINT "FK_credit_transactions_staff_id_users_id" FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "credit_transactions" ADD CONSTRAINT "FK_credit_transactions_preorder_id_preorders_id" FOREIGN KEY ("preorder_id") REFERENCES "preorders"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "credit_transactions" DROP CONSTRAINT "FK_credit_transactions_preorder_id_preorders_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "credit_transactions" DROP CONSTRAINT "FK_credit_transactions_staff_id_users_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "credit_transactions" DROP CONSTRAINT "FK_credit_transactions_profile_id_profiles_id"`,
    );
    await queryRunner.query(`DROP TABLE "credit_transactions"`);
    await queryRunner.query(
      `DROP TYPE "public"."credit_transactions_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "profiles" DROP CONSTRAINT "CHK_profiles_credit_balance_nonnegative"`,
    );
    await queryRunner.query(
      `ALTER TABLE "profiles" DROP COLUMN "credit_balance"`,
    );
  }
}
