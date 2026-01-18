import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('transactions')
@Index(['txHash'], { unique: true })
@Index(['blockNumber'])
@Index(['fromAddress'])
@Index(['toAddress'])
export class Transaction {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 10 })
    chain: 'ETH' | 'BTC';

    @Column({ name: 'tx_hash', length: 66 })
    txHash: string;

    @Column({ name: 'block_hash', length: 66, nullable: true })
    blockHash: string;

    @Column({ name: 'block_number', type: 'bigint', nullable: true })
    blockNumber: number;

    @Column({ name: 'from_address', length: 66, nullable: true })
    fromAddress: string;

    @Column({ name: 'to_address', length: 66, nullable: true })
    toAddress: string;

    @Column({ length: 78, nullable: true })
    value: string;

    @Column({ name: 'gas_used', type: 'bigint', nullable: true })
    gasUsed: number;

    @Column({ length: 78, nullable: true })
    fee: string;

    @Column({ type: 'timestamp', nullable: true })
    timestamp: Date;

    @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
    rawData: Record<string, any>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
