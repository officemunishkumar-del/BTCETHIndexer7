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

    @Column({ name: 'tx_index', type: 'int', nullable: true })
    txIndex: number;

    @Column({ name: 'from_address', length: 66, nullable: true })
    fromAddress: string;

    @Column({ name: 'to_address', length: 66, nullable: true })
    toAddress: string;

    @Column({ length: 78, nullable: true })
    value: string;

    @Column({ name: 'gas_price', length: 78, nullable: true })
    gasPrice: string;

    @Column({ name: 'max_fee_per_gas', length: 78, nullable: true })
    maxFeePerGas: string;

    @Column({ name: 'max_priority_fee_per_gas', length: 78, nullable: true })
    maxPriorityFeePerGas: string;

    @Column({ name: 'gas_limit', type: 'bigint', nullable: true })
    gasLimit: number;

    @Column({ name: 'gas_used', type: 'bigint', nullable: true })
    gasUsed: number;

    @Column({ type: 'bigint', nullable: true })
    nonce: number;

    @Column({ name: 'input_data', type: 'text', nullable: true })
    inputData: string;

    @Column({ type: 'int', nullable: true })
    status: number;

    @Column({ name: 'contract_address', length: 66, nullable: true })
    contractAddress: string;

    @Column({ type: 'timestamp', nullable: true })
    timestamp: Date;

    @Column({ length: 78, nullable: true })
    fee: string;

    @Column({ type: 'int', default: 0 })
    confirmations: number;

    @Column({ name: 'is_coinbase', type: 'boolean', default: false })
    isCoinbase: boolean;

    @Column({ name: 'raw_data', type: 'jsonb', nullable: true })
    rawData: Record<string, any>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
