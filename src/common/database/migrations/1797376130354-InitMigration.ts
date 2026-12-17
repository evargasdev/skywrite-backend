import { MigrationInterface, QueryRunner } from "typeorm";

export class InitMigration1797376130354 implements MigrationInterface {
    name = 'InitMigration1797376130354'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('PLAYER', 'STAFF')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'PLAYER', CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."support_tickets_category_enum" AS ENUM('CARD_REQUEST', 'PREORDER', 'GENERAL')`);
        await queryRunner.query(`CREATE TYPE "public"."support_tickets_status_enum" AS ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')`);
        await queryRunner.query(`CREATE TABLE "support_tickets" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "profile_id" uuid NOT NULL, "category" "public"."support_tickets_category_enum" NOT NULL DEFAULT 'GENERAL', "subject" character varying NOT NULL, "description" text NOT NULL, "status" "public"."support_tickets_status_enum" NOT NULL DEFAULT 'OPEN', "admin_reply" text, CONSTRAINT "PK_942e8d8f5df86100471d2324643" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "sessions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "token_hash" character varying(512) NOT NULL, "expires_at" TIMESTAMP NOT NULL, "revoked_at" TIMESTAMP, "user_id" uuid NOT NULL, CONSTRAINT "PK_3238ef96f18b355b671619111bc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying NOT NULL, "qr_token" uuid NOT NULL DEFAULT uuid_generate_v4(), "current_stamps" integer NOT NULL DEFAULT '2', "completed_cards" integer NOT NULL DEFAULT '0', "credit_balance" numeric(10,2) NOT NULL DEFAULT '0', "user_id" uuid NOT NULL, CONSTRAINT "UQ_bca42b4eb85935085d7e79e6293" UNIQUE ("qr_token"), CONSTRAINT "UQ_9e432b7df0d182f8d292902d1a2" UNIQUE ("user_id"), CONSTRAINT "REL_9e432b7df0d182f8d292902d1a" UNIQUE ("user_id"), CONSTRAINT "CHK_16e4208684e9ef11e46dc2a37e" CHECK ("credit_balance" >= 0), CONSTRAINT "CHK_8ec4163f93e29f00fc015b35a0" CHECK ("current_stamps" >= 0 AND "current_stamps" <= 10), CONSTRAINT "PK_8e520eb4da7dc01d0e190447c8e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."preorders_status_enum" AS ENUM('RESERVED', 'PARTIAL', 'PAID', 'DELIVERED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TABLE "preorders" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "profile_id" uuid NOT NULL, "product_name" character varying NOT NULL, "game_id" uuid, "total_amount" numeric(10,2) NOT NULL, "paid_amount" numeric(10,2) NOT NULL DEFAULT '0', "status" "public"."preorders_status_enum" NOT NULL DEFAULT 'RESERVED', CONSTRAINT "PK_585bbc4f56b17a81411074963b5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "stamp_transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "player_id" uuid NOT NULL, "staff_id" uuid NOT NULL, "stamps_added" integer NOT NULL, "notes" text, CONSTRAINT "PK_0c29788ba03a5fc2a34cef404a6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "profile_badges" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "profile_id" uuid NOT NULL, "badge_id" uuid NOT NULL, CONSTRAINT "UQ_65651c25aa7174664258ea38a3d" UNIQUE ("profile_id", "badge_id"), CONSTRAINT "PK_73457370a2395d72f60cf6a4a19" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "badges" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "slug" character varying NOT NULL, "name" character varying NOT NULL, "description" text, CONSTRAINT "UQ_a6118739404276dfeb86e349acf" UNIQUE ("slug"), CONSTRAINT "PK_8a651318b8de577e8e217676466" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "leaderboards" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "game_id" uuid NOT NULL, "profile_id" uuid NOT NULL, "season" character varying(50) NOT NULL, "points" integer NOT NULL DEFAULT '0', "matches_played" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_e0bc3bf32f27f83115ca5c61be7" UNIQUE ("game_id", "profile_id", "season"), CONSTRAINT "PK_190f95e31621935228328d6c20a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "games" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying NOT NULL, "slug" character varying NOT NULL, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_095bbaa4f028fa5a03e37f631d6" UNIQUE ("slug"), CONSTRAINT "PK_c9b16b62917b5595af982d66337" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."credit_transactions_type_enum" AS ENUM('TOURNAMENT_PRIZE', 'TRADE_IN', 'STORE_PURCHASE', 'PREORDER_PAYMENT', 'REFUND', 'MANUAL_ADJUSTMENT')`);
        await queryRunner.query(`CREATE TABLE "credit_transactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "profile_id" uuid NOT NULL, "staff_id" uuid, "preorder_id" uuid, "type" "public"."credit_transactions_type_enum" NOT NULL, "amount" numeric(10,2) NOT NULL, "balance_after" numeric(10,2) NOT NULL, "notes" text, CONSTRAINT "CHK_c8157730a0b7ac35a31eb92a89" CHECK ("balance_after" >= 0), CONSTRAINT "CHK_5797e2ff914f34d3b109cc374d" CHECK ("amount" <> 0), CONSTRAINT "PK_a408319811d1ab32832ec86fc2c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_6d27660c45bee57fd3bf33f6d22" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sessions" ADD CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "profiles" ADD CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "preorders" ADD CONSTRAINT "FK_d10c208843ecf53277e569ffa84" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "preorders" ADD CONSTRAINT "FK_33fabc682dfb8ca804b26adc8f1" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "stamp_transactions" ADD CONSTRAINT "FK_193f27e51794e19b2fc7550d478" FOREIGN KEY ("player_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "stamp_transactions" ADD CONSTRAINT "FK_1416e8043bf86377fd253ebb572" FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "profile_badges" ADD CONSTRAINT "FK_541602c2d63743183279ca008bd" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "profile_badges" ADD CONSTRAINT "FK_fa683e72e57485742eecf4592d0" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "leaderboards" ADD CONSTRAINT "FK_0377166464f0c9537e8db29d2e1" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "leaderboards" ADD CONSTRAINT "FK_eca047316a809c13a05891fb687" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "credit_transactions" ADD CONSTRAINT "FK_4bbd386691d4bdcce877156114b" FOREIGN KEY ("profile_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "credit_transactions" ADD CONSTRAINT "FK_720b1b7572db0b253a9200ef5c8" FOREIGN KEY ("staff_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "credit_transactions" ADD CONSTRAINT "FK_b55a2ceb4da39fc3c477d4c43d1" FOREIGN KEY ("preorder_id") REFERENCES "preorders"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "credit_transactions" DROP CONSTRAINT "FK_b55a2ceb4da39fc3c477d4c43d1"`);
        await queryRunner.query(`ALTER TABLE "credit_transactions" DROP CONSTRAINT "FK_720b1b7572db0b253a9200ef5c8"`);
        await queryRunner.query(`ALTER TABLE "credit_transactions" DROP CONSTRAINT "FK_4bbd386691d4bdcce877156114b"`);
        await queryRunner.query(`ALTER TABLE "leaderboards" DROP CONSTRAINT "FK_eca047316a809c13a05891fb687"`);
        await queryRunner.query(`ALTER TABLE "leaderboards" DROP CONSTRAINT "FK_0377166464f0c9537e8db29d2e1"`);
        await queryRunner.query(`ALTER TABLE "profile_badges" DROP CONSTRAINT "FK_fa683e72e57485742eecf4592d0"`);
        await queryRunner.query(`ALTER TABLE "profile_badges" DROP CONSTRAINT "FK_541602c2d63743183279ca008bd"`);
        await queryRunner.query(`ALTER TABLE "stamp_transactions" DROP CONSTRAINT "FK_1416e8043bf86377fd253ebb572"`);
        await queryRunner.query(`ALTER TABLE "stamp_transactions" DROP CONSTRAINT "FK_193f27e51794e19b2fc7550d478"`);
        await queryRunner.query(`ALTER TABLE "preorders" DROP CONSTRAINT "FK_33fabc682dfb8ca804b26adc8f1"`);
        await queryRunner.query(`ALTER TABLE "preorders" DROP CONSTRAINT "FK_d10c208843ecf53277e569ffa84"`);
        await queryRunner.query(`ALTER TABLE "profiles" DROP CONSTRAINT "FK_9e432b7df0d182f8d292902d1a2"`);
        await queryRunner.query(`ALTER TABLE "sessions" DROP CONSTRAINT "FK_085d540d9f418cfbdc7bd55bb19"`);
        await queryRunner.query(`ALTER TABLE "support_tickets" DROP CONSTRAINT "FK_6d27660c45bee57fd3bf33f6d22"`);
        await queryRunner.query(`DROP TABLE "credit_transactions"`);
        await queryRunner.query(`DROP TYPE "public"."credit_transactions_type_enum"`);
        await queryRunner.query(`DROP TABLE "games"`);
        await queryRunner.query(`DROP TABLE "leaderboards"`);
        await queryRunner.query(`DROP TABLE "badges"`);
        await queryRunner.query(`DROP TABLE "profile_badges"`);
        await queryRunner.query(`DROP TABLE "stamp_transactions"`);
        await queryRunner.query(`DROP TABLE "preorders"`);
        await queryRunner.query(`DROP TYPE "public"."preorders_status_enum"`);
        await queryRunner.query(`DROP TABLE "profiles"`);
        await queryRunner.query(`DROP TABLE "sessions"`);
        await queryRunner.query(`DROP TABLE "support_tickets"`);
        await queryRunner.query(`DROP TYPE "public"."support_tickets_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."support_tickets_category_enum"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    }

}
