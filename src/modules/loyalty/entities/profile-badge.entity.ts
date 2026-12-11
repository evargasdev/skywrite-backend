import {
  Entity,
  ManyToOne,
  JoinColumn,
  type Relation,
  Column,
  Unique,
} from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Profile } from '../../profiles/entities/profile.entity.js';
import type { Badge } from './badge.entity.js';

@Entity('profile_badges')
@Unique(['profileId', 'badgeId'])
export class ProfileBadge extends Base {
  @Column({ name: 'profile_id', type: 'uuid' })
  profileId: string;

  @Column({ name: 'badge_id', type: 'uuid' })
  badgeId: string;

  // Relaciones
  @ManyToOne('Profile', (profile: Profile) => profile.profileBadges, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'profile_id' })
  profile: Relation<Profile>;

  @ManyToOne('Badge', (badge: Badge) => badge.profileBadges, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'badge_id' })
  badge: Relation<Badge>;
}