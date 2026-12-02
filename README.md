# 符文拼写冒险 · Rune Spelling Quest

一款界面清爽克制、采用**《塞尔达传说》奇幻冒险韵味 × 美式卡通视觉风格**的英语单词拼写练习应用。内置 A–Z 专属 Web Audio 奇幻音效、弹性渐变字母飞入动效、自定义词库批量导入，以及基于本地 **SQLite** 持久化的「新词本 / 错题本 / 已学会」学习状态流转系统。

---

## 核心特性

- **极简卡通冒险主界面**
  - 主舞台仅保留**羊皮纸卷轴中文释义**与**木石雕刻英文输入槽位**，避免多余信息堆砌。
  - 左上角展示轻量本组进度（如 `3/20`），右上角提供**词库 / 错题本 / 新词本 / 已学会**卡通图标入口与音效开关。
  - 每次键入字母时触发**塞尔达青蓝—琥珀金奇幻渐变光效**，以带惯性与弹性回弹的弧线飞入目标槽位并迸发符文火花。

- **Web Audio 专属音效系统**
  - **A–Z 独立音效**：26 个字母拥有互不相同的音高（C4–C#6），并按元音（竖琴泛音）、响音（陶笛质感）与辅音（符文木琴敲击）区分音色。
  - **结果提示音**：拼写正确播放明快的上行解谜和弦；拼写错误播放柔和的卡通下行失误音；退格具备轻柔木击反馈。

- **自定义词库与分组练习**
  - 支持单条新增、搜索、编辑、删除、清空与一键恢复 24 词冒险示例词库。
  - 支持粘贴或上传本地文件批量导入 **CSV / JSON / 纯文本**，自动去重并展示导入统计；支持导出 CSV / JSON 备份。
  - 每组默认练习 **20 个单词**，词库或当前轮次剩余不足 20 个时按实际剩余数量出题。

- **本地 SQLite 持久化**
  - 直接使用 Node 原生内置 `node:sqlite`（无需额外编译原生依赖），开启 WAL 模式。
  - 词条与历史练习状态自动落盘至 `data/words.sqlite`。

---

## 学习状态流转规则

系统为每个单词持久化练习次数、正误统计、错题连对进度与掌握时间，按以下规则自动流转：

| 集合 | 判定与收录规则 | 移出 / 特殊规则 |
| --- | --- | --- |
| **新词本** | 词库中此前无练习记录（`totalAttempts = 0`）的单词默认归入新词本 | **首次容错**：首次作答答错不计入错题本（后续作答纳入正常错题判定）；累计作答满 **3 次**后自动移出新词本 |
| **错题本** | 非首次作答在练习中答错时自动收录 | **动态抽考**：错题本非空时，常规练习每题按动态概率（基础 35%，随错题积压与失误次数动态上调至最高 60%）加权混入；后续**连续答对 3 次**自动移出（中途答错则连对清零） |
| **已学会** | 累计作答满 **3 次**且当前不在错题本中的单词自动收录，并记录掌握时间 | 若后续复习答错，自动移出「已学会」并转入错题本；支持在弹窗中手动点击**重学**重置进度，或发起专项**巩固复习** |

---

## 快速开始

### 环境要求

- **Node.js >= 22.5**（需支持内置 `node:sqlite` 模块；本项目在 Node v26 下开发与验证）

### 安装依赖

```bash
npm install
```

### 启动开发模式

```bash
npm run dev
```

开发服务器内置挂载了 SQLite REST API 中间件，无需额外启动后端进程，打开终端提示的地址即可使用。

### 生产构建与运行

```bash
npm run build
npm start
```

默认监听 `http://127.0.0.1:4173`，支持通过环境变量调整：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | 独立服务监听地址 |
| `PORT` | `4173` | 独立服务监听端口 |
| `SQLITE_DB_PATH` | `./data/words.sqlite` | SQLite 数据库文件路径 |

### 运行测试

```bash
npm test
```

---

## 内置词库文件

`data/vocabulary/` 下提供四份可直接导入的词库，按学段递进编写，**四份之间没有任何重复词条**，依次导入即可得到 2212 词的完整词库：

| 文件 | 学段 | 词数 |
| --- | --- | --- |
| `jiangsu-primary-yilin-english.csv` | 小学（译林版 3A–6B 主题） | 367 |
| `junior-high-core-english.csv` | 初中核心 | 542 |
| `senior-high-core-english.csv` | 高中核心 | 458 |
| `cet4-core-english.csv` | 大学英语四级核心 | 845 |

全部为单个单词，不含短语（拼写判定会跳过空格，`ice cream` 会被当作 `icecream` 判对）。文件内 `#` 开头的行是学段/主题注释，导入时自动忽略。

---

## 键盘操作与词库导入格式

### 主界面快捷键

