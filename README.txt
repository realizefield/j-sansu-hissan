【四国めたんの音声を入れる手順】
1. VOICEVOXエンジンを起動する（Docker：docker run --rm -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest）
2. このフォルダで  node tools/gen-audio.js  を実行する（CPUだと1文に数秒かかります）
3. audio フォルダに音声（a1_0_0.mp3 など）ができる。HTML と audio フォルダを同じ場所に置く
・説明文を直したら、もう一度 gen-audio.js を実行すると、変わった文だけ作り直します
・ffmpeg が入っていれば mp3 に、なければ wav で保存します
・公開するときは「VOICEVOX:四国めたん」の表記が必要です（ページ下に入れてあります）

【かけ算・わり算のフォルダ】
kakezan/ … かけ算のひっ算（index.html）　warizan/ … わり算のひっ算（index.html）
それぞれのフォルダの中で  node tools/gen-audio.js  を実行すると、そのフォルダの audio に四国めたんの音声ができます。
音声がない間は、端末の読み上げ機能の声で動きます。

【GitHubで音声を作る（パソコンでの作業は不要）】
GitHubの「Actions」タブ →「四国めたんの音声を作る」→ Run workflow。
VOICEVOXエンジンを自動で起動して、kakezan/ と warizan/ の audio に音声を保存します（10〜30分ほど）。
