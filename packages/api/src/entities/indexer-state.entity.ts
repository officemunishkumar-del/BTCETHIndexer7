import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('indexer_state')
export class IndexerState {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 10, unique: true })
    chain: 'ETH' | 'BTC';

    @Column({ name: 'last_indexed_block', type: 'bigint', default: 0 })
    lastIndexedBlock: number;

    @Column({ length: 20, default: 'idle' })
    status: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
