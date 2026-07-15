import { decodeEventLog, keccak256, parseAbiItem, toBytes, type Hex, type Log } from 'viem'

const abiItems = [
  ['Transfer(address indexed from, address indexed to, uint256 value)', parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)')],
  ['Approval(address indexed owner, address indexed spender, uint256 value)', parseAbiItem('event Approval(address indexed owner, address indexed spender, uint256 value)')],
  ['ApprovalForAll(address indexed owner, address indexed operator, bool approved)', parseAbiItem('event ApprovalForAll(address indexed owner, address indexed operator, bool approved)')],
  ['TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)', parseAbiItem('event TransferSingle(address indexed operator, address indexed from, address indexed to, uint256 id, uint256 value)')],
  ['TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)', parseAbiItem('event TransferBatch(address indexed operator, address indexed from, address indexed to, uint256[] ids, uint256[] values)')],
  ['Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)', parseAbiItem('event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)')],
  ['Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)', parseAbiItem('event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)')],
  ['Mint(address indexed sender, address indexed to, int24 indexed tickLower, int24 tickUpper, uint128 amount, uint256 amount0, uint256 amount1)', parseAbiItem('event Mint(address indexed sender, address indexed to, int24 indexed tickLower, int24 tickUpper, uint128 amount, uint256 amount0, uint256 amount1)')],
  ['Burn(address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)', parseAbiItem('event Burn(address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)')],
  ['IncreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)', parseAbiItem('event IncreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)')],
  ['DecreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)', parseAbiItem('event DecreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)')],
  ['Collect(uint256 indexed tokenId, address recipient, uint256 amount0, uint256 amount1)', parseAbiItem('event Collect(uint256 indexed tokenId, address recipient, uint256 amount0, uint256 amount1)')],
  ['Stake(address indexed user, uint256 amount)', parseAbiItem('event Stake(address indexed user, uint256 amount)')],
  ['Staked(address indexed user, uint256 amount)', parseAbiItem('event Staked(address indexed user, uint256 amount)')],
  ['Unstaked(address indexed user, uint256 amount)', parseAbiItem('event Unstaked(address indexed user, uint256 amount)')],
  ['Withdrawn(address indexed user, uint256 amount)', parseAbiItem('event Withdrawn(address indexed user, uint256 amount)')],
  ['RewardPaid(address indexed user, uint256 reward)', parseAbiItem('event RewardPaid(address indexed user, uint256 reward)')],
  ['RewardsClaimed(address indexed user, uint256 amount)', parseAbiItem('event RewardsClaimed(address indexed user, uint256 amount)')],
  ['Claimed(address indexed user, uint256 amount)', parseAbiItem('event Claimed(address indexed user, uint256 amount)')],
  ['VoteCast(address indexed voter, address indexed proposal, uint8 support, uint256 weight, string reason)', parseAbiItem('event VoteCast(address indexed voter, address indexed proposal, uint8 support, uint256 weight, string reason)')],
  ['VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason)', parseAbiItem('event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason)')],
  ['Deposit(address indexed dst, uint256 wad)', parseAbiItem('event Deposit(address indexed dst, uint256 wad)')],
  ['Withdrawal(address indexed src, uint256 wad)', parseAbiItem('event Withdrawal(address indexed src, uint256 wad)')],
  ['BridgeInitiated(address indexed sender, address indexed recipient, uint256 amount, uint256 destinationChainId)', parseAbiItem('event BridgeInitiated(address indexed sender, address indexed recipient, uint256 amount, uint256 destinationChainId)')],
  ['FundsDeposited(address indexed depositor, address indexed recipient, uint256 amount)', parseAbiItem('event FundsDeposited(address indexed depositor, address indexed recipient, uint256 amount)')],
  ['RelayFilled(bytes32 indexed relayHash, address indexed relayer, address indexed recipient, address outputToken, uint256 outputAmount)', parseAbiItem('event RelayFilled(bytes32 indexed relayHash, address indexed relayer, address indexed recipient, address outputToken, uint256 outputAmount)')],
  ['MessageSent(address indexed sender, uint16 dstChainId, bytes destination, bytes payload)', parseAbiItem('event MessageSent(address indexed sender, uint16 dstChainId, bytes destination, bytes payload)')]
] as const

const selectors = new Map<string, (typeof abiItems)[number][1]>()

for (const [signature, item] of abiItems) {
  selectors.set(keccak256(toBytes(signature)) as Hex, item)
}

export function decodeKnownEvent(log: Pick<Log, 'topics' | 'data'>) {
  const topic0 = log.topics?.[0]
  if (!topic0) return null
  const item = selectors.get(topic0)
  if (!item) return null

  try {
    const decoded = decodeEventLog({
      abi: [item],
      data: log.data,
      topics: log.topics,
      strict: false
    })

    return {
      name: decoded.eventName,
      args: decoded.args as Record<string, unknown>
    }
  } catch {
    return null
  }
}

export const EVENT_TOPICS = {
  transfer: keccak256(toBytes('Transfer(address,address,uint256)')) as Hex,
  approval: keccak256(toBytes('Approval(address,address,uint256)')) as Hex,
  approvalForAll: keccak256(toBytes('ApprovalForAll(address,address,bool)')) as Hex,
  transferSingle: keccak256(toBytes('TransferSingle(address,address,address,uint256,uint256)')) as Hex,
  transferBatch: keccak256(toBytes('TransferBatch(address,address,address,uint256[],uint256[])')) as Hex,
  voteCast: keccak256(toBytes('VoteCast(address,uint256,uint8,uint256,string)')) as Hex,
  voteCastLegacy: keccak256(toBytes('VoteCast(address,address,uint8,uint256,string)')) as Hex
} as const
