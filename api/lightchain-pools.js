const RPC = 'https://rpc.mainnet.lightchain.ai';
const FACTORY = '0xBA502917c3F7233F9100f9430f4048a224A7D8DE';
const MAX_PAIRS = 15;
let requestId = 0;

async function rpc(method, params = []) {
  const response = await fetch(RPC, {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++requestId, method, params }),
  });
  if (!response.ok) throw new Error('Lightchain RPC returned HTTP ' + response.status);
  const payload = await response.json();
  if (payload.error) throw new Error(payload.error.message || 'Lightchain RPC error');
  return payload.result;
}
const word = (hex, index = 0) => BigInt('0x' + hex.slice(2 + index * 64, 2 + (index + 1) * 64));
const address = hex => '0x' + hex.slice(-40);
function decodeString(hex) {
  if (!hex || hex === '0x') return '';
  try {
    const offset = Number(word(hex));
    const length = Number(word(hex, offset / 32));
    const start = 2 + offset * 2 + 64;
    const bytes = hex.slice(start, start + length * 2);
    return new TextDecoder().decode(Uint8Array.from(bytes.match(/.{2}/g) || [], b => parseInt(b, 16)));
  } catch { return ''; }
}
async function call(to, data) {
  return rpc('eth_call', [{ to, data }, 'latest']);
}
async function readPair(pair) {
  const [t0, t1, reserves] = await Promise.all([
    call(pair, '0x0dfe1681'), call(pair, '0xd21220a7'), call(pair, '0x0902f1ac'),
  ]);
  const token0 = address(t0), token1 = address(t1);
  const [meta0, meta1] = await Promise.all([
    Promise.all([call(token0, '0x95d89b41'), call(token0, '0x313ce567')]),
    Promise.all([call(token1, '0x95d89b41'), call(token1, '0x313ce567')]),
  ]);
  const decimals0 = Number(word(meta0[1]));
  const decimals1 = Number(word(meta1[1]));
  const reserve0 = word(reserves, 0), reserve1 = word(reserves, 1);
  const format = (value, decimals) => {
    const safeDecimals = Math.min(decimals, 36);
    const scale = 10n ** BigInt(safeDecimals);
    const whole = value / scale;
    const fraction = (value % scale).toString().padStart(safeDecimals, '0').slice(0, 6).replace(/0+$/, '');
    return fraction ? whole.toString() + '.' + fraction : whole.toString();
  };
  return {
    pair,
    token0: { address: token0, symbol: decodeString(meta0[0]) || 'TOKEN', decimals: decimals0 },
    token1: { address: token1, symbol: decodeString(meta1[0]) || 'TOKEN', decimals: decimals1 },
    reserve0: format(reserve0, decimals0),
    reserve1: format(reserve1, decimals1),
  };
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const chainId = await rpc('eth_chainId');
    if (BigInt(chainId) !== 9200n) return res.status(502).json({ error: 'RPC chain identity did not match Lightchain Mainnet (9200).' });
    const [factoryCode, lengthHex, blockHex] = await Promise.all([
      rpc('eth_getCode', [FACTORY, 'latest']),
      call(FACTORY, '0x574f2ba3'),
      rpc('eth_blockNumber'),
    ]);
    if (!factoryCode || factoryCode === '0x') {
      throw new Error('The configured Lightchain V2 factory has no contract bytecode at the verified address.');
    }
    if (!/^0x[0-9a-fA-F]{64}$/.test(lengthHex)) {
      throw new Error('The Lightchain V2 factory returned an invalid allPairsLength response.');
    }
    const totalBig = word(lengthHex);
    if (totalBig > 1000000n) throw new Error('Factory pool count exceeded the safety limit.');
    const total = Number(totalBig);
    const from = Math.max(0, total - MAX_PAIRS);
    const indices = Array.from({ length: total - from }, (_, i) => from + i);
    const pairs = [];
    for (let i = 0; i < indices.length; i += 5) {
      const batch = await Promise.all(indices.slice(i, i + 5).map(index =>
        call(FACTORY, '0x1e3dd18b' + BigInt(index).toString(16).padStart(64, '0'))
      ));
      pairs.push(...batch.map(address));
    }
    const rows = [];
    for (let i = 0; i < pairs.length; i += 5) {
      const batch = await Promise.all(pairs.slice(i, i + 5).map(async pair => {
        try { return await readPair(pair); } catch { return null; }
      }));
      rows.push(...batch.filter(Boolean));
    }
    return res.status(200).json({
      network: 'Lightchain Mainnet', chainId: 9200, factory: FACTORY,
      blockNumber: Number(BigInt(blockHex)), totalPools: total, returned: rows.length,
      diagnostics: { factoryCodeBytes: (factoryCode.length - 2) / 2, allPairsLengthRaw: lengthHex },
      pools: rows.reverse(),
      source: 'Lightchain V2 factory and pool contracts (read-only on-chain calls)',
      note: 'Reserves are raw pool balances, not USD prices, valuations, or investment advice.',
    });
  } catch (error) {
    return res.status(502).json({ error: 'Unable to read Lightchain pool data: ' + (error?.message || 'RPC unavailable') });
  }
}

