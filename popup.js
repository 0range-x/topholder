let currentTokenInfo = null;
let knownAddresses = new Set();
let holdersData = [];

// 直接从URL解析代币信息，不依赖content script
function extractTokenInfoFromUrl(url) {
  // GMGN.ai
  let match = url.match(/gmgn\.ai\/(sol|bsc|eth)\/token\/(0x[a-fA-F0-9]{40}|[a-zA-Z0-9]{32,44})/);
  if (match) return { chain: match[1], address: match[2] };

  // xxyy.io: /sol/ADDRESS 或 /bsc/ADDRESS
  match = url.match(/xxyy\.io\/(sol|bsc|eth)\/(0x[a-fA-F0-9]{40}|[a-zA-Z0-9]{32,44})/);
  if (match) return { chain: match[1], address: match[2] };

  // debot.ai: /token/bsc/PAIRID_ADDRESS 或 /token/sol/ADDRESS
  match = url.match(/debot\.ai\/token\/(sol|bsc|eth)\/(?:[0-9]+_)?(0x[a-fA-F0-9]{40}|[a-zA-Z0-9]{32,44})/);
  if (match) return { chain: match[1], address: match[2] };

  // DexScreener
  match = url.match(/dexscreener\.com\/([^\/\?#]+)\/(0x[a-fA-F0-9]{40}|[a-zA-Z0-9]{32,44})/);
  if (match) {
    let chain = match[1];
    if (chain === 'solana') chain = 'sol';
    return { chain, address: match[2] };
  }

  // DexTools
  match = url.match(/dextools\.io\/app\/[^\/]+\/([^\/]+)\/pair-explorer\/(0x[a-fA-F0-9]{40}|[a-zA-Z0-9]{32,44})/);
  if (match) {
    let chain = match[1];
    if (chain === 'bnb') chain = 'bsc';
    return { chain, address: match[2] };
  }

  // BSCScan
  match = url.match(/bscscan\.com\/token\/(0x[a-fA-F0-9]{40})/);
  if (match) return { chain: 'bsc', address: match[1] };

  // Solscan
  match = url.match(/solscan\.io\/token\/([a-zA-Z0-9]{32,44})/);
  if (match) return { chain: 'sol', address: match[1] };

  return null;
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', async () => {
  // 加载保存的API Keys和导出数量
  const stored = await chrome.storage.local.get(['moralisKey', 'heliusKey', 'walletDb', 'exportLimit']);
  if (stored.moralisKey) document.getElementById('moralisKey').value = stored.moralisKey;
  if (stored.heliusKey) document.getElementById('heliusKey').value = stored.heliusKey;
  if (stored.exportLimit) document.getElementById('exportLimit').value = stored.exportLimit;
  if (stored.walletDb) {
    knownAddresses = new Set(stored.walletDb.map(item => item.address.toLowerCase()));
    document.getElementById('fileName').textContent = `✓ 已加载 ${knownAddresses.size} 个地址`;
  }

  // 直接从tab URL解析代币信息
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const tokenInfo = extractTokenInfoFromUrl(tab.url);
  if (tokenInfo) {
    currentTokenInfo = tokenInfo;
    document.getElementById('chain').textContent = tokenInfo.chain.toUpperCase();
    document.getElementById('token').textContent = tokenInfo.address.substring(0, 10) + '...';
  } else {
    showStatus('未识别到代币地址', 'error');
  }

  // 绑定事件
  document.getElementById('fetchBtn').addEventListener('click', fetchHolders);
  document.getElementById('copyBtn').addEventListener('click', copyResults);
  document.getElementById('downloadBtn').addEventListener('click', downloadResults);
  document.getElementById('walletFile').addEventListener('change', handleFileUpload);
  document.getElementById('saveToDbBtn').addEventListener('click', saveToDb);

  // 勾选自动保存时显示手动保存按钮
  document.getElementById('autoSaveCheck').addEventListener('change', (e) => {
    chrome.storage.local.set({ autoSave: e.target.checked });
  });

  // 恢复自动保存设置
  const { autoSave } = await chrome.storage.local.get('autoSave');
  if (autoSave) document.getElementById('autoSaveCheck').checked = true;

  // 保存API Keys（blur时保存）
  document.getElementById('moralisKey').addEventListener('blur', async (e) => {
    await chrome.storage.local.set({ moralisKey: e.target.value });
  });
  document.getElementById('heliusKey').addEventListener('blur', async (e) => {
    await chrome.storage.local.set({ heliusKey: e.target.value });
  });
  document.getElementById('exportLimit').addEventListener('blur', async (e) => {
    await chrome.storage.local.set({ exportLimit: e.target.value });
  });
});

// 处理文件上传
async function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (Array.isArray(data)) {
        knownAddresses = new Set(data.map(item => item.address.toLowerCase()));
        await chrome.storage.local.set({ walletDb: data });
        document.getElementById('fileName').textContent = `✓ 已加载 ${knownAddresses.size} 个地址`;
        showStatus(`成功加载 ${knownAddresses.size} 个已知地址`, 'success');
      } else {
        showStatus('文件格式错误', 'error');
      }
    } catch (err) {
      showStatus('文件解析失败: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
}

// 获取持仓地址
async function fetchHolders() {
  if (!currentTokenInfo) {
    showStatus('未识别到代币地址', 'error');
    return;
  }

  const moralisKey = document.getElementById('moralisKey').value;
  const heliusKey = document.getElementById('heliusKey').value;

  if (currentTokenInfo.chain === 'bsc' && !moralisKey) {
    showStatus('请先设置 Moralis API Key', 'error');
    return;
  }

  if (currentTokenInfo.chain === 'sol' && !heliusKey) {
    showStatus('请先设置 Helius API Key', 'error');
    return;
  }

  const btn = document.getElementById('fetchBtn');
  btn.disabled = true;
  btn.textContent = '获取中...';
  showStatus('正在获取持仓数据...', 'info');

  try {
    let holders;
    const limit = parseInt(document.getElementById('exportLimit').value) || 50;
    if (currentTokenInfo.chain === 'bsc') {
      holders = await fetchBscHolders(currentTokenInfo.address, moralisKey, limit);
    } else if (currentTokenInfo.chain === 'sol') {
      holders = await fetchSolHolders(currentTokenInfo.address, heliusKey, limit);
    } else {
      throw new Error('暂不支持该链');
    }

    displayResults(holders);
    showStatus('获取成功', 'success');
  } catch (err) {
    showStatus('获取失败: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '获取持仓地址';
  }
}

// 获取BSC持仓
async function fetchBscHolders(address, apiKey, limit = 50) {
  // 获取代币名称
  const metaParams = new URLSearchParams({ chain: 'bsc', addresses: address });
  const metaResp = await fetch(`https://deep-index.moralis.io/api/v2.2/erc20/metadata?${metaParams}`, {
    headers: { 'Accept': 'application/json', 'X-API-Key': apiKey }
  });
  if (metaResp.ok) {
    const meta = await metaResp.json();
    if (meta && meta[0]) currentTokenInfo._tokenName = meta[0].name;
  }

  const params = new URLSearchParams({ chain: 'bsc', limit: limit.toString(), order: 'DESC' });
  const url = `https://deep-index.moralis.io/api/v2.2/erc20/${address}/owners?${params}`;
  const response = await fetch(url, {
    headers: { 'Accept': 'application/json', 'X-API-Key': apiKey }
  });

  if (!response.ok) throw new Error('API请求失败: ' + response.status);

  const data = await response.json();
  return data.result.map(h => h.owner_address);
}

// 获取Solana持仓
async function fetchSolHolders(address, apiKey, limit = 50) {
  const rpcUrl = `https://mainnet.helius-rpc.com/?api-key=${apiKey}`;

  // 获取代币名称
  try {
    const metaResp = await fetch(`https://api.helius.xyz/v0/token-metadata?api-key=${apiKey}&mintAccounts=${address}`);
    if (metaResp.ok) {
      const meta = await metaResp.json();
      if (meta && meta[0]) {
        currentTokenInfo._tokenName = meta[0].onChainMetadata?.metadata?.data?.name || 'Unknown';
      }
    }
  } catch (_) {}

  const response = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccounts',
      params: {
        mint: address,
        limit: limit
      }
    })
  });

  const data = await response.json();
  if (!data.result) {
    throw new Error('获取失败');
  }

  const accounts = data.result.token_accounts;

  // 获取decimals
  const supplyResp = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenSupply',
      params: [address]
    })
  });

  const supplyData = await supplyResp.json();
  const decimals = supplyData.result.value.decimals;

  // 聚合到owner并排序
  const ownerBalances = {};
  for (const acc of accounts) {
    const owner = acc.owner;
    const balance = parseInt(acc.amount) / Math.pow(10, decimals);
    ownerBalances[owner] = (ownerBalances[owner] || 0) + balance;
  }

  const sorted = Object.entries(ownerBalances)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  return sorted.map(([owner]) => owner);
}

