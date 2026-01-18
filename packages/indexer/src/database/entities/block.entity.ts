import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('blocks')
@Index(['chain', 'blockNumber'])
@Index(['blockHash'], { unique: true })
export class Block {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 10 })
    chain: 'ETH' | 'BTC';

    @Column({ name: 'block_number', type: 'bigint' })
    blockNumber: number;

    @Column({ name: 'block_hash', length: 66 })
    blockHash: string;

    @Column({ name: 'parent_hash', length: 66, nullable: true })
    parentHash: string;

    @Column({ type: 'timestamp' })
    timestamp: Date;

    @Column({ length: 66, nullable: true })
    miner: string;

    @Column({ length: 78, nullable: true })
    difficulty: string;

    @Column({ name: 'total_difficulty', length: 78, nullable: true })
    totalDifficulty: string;

    @Column({ length: 20, nullable: true })
    nonce: string;

    @Column({ name: 'gas_used', type: 'bigint', nullable: true })
    gasUsed: number;

    @Column({ name: 'gas_limit', type: 'bigint', nullable: true })
    gasLimit: number;

    @Column({ name: 'base_fee_per_gas', length: 78, nullable: true })
    baseFeePerGas: string;

    @Column({ name: 'tx_count', type: 'int', default: 0 })
    txCount: number;

    @Column({ type: 'int', nullable: true })
    size: number;

    @Column({ type: 'int', nullable: true })
    weight: number;

    @Column({ type: 'int', nullable: true })
    version: number;

    @Column({ name: 'merkle_root', length: 66, nullable: true })
    merkleRoot: string;

    @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
    rawData: Record<string, any>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
