import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { User } from '../../users/entities/user.entity.js';

@Entity('stamp_transactions')
export class StampTransaction extends Base {
  @Column({ name: 'player_id', type: 'uuid' })
  playerId: string;

  @Column({ name: 'staff_id', type: 'uuid' })
  staffId: string;

  @Column({ name: 'stamps_added', type: 'int' })
  stampsAdded: number;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  // Relaciones
  @ManyToOne('User', (user: User) => user.stampTransactions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'player_id' })
  player: Relation<User>;

  @ManyToOne('User', (user: User) => user.scannedTransactions, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'staff_id' })
  staff: Relation<User>;
}
