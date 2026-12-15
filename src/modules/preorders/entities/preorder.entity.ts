import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Game } from '../../games/entities/game.entity.js';
import type { Profile } from '../../profiles/entities/profile.entity.js';
import type { CreditTransaction } from '../../credit/entities/credit-transaction.entity.js';
import { PreorderStatus } from '../enum/preorder.enum.js';

@Entity('preorders')
export class Preorder extends Base {
  @Column({ name: 'profile_id', type: 'uuid' })
  profileId: string;

  @Column({ name: 'product_name', type: 'varchar' })
  productName: string;

  @Column({ name: 'game_id', type: 'uuid', nullable: true })
  gameId: string | null;

  @Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
  })
  totalAmount: string; // TypeORM devuelve DECIMAL como string para no perder precisión

  @Column({
    name: 'paid_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  paidAmount: string;

  @Column({
    type: 'enum',
    enum: PreorderStatus,
    default: PreorderStatus.RESERVED,
  })
  status: PreorderStatus;

  // Relaciones
  @ManyToOne('Profile', (profile: Profile) => profile.preorders, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'profile_id' })
  profile: Relation<Profile>;

  @ManyToOne('Game', (game: Game) => game.preorders, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'game_id' })
  game: Relation<Game | null>;

  @OneToMany(
    'CreditTransaction',
    (creditTransaction: CreditTransaction) => creditTransaction.preorder,
  )
  creditTransactions: Relation<CreditTransaction[]>;
}
