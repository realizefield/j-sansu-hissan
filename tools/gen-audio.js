/* VOICEVOX（四国めたん ノーマル id=2）で、ひっ算説明の例題の読み上げ音声を作る。
   使い方：VOICEVOXエンジンを localhost:50021 で起動して  node tools/gen-audio.js
   （Docker の場合：docker run --rm -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest）
   ・説明ページ(HTML)の文を1文ずつ読み上げ、audio/ に「単元_ステップ_文番号.mp3」(例 a1_0_1.mp3) を作る
   ・文が変わっていないものは作り直さない（audio/manifest.json で管理）。使わなくなった音声は消す
   ・ffmpeg がある場合は mp3 に変換。ない場合は wav のまま保存する（ページはどちらも再生できる）
   ※ 公開するときは「VOICEVOX:四国めたん」のクレジット表記が必要（ページの下に入れてあります） */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..');
const htmlFile=fs.readdirSync(root).find(f=>f.endsWith('.html'));
const html=fs.readFileSync(path.join(root,htmlFile),'utf8');
/* ページ内の「文の区切り方」と同じ関数を、ページから取り出して使う（ずれ防止） */
const code=html.slice(html.indexOf('<script>')+8,html.indexOf('/*=== AUDIO-DATA-END ===*/'));
const {LESSONS,addSteps,subSteps,sentences}=new Function(code+';return {LESSONS,addSteps,subSteps,sentences}')();
const SPK=2, API=process.env.VOICEVOX_URL||'http://localhost:50021';
let hasFfmpeg=true;try{execFileSync('ffmpeg',['-version'],{stdio:'ignore'})}catch(e){hasFfmpeg=false}
const ext=hasFfmpeg?'mp3':'wav';
const adir=path.join(root,'audio');fs.mkdirSync(adir,{recursive:true});
const mfPath=path.join(adir,'manifest.json');
const old=fs.existsSync(mfPath)?JSON.parse(fs.readFileSync(mfPath,'utf8')):{};
const mf={},jobs=[];
LESSONS.forEach(l=>{
  const d=l.op==='+'?addSteps(l.ex[0],l.ex[1]):subSteps(l.ex[0],l.ex[1]);
  d.steps.forEach((st,k)=>sentences(st.text).forEach((txt,i)=>{
    const key=`${l.id}_${k}_${i}`;mf[key]=txt;
    const exists=['mp3','wav'].some(e=>fs.existsSync(path.join(adir,key+'.'+e)));
    if(old[key]!==txt||!exists)jobs.push([key,txt]);
  }));
});
(async()=>{
  const N=jobs.length;let n=0;console.log('作る文の数:',N,'（形式:'+ext+'）');
  const work=async()=>{while(jobs.length){
    const [key,txt]=jobs.shift();
    const q=await (await fetch(`${API}/audio_query?speaker=${SPK}&text=${encodeURIComponent(txt)}`,{method:'POST'})).json();
    q.speedScale=1.0;q.prePhonemeLength=0.05;q.postPhonemeLength=0.1;
    const w=Buffer.from(await (await fetch(`${API}/synthesis?speaker=${SPK}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q)})).arrayBuffer());
    for(const e of ['mp3','wav']){const p=path.join(adir,key+'.'+e);if(fs.existsSync(p))fs.unlinkSync(p)}
    if(hasFfmpeg){
      const tmp=path.join(require('os').tmpdir(),`vv_${process.pid}_${key}.wav`);fs.writeFileSync(tmp,w);
      execFileSync('ffmpeg',['-y','-loglevel','error','-i',tmp,'-ac','1','-ar','24000','-b:a','40k',path.join(adir,key+'.mp3')]);fs.unlinkSync(tmp);
    }else fs.writeFileSync(path.join(adir,key+'.wav'),w);
    if(++n%10===0)console.log(n,'/',N);
  }};
  try{await Promise.all([work(),work(),work()]);}
  catch(e){console.error('VOICEVOX に接続できません。VOICEVOXエンジンを起動してから、もう一度実行してください。');process.exit(1);}
  for(const f of fs.readdirSync(adir)){const m=f.match(/^(.+)\.(mp3|wav)$/);if(m&&!mf[m[1]])fs.unlinkSync(path.join(adir,f));}
  fs.writeFileSync(mfPath,JSON.stringify(mf));console.log('できました:',Object.keys(mf).length,'文');
})();
