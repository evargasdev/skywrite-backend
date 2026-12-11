import {
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    type Relation
} from 'typeorm';
import { Base } from '../../../common/shared/entities/base.entity.js';
import type { Profile } from '../../profiles/entities/profile.entity.js';
import { TicketCategory, TicketStatus } from '../enum/ticket.enum.js';

@Entity('support_tickets')
export class Ticket extends Base {
  @Column({ name: 'profile_id', type: 'uuid' })
  profileId: string;

  @Column({
    type: 'enum',
    enum: TicketCategory,
    default: TicketCategory.GENERAL,
  })
  category: TicketCategory;

  @Column({ type: 'varchar' })
  subject: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: TicketStatus,
    default: TicketStatus.OPEN,
  })
  status: TicketStatus;

  @Column({ name: 'admin_reply', type: 'text', nullable: true })
  adminReply: string | null;

  // Relaciones
  @ManyToOne('Profile', (profile: Profile) => profile.tickets, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'profile_id' })
  profile: Relation<Profile>;
}
