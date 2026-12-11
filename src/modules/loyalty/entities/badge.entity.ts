import { Column, Entity, OneToMany, type Relation } from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { ProfileBadge } from './profile-badge.entity.js';

@Entity('badges')
export class Badge extends Base {
  @Column({ type: 'varchar', unique: true })
  slug: string;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  // Relaciones
  @OneToMany(
    'ProfileBadge',
    (profile_badge: ProfileBadge) => profile_badge.badge,
  )
  profileBadges: Relation<ProfileBadge[]>;
}
