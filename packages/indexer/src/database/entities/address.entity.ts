import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('addresses')
@Index(['chain', 'address'], { unique: true })
@Index(['riskScore'])
export class Address {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 10 })
    chain: 'ETH' | 'BTC';

    @Column({ length: 66 })
    address: string;

    @Column({ name: 'address_type', length: 20, nullable: true })
    addressType: string;

    @Column({ name: 'first_seen', type: 'timestamp', nullable: true })
    firstSeen: Date;

    @Column({ name: 'last_seen', type: 'timestamp', nullable: true })
    lastSeen: Date;

    @Column({ name: 'tx_count', type: 'int', default: 0 })
    txCount: number;

    @Column({ name: 'received_count', type: 'int', default: 0 })
    receivedCount: number;

    @Column({ name: 'sent_count', type: 'int', default: 0 })
    sentCount: number;

    @Column({ name: 'total_received', length: 78, default: '0' })
    totalReceived: string;

    @Column({ name: 'total_sent', length: 78, default: '0' })
    totalSent: string;

    @Column({ length: 78, default: '0' })
    balance: string;

    @Column({ type: 'text', array: true, nullable: true })
    labels: string[];

    @Column({ type: 'text', array: true, nullable: true })
    tags: string[];

    @Column({ name: 'risk_score', type: 'float', nullable: true })
    riskScore: number;

    @Column({ name: 'is_contract', type: 'boolean', default: false })
    isContract: boolean;

    @Column({ name: 'contract_creator', length: 66, nullable: true })
    contractCreator: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata: Record<string, any>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