// 显示结果
function displayResults(holders) {
  const totalCount = holders.length;
  let skippedCount = 0;
  const newHolders = []; // [{addr, rank}]

  let rank = 1;
  for (let i = 0; i < holders.length; i++) {
    const addr = holders[i];
    if (knownAddresses.has(addr.toLowerCase())) {
      skippedCount++;
    } else {
      newHolders.push({ addr, originalRank: i + 1 });
      rank++;
    }
  }

  holdersData = newHolders;

  document.getElementById('totalCount').textContent = totalCount;
  document.getElementById('skippedCount').textContent = skippedCount;
  document.getElementById('newCount').textContent = newHolders.length;

  const resultsDiv = document.getElementById('results');
  resultsDiv.innerHTML = '';

  if (newHolders.length === 0) {
    resultsDiv.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">所有地址都已在数据库中</div>';
  } else {
    newHolders.forEach(({ addr, originalRank }, idx) => {
      const div = document.createElement('div');
      div.className = 'result-item';
      const label = formatLine(addr, originalRank);
      div.textContent = `${idx + 1}. ${label}`;
      resultsDiv.appendChild(div);
    });
  }

  document.getElementById('resultsContainer').classList.remove('hidden');

  // 显示"加入数据库"按钮
  if (newHolders.length > 0) {
    document.getElementById('saveToDbBtn').classList.remove('hidden');
    document.getElementById('saveHint').classList.add('hidden');
    document.getElementById('saveHint').textContent = '';

    // 如果勾选了自动保存，直接执行
    if (document.getElementById('autoSaveCheck').checked) {
      saveToDb();
    }
  }
}

