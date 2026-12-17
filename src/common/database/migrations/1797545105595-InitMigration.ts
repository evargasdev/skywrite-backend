import { MigrationInterface, QueryRunner } from "typeorm";

export class InitMigration1797545105595 implements MigrationInterface {
    name = 'InitMigration1797545105595'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profiles" ADD "phone_number" character varying NOT NULL DEFAULT ''`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "profiles" DROP COLUMN "phone_number"`);
    }

}