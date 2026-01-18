import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('indexer_state')
export class IndexerState {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 10, unique: true })
    chain: 'ETH' | 'BTC';

    @Column({ name: 'last_indexed_block', type: 'bigint', default: 0 })
    lastIndexedBlock: number;

    @Column({ name: 'last_indexed_hash', length: 66, nullable: true })
    lastIndexedHash: string;

    @Column({ name: 'last_indexed_at', type: 'timestamp', nullable: true })
    lastIndexedAt: Date;

    @Column({ length: 20, default: 'idle' })
    status: 'idle' | 'running' | 'error' | 'syncing';

    @Column({ name: 'error_message', type: 'text', nullable: true })
    errorMessage?: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