- `A`–`Z`：输入字母（不区分大小写，空格/连字符自动跳过）
- `Tab`：播放当前单词发音提示（优先真人读音 + 本地缓存，离线降级浏览器语音）
- `Backspace`：退格删除上一个字母
- `Enter`：答题中提交/跳过；结果展示阶段继续下一题
- `Space`：结果展示阶段快速继续下一题
- `Esc`：关闭当前打开的弹窗

### 批量导入支持格式

在 **词库 → 批量导入** 中可直接粘贴文本或选择 `.csv` / `.json` / `.txt` 文件：

1. **CSV**（支持表头及带引号的逗号）：
   ```csv
   word,meaning
   "adventure","冒险, 奇遇"
   compass,指南针
   ```

2. **JSON**（支持对象数组、键值映射，兼容 `word/en/english` 与 `meaning/zh/chinese` 等字段名）：
   ```json
   [
     { "word": "quest", "meaning": "探索；任务" },
     { "word": "ocarina", "meaning": "陶笛" }
   ]
   ```

3. **纯文本**（每行一词，支持逗号、Tab、冒号、` - ` 或空格分隔）：
   ```text
   lantern - 灯笼；提灯
   horizon：地平线
   beacon	灯塔；烽火信标
   meadow 草地
   ```

---

## SQLite 数据结构与 REST API

### 数据库表（`data/words.sqlite`）

- `words`：存储词条及学习记录（`id`, `word`, `meaning`, `created_at`, `total_attempts`, `correct_count`, `wrong_count`, `in_mistake_book`, `mistake_streak`, `mistake_hits`, `last_practiced_at`, `mastered_at`），并对 `LOWER(word)` 建立唯一索引。
- `app_meta`：存储初始化标记 `seeded`、当前轮次进度 `cycle_seen_ids` 与静音偏好 `sound_muted`。

### API 端点

| 方法与路径 | 说明 |
| --- | --- |
| `GET /api/state` | 获取完整词库、轮次记录与静音配置 |
| `POST /api/words` | 新增单个词条 |
| `PUT /api/words/:id` | 编辑词条英文或中文释义 |
| `DELETE /api/words/:id` | 删除词条并同步清理轮次记录 |
| `PATCH /api/words/:id/progress` | 保存单次答题结果或重学重置状态 |
| `POST /api/words/import` | 事务批量导入词条（大小写不敏感去重） |
| `PUT /api/words` | 整体替换词库（如清空词库） |
| `POST /api/words/starter` | 恢复 24 词默认冒险词库 |
| `PUT /api/meta` | 更新 `cycleSeenIds` 与 `soundMuted` |
| `GET /api/pronounce?word=...&accent=us\|uk` | 获取真人英语发音并缓存至 `data/audio/`（失败时前端自动降级浏览器语音） |

---

## 目录结构

```text
word_app/
├── data/
│   └── words.sqlite               # 本地 SQLite 数据库文件（运行后自动生成）
├── server/
│   ├── db.mjs                     # SQLite 建表、事务读写与仓储封装
│   ├── api.mjs                    # 通用 HTTP / Connect API 中间件
│   ├── index.mjs                  # 独立生产服务入口（静态资源 + API）
│   ├── starterWords.mjs           # 24 个初始冒险词条种子
│   └── db.test.mjs                # SQLite 持久化与 API 集成测试
├── src/
│   ├── components/
│   │   ├── HyruleBackdrop.tsx     # 塞尔达风格卡通风景背景
│   │   ├── Icons.tsx              # 粗描边卡通矢量图标集
│   │   ├── SpellingStage.tsx      # 释义卷轴、符文输入槽位与弹性渐变飞入动效
│   │   ├── SessionCompleteCard.tsx# 单组结算卡片
│   │   ├── VocabularyModal.tsx    # 词库管理与批量导入导出弹窗
│   │   ├── MistakeBookModal.tsx   # 错题本弹窗（连对心形进度与动态抽考概率）
│   │   ├── NewWordsModal.tsx      # 新词本弹窗（首次容错标识与作答进度）
│   │   └── MasteredWordsModal.tsx # 已学会弹窗（正确率统计、重学与巩固复习）
│   ├── lib/
│   │   ├── learningEngine.ts      # 新词/错题/已学会流转与动态抽题引擎
│   │   ├── importParser.ts        # CSV / JSON / 文本批量解析与导出
│   │   ├── soundEngine.ts         # Web Audio A–Z 专属音色与正误提示音
│   │   ├── storage.ts             # 前端 SQLite REST API 客户端
│   │   ├── defaultWords.ts        # 词条工厂与默认词表定义
│   │   └── *.test.ts              # 单元测试
│   ├── App.tsx                    # 应用主入口与极简角落 HUD
│   ├── styles.css                 # 美式卡通奇幻主题与动效样式
│   └── types.ts                   # TypeScript 类型定义
├── vite.config.ts                 # Vite 配置（挂载 SQLite API 中间件）
└── package.json
```
