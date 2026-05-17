# AI Image Crop

ChatGPTなどで生成したキャラクター画像から背景を取り除き、透過PNGとして保存するローカルWebツールです。

## 特徴

- Node + ブラウザで動作
- AI推論はブラウザ内で実行
- 画像ファイルは外部サーバーに送信しない
- PNG / JPG / WebP / BMPを入力し、透過PNGを出力
- 複数画像の連続処理に対応

## セットアップ

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開いてください。

依存関係を更新した直後に古いエラーが残る場合は、`npm run dev` を起動し直してブラウザをハードリロードしてください。開発サーバーはViteの依存キャッシュを強制更新する設定にしています。

## ローカルAIモデル

背景透過には `@imgly/background-removal` のISNet ONNXモデルを使用します。`npm install` 後に同じバージョンのWASM/ONNXモデルを `public/bg-removal/` へ展開し、アプリはそのローカルファイルを読み込みます。

初回処理時はモデル読み込みのため少し時間がかかります。以降はブラウザキャッシュが効きます。
