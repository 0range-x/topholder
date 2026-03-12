// 从页面URL提取代币信息
function extractTokenInfo() {
  const url = window.location.href;

  // GMGN.ai
  if (url.includes('gmgn.ai')) {
    const match = url.match(/gmgn\.ai\/(sol|bsc|eth)\/token\/([a-zA-Z0-9]+)/);
    if (match) {
      return {
        chain: match[1],
        address: match[2]
      };
    }
  }

  // DexScreener
  if (url.includes('dexscreener.com')) {
    const match = url.match(/dexscreener\.com\/([^\/]+)\/([a-zA-Z0-9]+)/);
    if (match) {
      let chain = match[1];
      // 映射链名称
      if (chain === 'solana') chain = 'sol';
      if (chain === 'bsc') chain = 'bsc';
      return {
        chain: chain,
        address: match[2]
      };
    }
  }

  // DexTools
  if (url.includes('dextools.io')) {
    const match = url.match(/dextools\.io\/app\/[^\/]+\/([^\/]+)\/pair-explorer\/([a-zA-Z0-9]+)/);
    if (match) {
      let chain = match[1];
      if (chain === 'bnb') chain = 'bsc';
      return {
        chain: chain,
        address: match[2]
      };
    }
  }

  // BSCScan
  if (url.includes('bscscan.com')) {
    const match = url.match(/bscscan\.com\/token\/(0x[a-fA-F0-9]{40})/);
    if (match) {
      return {
        chain: 'bsc',
        address: match[1]
      };
    }
  }

  // Solscan
  if (url.includes('solscan.io')) {
    const match = url.match(/solscan\.io\/token\/([a-zA-Z0-9]+)/);
    if (match) {
      return {
        chain: 'sol',
        address: match[1]
      };
    }
  }

  return null;
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getTokenInfo') {
    const tokenInfo = extractTokenInfo();
    sendResponse(tokenInfo);
  }
  return true;
});