function formatLine(addr, rank) {
  const tokenName = currentTokenInfo ? getTokenDisplayName() : 'Unknown';
  return `${addr}:${tokenName} 持仓榜${rank},`;
}

function getTokenDisplayName() {
  return currentTokenInfo._tokenName || currentTokenInfo.address.substring(0, 8);
}

// 复制结果
function copyResults() {
  if (holdersData.length === 0) {
    showStatus('没有可复制的数据', 'error');
    return;
  }

  const text = holdersData.map(({ addr, originalRank }) => formatLine(addr, originalRank)).join('\n');
  navigator.clipboard.writeText(text).then(() => {
    showStatus('已复制到剪贴板', 'success');
  }).catch(() => {
    showStatus('复制失败', 'error');
  });
}

// 下载结果
function downloadResults() {
  if (holdersData.length === 0) {
    showStatus('没有可下载的数据', 'error');
    return;
  }

  const text = holdersData.map(({ addr, originalRank }) => formatLine(addr, originalRank)).join('\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `holders_${currentTokenInfo.chain}_${currentTokenInfo.address.substring(0, 8)}_${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showStatus('下载成功', 'success');
}

// 保存新地址到数据库
async function saveToDb() {
  if (holdersData.length === 0) return;

  const stored = await chrome.storage.local.get('walletDb');
  const existing = stored.walletDb || [];

  const existingSet = new Set(existing.map(item => item.address.toLowerCase()));
  const toAdd = holdersData
    .filter(({ addr }) => !existingSet.has(addr.toLowerCase()))
    .map(({ addr, originalRank }) => ({
      address: addr,
      rename: `${getTokenDisplayName()} 持仓榜${originalRank}`,
      emoji: ''
    }));

  if (toAdd.length === 0) {
    document.getElementById('saveHint').textContent = '所有地址已在数据库中';
    document.getElementById('saveHint').classList.remove('hidden');
    return;
  }

  const updated = [...existing, ...toAdd];
  await chrome.storage.local.set({ walletDb: updated });

  // 同步更新内存中的已知地址集合
  toAdd.forEach(({ address }) => knownAddresses.add(address.toLowerCase()));

  document.getElementById('saveToDbBtn').classList.add('hidden');
  document.getElementById('saveHint').textContent = `✓ 已添加 ${toAdd.length} 个地址到数据库`;
  document.getElementById('saveHint').classList.remove('hidden');
  document.getElementById('fileName').textContent = `✓ 已加载 ${knownAddresses.size} 个地址`;
}

// 显示状态
function showStatus(message, type) {
  const statusDiv = document.getElementById('status');
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.classList.remove('hidden');

  if (type === 'success' || type === 'error') {
    setTimeout(() => {
      statusDiv.classList.add('hidden');
    }, 3000);
  }
}
