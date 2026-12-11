import { Column, Entity, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { User } from '../../users/entities/user.entity.js';

@Entity('sessions')
export class Session extends Base {
  @Column({ name: 'token_hash', type: 'varchar', length: 512, nullable: false })
  tokenHash: string;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: false })
  expiresAt: Date;

  @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
  revokedAt: Date;

  @Column({
    name: 'user_id',
    type: 'uuid',
    nullable: false,
  })
  userId: string;

  @ManyToOne('User', (user: User) => user.sessions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;
}
