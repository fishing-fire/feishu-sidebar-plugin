# 小红书数据采集插件

一个基于飞书多维表格的边栏插件，用于采集小红书平台的内容数据并自动填充到表格中。

## 功能特性

- 🔍 **关键词搜索**：根据关键词搜索小红书笔记
- 📊 **自动填充**：将采集的数据自动写入飞书多维表格
- 🔄 **实时写入**：支持采集过程中实时写入新数据
- 🎯 **进度监控**：实时显示采集进度和状态
- 🧹 **数据清理**：一键清空表格数据
- 🔐 **API集成**：集成AIZNT API进行数据采集

## 技术栈

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite 4.4
- **UI组件库**：Ant Design 5.x + Semi UI
- **飞书SDK**：@lark-base-open/js-sdk
- **HTTP客户端**：Axios
- **开发服务器**：Express + CORS

## 项目结构

```
飞书边栏插件/
├── src/
│   ├── App.tsx              # 主应用组件
│   ├── App.css              # 样式文件
│   ├── index.tsx            # 入口文件
│   ├── vite-env.d.ts        # Vite类型定义
│   ├── collection-service.ts # 数据采集服务
│   ├── table-service.ts     # 表格操作服务
│   ├── xiaohongshu-api.ts   # 小红书API接口
│   └── config.ts            # 配置文件
├── dist/                    # 构建输出目录（由 npm run build 生成，不建议提交到 GitHub）
├── index.html               # HTML模板
├── package.json             # 项目配置
├── vite.config.ts           # Vite配置
└── tsconfig.json            # TypeScript配置
```

## 快速开始

### 环境要求

- Node.js 16+ 
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 http://localhost:3000 查看应用

### 构建生产版本

```bash
npm run build
```

### 预览构建结果

```bash
npm run preview
```

## 配置说明

### 飞书多维表格配置

插件会自动在飞书多维表格中创建以下字段：

- **关键词**：搜索使用的关键词
- **笔记链接**：小红书笔记的URL
- **笔记标题**：笔记的标题内容
- **笔记内容**：笔记的详细内容
- **作者**：笔记作者信息
- **发布时间**：笔记发布时间
- **点赞数**：笔记点赞数量
- **收藏数**：笔记收藏数量
- **评论数**：笔记评论数量

### API配置

在 `src/config.ts` 中可以配置相关API地址和参数：

```typescript
export const CONFIG = {
  API: {
    BASE_URL: 'https://api.aiznt.com',
    TIMEOUT: 30000
  }
} as const;
```

## 隐私与安全

- 不要把个人 Cookie、API Key、Token 等写死在代码或提交到 GitHub。
- 本项目在运行时会将“小红书用户 Cookie”作为请求参数发送到 AIZNT API，请仅在你信任的环境/网络中使用，并妥善保管相关凭证。
- 建议在提交前确保已忽略 node_modules、dist、.env 等目录/文件（仓库已提供 .gitignore）。

## 使用说明

### 1. 准备工作

1. 在飞书开放平台创建应用
2. 获取应用的 App ID 和 App Secret
3. 配置应用权限，确保有多维表格的读写权限

### 2. 安装插件

1. 将构建后的 `dist` 目录部署到服务器
2. 在飞书开放平台配置插件的URL地址
3. 在飞书工作台中添加插件

### 3. 使用插件

1. 打开飞书多维表格
2. 在边栏中找到并打开插件
3. 输入以下信息：
   - AIZNT API密钥
   - 搜索关键词
   - 小红书用户Cookie
   - 需要采集的笔记数量（1-100）
4. 点击"开始采集"按钮
5. 等待采集完成，数据将自动填充到表格中

## API接口

### 数据采集服务

主要API接口位于 `src/collection-service.ts`：

```typescript
class CollectionService {
  // 采集小红书笔记
  async collectNotes(
    keyword: string,
    cookies: string,
    noteCount: number,
    progressCallback?: (progress: number, message: string) => void,
    newNotesCallback?: (newNoteUrls: string[]) => void
  ): Promise<string[]>;
}
```

### 表格操作服务

表格操作接口位于 `src/table-service.ts`：

```typescript
class TableService {
  // 初始化表格字段
  async initializeTable(): Promise<void>;
  
  // 写入笔记数据（支持单次任务去重）
  async writeNotes(keyword: string, noteUrls: string[], sessionProcessedUrls?: Set<string>): Promise<{successCount: number, skipCount: number, processedUrls: Set<string>}>;
  
  // 清空表格
  async clearTable(): Promise<void>;
}
```

## 开发指南

### 添加新的数据字段

1. 在 `src/table-service.ts` 的 `FIELD_DEFINITIONS` 中添加新字段定义
2. 在数据采集服务中获取对应的数据
3. 在写入逻辑中处理新字段的数据填充

### 自定义采集逻辑

修改 `src/collection-service.ts` 中的 `collectNotes` 方法，调整：

- 搜索策略
- 数据过滤规则
- 分页采集逻辑

### 扩展API支持

在 `src/xiaohongshu-api.ts` 中添加新的API接口：

```typescript
export class XiaohongshuAPI {
  // 添加新的API方法
  async getNewData(params: any): Promise<any> {
    // 实现新的API调用逻辑
  }
}
```

## 常见问题

### Q: 采集过程中出现网络错误怎么办？
A: 插件内置了重试机制，会自动重试失败的请求。如果持续失败，请检查网络连接和API密钥配置。

### Q: 数据没有正确写入表格？
A: 请检查飞书应用的权限配置，确保有多维表格的写入权限。

### Q: 如何提高采集效率？
A: 可以调整 `config.ts` 中的请求超时时间和重试次数，或优化网络代理配置。

### Q: 支持批量采集吗？
A: 是的，插件支持批量采集，可以通过设置笔记数量参数控制采集规模。

## 许可证

本项目仅供学习和内部使用，请遵守相关平台的使用条款和法律法规。

## 更新日志

### v1.0.0 (2024-01-01)
- 初始版本发布
- 支持关键词搜索和数据采集
- 集成飞书多维表格自动填充
- 添加进度监控和错误处理

## 技术支持

如有问题或建议，请联系开发团队。
# feishu-sidebar-plugin
