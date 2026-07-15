import type { Transaction, TransactionReceipt } from 'viem'

export interface HydratedTransaction {
  tx: Transaction
  receipt: TransactionReceipt
  blockTimestamp: number
  trace?: unknown
}
