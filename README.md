# My Calendar Bot

Slack 上で TODO 管理を行う Bot です。Claude Agent SDK を使用しています。

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env` ファイルを作成：

```bash
ANTHROPIC_API_KEY=your_anthropic_api_key
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_APP_TOKEN=xapp-your-app-token
```

### 3. Slack App の設定

1. [Slack API](https://api.slack.com/apps) で App を作成
2. Socket Mode を有効化
3. Event Subscriptions で `app_mention` を購読
4. OAuth Scopes に以下を追加：
   - `app_mentions:read`
   - `chat:write`
   - `channels:history`
   - `reactions:write`

## 起動

```bash
# 開発モード
npm run dev

# 本番モード
npm run build
npm start
```

## 使い方

Slack で Bot にメンションしてタスクを管理：

```
@bot ログイン機能を実装するタスクを追加して
@bot 今のタスク一覧を見せて
@bot 実装方針の決定が完了した
```

## タスクの種類

| タイプ | セクション | サブタスク |
|--------|-----------|-----------|
| 実装タスク | `# 実装タスク` | 実装方針の決定 → 実装 → PR レビューを受ける → マージ確認 |
| PR レビュー | `# PR レビュータスク` | 承認 or コメント → (修正を確認する) |
| その他 | `# その他のタスク` | なし |

## ファイル構成

```
src/
├── index.ts          # エントリーポイント
├── config.ts         # 設定
├── agent/
│   ├── runner.ts     # エージェント実行
│   ├── system-prompt.ts  # システムプロンプト
│   └── tools.ts      # MCP ツール定義
└── slack/
    ├── app.ts        # Slack App 初期化
    ├── handlers.ts   # イベントハンドラ
    └── reactions.ts  # リアクション操作
data/
└── todo.md           # タスクデータ
```
