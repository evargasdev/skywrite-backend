import {
  Check,
  Column,
  Entity,
  Generated,
  JoinColumn,
  OneToMany,
  OneToOne,
  type Relation,
} from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Leaderboard } from '../../leaderboards/entities/leaderboard.entity.js';
import type { ProfileBadge } from '../../loyalty/entities/profile-badge.entity.js';
import type { Preorder } from '../../preorders/entities/preorder.entity.js';
import type { Ticket } from '../../tickets/entities/ticket.entity.js';
import type { User } from '../../users/entities/user.entity.js';
import type { CreditTransaction } from '../../credit/entities/credit-transaction.entity.js';

@Entity('profiles')
@Check(`"current_stamps" >= 0 AND "current_stamps" <= 10`)
@Check(`"credit_balance" >= 0`)
export class Profile extends Base {
  @Column({ type: 'varchar' })
  name: string;

  @Column({ name: 'phone_number', type: 'varchar' })
  phoneNumber: string;

  @Column({ name: 'qr_token', type: 'uuid', unique: true })
  @Generated('uuid')
  qrToken: string;

  @Column({ name: 'current_stamps', type: 'int', default: 2 })
  currentStamps: number;

  @Column({ name: 'completed_cards', type: 'int', default: 0 })
  completedCards: number;

  @Column({
    name: 'credit_balance',
    type: 'numeric',
    precision: 10,
    scale: 2,
    default: 0,
  })
  creditBalance: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId: string;

  @OneToOne('User', (user: User) => user.profile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;

  @OneToMany(
    'ProfileBadge',
    (profile_badge: ProfileBadge) => profile_badge.profile,
  )
  profileBadges: Relation<ProfileBadge[]>;

  @OneToMany('Leaderboard', (leaderboard: Leaderboard) => leaderboard.profile)
  leaderboards: Relation<Leaderboard[]>;

  @OneToMany('Preorder', (preorder: Preorder) => preorder.profile)
  preorders: Relation<Preorder[]>;

  @OneToMany('Ticket', (ticket: Ticket) => ticket.profile)
  tickets: Relation<Ticket[]>;

  @OneToMany(
    'CreditTransaction',
    (creditTransaction: CreditTransaction) => creditTransaction.profile,
  )
  creditTransactions: Relation<CreditTransaction[]>;
}
