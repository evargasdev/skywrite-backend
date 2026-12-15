import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Preorder } from '../../preorders/entities/preorder.entity.js';
import type { Profile } from '../../profiles/entities/profile.entity.js';
import type { User } from '../../users/entities/user.entity.js';
import { CreditTransactionType } from '../enum/credit-transaction-type.enum.js';

@Entity('credit_transactions')
@Check(`"amount" <> 0`)
@Check(`"balance_after" >= 0`)
export class CreditTransaction extends Base {
  @Column({ name: 'profile_id', type: 'uuid' })
  profileId: string;

  @Column({ name: 'staff_id', type: 'uuid', nullable: true })
  staffId: string | null;

  @Column({ name: 'preorder_id', type: 'uuid', nullable: true })
  preorderId: string | null;

  @Column({
    type: 'enum',
    enum: CreditTransactionType,
  })
  type: CreditTransactionType;

  @Column({ type: 'numeric', precision: 10, scale: 2 })
  amount: string;

  @Column({ name: 'balance_after', type: 'numeric', precision: 10, scale: 2 })
  balanceAfter: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @ManyToOne(
    'Profile',
    (profile: Profile) => profile.creditTransactions,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'profile_id' })
  profile: Relation<Profile>;

  @ManyToOne(
    'User',
    (user: User) => user.issuedCreditTransactions,
    { nullable: true, onDelete: 'RESTRICT' },
  )
  @JoinColumn({ name: 'staff_id' })
  staff: Relation<User | null>;

  @ManyToOne(
    'Preorder',
    (preorder: Preorder) => preorder.creditTransactions,
    { nullable: true, onDelete: 'SET NULL' },
  )
  @JoinColumn({ name: 'preorder_id' })
  preorder: Relation<Preorder | null>;
}
