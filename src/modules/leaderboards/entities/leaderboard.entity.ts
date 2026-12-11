import {
  Entity,
  Unique,
  Column,
  ManyToOne,
  JoinColumn,
  type Relation,
} from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Game } from '../../games/entities/game.entity.js';
import type { Profile } from '../../profiles/entities/profile.entity.js';

@Entity('leaderboards')
@Unique(['gameId', 'profileId', 'season'])
export class Leaderboard extends Base {
  @Column({ name: 'game_id', type: 'uuid' })
  gameId: string;

  @Column({ name: 'profile_id', type: 'uuid' })
  profileId: string;

  @Column({ type: 'varchar', length: 50 })
  season: string;

  @Column({ type: 'int', default: 0 })
  points: number;

  @Column({ name: 'matches_played', type: 'int', default: 0 })
  matchesPlayed: number;

  // Relaciones
  @ManyToOne('Game', (game: Game) => game.leaderboards, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id' })
  game: Relation<Game>;

  @ManyToOne('Profile', (profile: Profile) => profile.leaderboards, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'profile_id' })
  profile: Relation<Profile>;
}
