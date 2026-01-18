import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('logs')
@Index(['txHash', 'logIndex'], { unique: true })
@Index(['address'])
@Index(['topic0'])
@Index(['blockNumber'])
export class Log {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'tx_hash', length: 66 })
    txHash: string;

    @Column({ name: 'log_index', type: 'int' })
    logIndex: number;

    @Column({ name: 'block_number', type: 'bigint', nullable: true })
    blockNumber: number;

    @Column({ name: 'block_hash', length: 66, nullable: true })
    blockHash: string;

    @Column({ length: 66 })
    address: string;

    @Column({ length: 66, nullable: true })
    topic0: string;

    @Column({ length: 66, nullable: true })
    topic1: string;

    @Column({ length: 66, nullable: true })
    topic2: string;

    @Column({ length: 66, nullable: true })
    topic3: string;

    @Column({ type: 'text', nullable: true })
    data: string;

    @Column({ type: 'boolean', default: false })
    removed: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}
