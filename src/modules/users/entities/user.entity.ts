import { Exclude } from 'class-transformer';
import { Column, Entity, OneToMany, OneToOne, type Relation } from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { StampTransaction } from '../../loyalty/entities/stamp_transaction.entity.js';
import type { Profile } from '../../profiles/entities/profile.entity.js';
import type { Session } from '../../sessions/entities/session.entity.js';
import type { CreditTransaction } from '../../credit/entities/credit-transaction.entity.js';
import { UserRole } from '../enum/user.enum.js';

@Entity('users')
export class User extends Base {
  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Exclude()
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.PLAYER })
  role: UserRole;

  @OneToMany('Session', (session: Session) => session.user)
  sessions: Relation<Session[]>;

  @OneToOne('Profile', (profile: Profile) => profile.user)
  profile: Relation<Profile>;

  @OneToMany(
    'StampTransaction',
    (stamp_transaction: StampTransaction) => stamp_transaction.player,
  )
  stampTransactions: Relation<StampTransaction[]>;

  @OneToMany(
    'StampTransaction',
    (stamp_transaction: StampTransaction) => stamp_transaction.staff,
  )
  scannedTransactions: Relation<StampTransaction[]>;

  @OneToMany(
    'CreditTransaction',
    (creditTransaction: CreditTransaction) => creditTransaction.staff,
  )
  issuedCreditTransactions: Relation<CreditTransaction[]>;
}
