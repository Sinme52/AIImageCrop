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

## 使い方

1. `npm run dev` でローカルサーバーを起動します。
2. ブラウザで `http://localhost:5173` を開きます。
3. PNG / JPG / WebP / BMP画像を画面左のドロップエリアへドラッグ&ドロップするか、クリックして画像を選択します。
4. `背景を透過` ボタンを押します。
5. 処理が完了したら、右上の `PNGを保存` から透過PNGを保存します。

複数画像をまとめて追加した場合は、順番に背景透過処理されます。

## ローカルAIモデル

背景透過には `@imgly/background-removal` のISNet ONNXモデルを使用します。モデルとWASMファイルは初回セットアップ時にローカルへダウンロードされます。

```bash
npm install
```

`npm install` の `postinstall` で `npm run prepare-assets` が自動実行され、`@imgly/background-removal` と同じバージョンのモデル一式を次の場所へ展開します。

```text
public/bg-removal/
```

手動で再ダウンロードしたい場合は、次を実行してください。

```bash
npm run prepare-assets
```

すでに同じバージョンのモデルが配置済みの場合、再ダウンロードはスキップされます。モデルを取り直したい場合は `public/bg-removal/` を削除してから `npm run prepare-assets` を実行してください。

ダウンロード元はIMG.LYの公式配布URLです。

```text
https://staticimgly.com/@imgly/background-removal-data/{version}/package.tgz
```

初回処理時はモデル読み込みのため少し時間がかかります。以降はブラウザキャッシュが効きます。

画像の背景透過処理自体はブラウザ内で実行されます。選択した画像ファイルは外部サーバーへ送信されません。
