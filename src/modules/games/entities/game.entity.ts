import { Column, Entity, OneToMany, type Relation } from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Leaderboard } from '../../leaderboards/entities/leaderboard.entity.js';
import type { Preorder } from '../../preorders/entities/preorder.entity.js';

@Entity('games')
export class Game extends Base {
  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar', unique: true })
  slug: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  // Relaciones
  @OneToMany('Leaderboard', (leaderboard: Leaderboard) => leaderboard.game)
  leaderboards: Relation<Leaderboard[]>;

  @OneToMany('Preorder', (preorder: Preorder) => preorder.game)
  preorders: Relation<Preorder[]>;
}
