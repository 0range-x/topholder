# Token Holder Exporter

一个 Chrome 浏览器插件，用于快速导出代币持仓地址，支持 BSC 和 Solana 链，自动过滤已知地址。

## 功能特性

- 🔍 自动识别代币地址（支持多个平台）
- 📊 获取 Top 50 持仓地址
- 🎯 过滤已知地址（避免重复分析）
- 📋 一键复制/下载结果
- 💾 自动保存到本地数据库
- 🔄 支持导入已知地址数据库

## 支持的平台

- [GMGN.ai](https://gmgn.ai)
- [xxyy.io](https://pro.xxyy.io)
- [debot.ai](https://debot.ai)
- [DexScreener](https://dexscreener.com)
- [DexTools](https://www.dextools.io)
- [BSCScan](https://bscscan.com)
- [Solscan](https://solscan.io)

## 安装步骤

### 1. 下载插件

```bash
git clone <repository-url>
cd topholder
```

### 2. 加载到 Chrome

1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions/`
3. 开启右上角的「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择 `topholder` 文件夹

## API Key 获取

### Moralis API Key（BSC 链）

1. 访问 [Moralis 官网](https://moralis.io/)
2. 点击右上角「Start for Free」注册账号
3. 登录后进入 [Dashboard](https://admin.moralis.io/)
4. 点击左侧菜单「Web3 APIs」
5. 在「API Keys」标签页，复制你的 API Key
6. 免费版限额：每月 40,000 请求

### Helius API Key（Solana 链）

1. 访问 [Helius 官网](https://www.helius.dev/)
2. 点击「Get Started」注册账号
3. 登录后进入 [Dashboard](https://dashboard.helius.dev/)
4. 点击「Create New API Key」
5. 选择「Mainnet」网络
6. 复制生成的 API Key
7. 免费版限额：每月 100,000 请求

## 使用方法

### 1. 配置 API Keys

1. 在任意支持的平台打开代币页面
2. 点击浏览器工具栏的插件图标
3. 输入对应链的 API Key：
   - BSC 链：输入 Moralis API Key
   - Solana 链：输入 Helius API Key
4. API Key 会自动保存，无需重复输入

### 2. 导入已知地址数据库（可选）

如果你有已知地址数据库（`wallet.json`），可以导入以过滤重复地址：

1. 点击「📁 点击上传 wallet.json」
2. 选择你的 `wallet.json` 文件
3. 文件格式示例：

```json
[
  {
    "address": "0x1234...",
    "rename": "某交易所热钱包",
    "emoji": "🏦"
  },
  {
    "address": "ABC123...",
    "rename": "某巨鲸地址",
    "emoji": "🐋"
  }
]
```

### 3. 获取持仓地址

1. 在支持的平台打开代币页面
2. 点击插件图标
3. 确认代币信息正确
4. 点击「获取持仓地址」按钮
5. 等待数据加载（通常 2-5 秒）

### 4. 导出结果

获取成功后，你可以：

- **📋 复制全部**：复制到剪贴板，格式为 `地址:代币名 持仓榜X,`
- **💾 下载**：下载为 `.txt` 文件
- **✅ 加入数据库**：将新地址保存到本地数据库，下次自动过滤

### 5. 自动保存（推荐）

勾选「导出后自动加入数据库」，每次获取后自动保存新地址，避免重复分析。

## 输出格式

```
地址1:代币名 持仓榜1,
地址2:代币名 持仓榜2,
地址3:代币名 持仓榜3,
...
```

示例：
```
0x1234567890abcdef:PEPE 持仓榜1,
0xabcdef1234567890:PEPE 持仓榜3,
ABC123XYZ789:BONK 持仓榜2,
```

## 常见问题

### Q: API Key 无效或请求失败？

- 检查 API Key 是否正确复制（无多余空格）
- 确认 API Key 对应的链是否正确（BSC 用 Moralis，Solana 用 Helius）
- 检查是否超出免费版限额

### Q: 无法识别代币地址？

- 确认当前页面是否在支持的平台列表中
- 检查 URL 格式是否正确（需要包含代币地址）
- 尝试刷新页面后重新打开插件

### Q: 获取的地址数量不足 50 个？

- 部分新代币持仓地址可能不足 50 个
- 已知地址被过滤后，显示数量会减少
- 这是正常现象

### Q: 如何备份已知地址数据库？

1. 打开 `chrome://extensions/`
2. 找到本插件，点击「详细信息」
3. 点击「存储空间」→「查看存储空间」
4. 复制 `walletDb` 的内容保存为 JSON 文件

## 技术栈

- Manifest V3
- Chrome Extension APIs
- Moralis Web3 API
- Helius Solana API

## 许可证

MIT

## 贡献

欢迎提交 Issue 和 Pull Request！

## 更新日志

### v1.0.0 (2024-03-12)
- 初始版本发布
- 支持 BSC 和 Solana 链
- 支持 7 个主流代币分析平台
- 自动过滤已知地址
- 本地数据库管理
