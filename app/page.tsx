"use client";

import { useMemo, useState } from "react";

type Resource = "food" | "people" | "hope";
type Stats = Record<Resource, number>;
type Choice = {
  text: string;
  note: string;
  delta: Partial<Stats>;
  stance: "submit" | "kind" | "resist";
  flag?: "helpedChild" | "shelteredFugitive";
};
type Question = {
  eyebrow: string;
  title: string;
  body: string;
  choices: Choice[];
};

const resourceMeta: Record<Resource, { label: string; unit: string }> = {
  food: { label: "粮食", unit: "斗" },
  people: { label: "人数", unit: "口" },
  hope: { label: "幸福", unit: "点" },
};

const questions: Question[] = [
  {
    eyebrow: "腊月 · 初二",
    title: "里正来借秤",
    body: "新税比去年多了两成。里正说只是借你家的秤，称完便走；他的两个差役却已经坐上了炕。",
    choices: [
      { text: "把秤擦干净，再添一碗热酒", note: "少一顿口粮，换一夜安稳", delta: { food: -2 }, stance: "submit" },
      { text: "说秤砣丢了，让一家人出去躲风头", note: "有人可能回不来", delta: { people: -1 }, stance: "resist" },
      { text: "当面问清这多出的两成去了哪里", note: "这句话会让全家睡不着", delta: { hope: -2 }, stance: "resist" },
    ],
  },
  {
    eyebrow: "腊月 · 初七",
    title: "墙那边没有哭声了",
    body: "邻居家的孩子已经两天没出门。你隔墙听见他娘说：锅里只有雪，孩子刚才也不喊饿了。",
    choices: [
      { text: "自家的米缸也见底，装作没听见", note: "守住口粮，心里少了一块东西", delta: { hope: -2 }, stance: "submit" },
      { text: "送去三升米，再把孩子接来烤火", note: "米缸会立刻浅下去", delta: { food: -4 }, stance: "kind", flag: "helpedChild" },
      { text: "砸开官仓，今晚谁也不能饿死", note: "一定会有人被抓走", delta: { people: -2 }, stance: "resist", flag: "helpedChild" },
    ],
  },
  {
    eyebrow: "腊月 · 十一",
    title: "一张新的告示",
    body: "县里说今年没有灾，只是刁民囤粮。每户须在门上画一个圆，表示感念太平。",
    choices: [
      { text: "画得圆些，再补一句“皇恩浩荡”", note: "孩子问你为什么要撒谎", delta: { hope: -1 }, stance: "submit" },
      { text: "不画，夜里轮流守门", note: "守夜的人吃得更多", delta: { food: -2 }, stance: "resist" },
      { text: "把告示抄下来，挨户问谁家还有余粮", note: "跑腿的人容易被盯上", delta: { people: -1 }, stance: "kind" },
    ],
  },
  {
    eyebrow: "腊月 · 十六",
    title: "先生少算了一户",
    body: "账房把你家的欠税划掉，却把数目添到了村西寡妇名下。他冲你眨眼：懂事的人才活得久。",
    choices: [
      { text: "低头按手印，回家关门", note: "平安是有价钱的", delta: { hope: -2 }, stance: "submit" },
      { text: "卖掉耕牛，替她补上", note: "春天将没有余粮", delta: { food: -3 }, stance: "kind" },
      { text: "抢过账册，当众念出每一笔假账", note: "差役开始拖人", delta: { people: -1 }, stance: "resist" },
    ],
  },
  {
    eyebrow: "腊月 · 二十",
    title: "柴房里的人",
    body: "一个被朝廷通缉的人倒在你门前。他说自己烧了催税的册子，只求藏过今晚。窝藏者，按律全家同罪。",
    choices: [
      { text: "给一碗水，然后指明去县城的路", note: "你知道差役就在路口", delta: { hope: -2 }, stance: "submit" },
      { text: "藏进柴房，把全家的命押在门闩上", note: "少一个人守田，危险留在家中", delta: { people: -1 }, stance: "kind", flag: "shelteredFugitive" },
      { text: "解开他的绳，连夜去烧剩下的账册", note: "带足干粮，便没有回头路", delta: { food: -4 }, stance: "resist", flag: "shelteredFugitive" },
    ],
  },
  {
    eyebrow: "腊月 · 廿三",
    title: "雪里的脚印",
    body: "差役沿着脚印搜到村口。里正让每家交出一个“可疑的人”，否则就挨户断粮。",
    choices: [
      { text: "报一个外乡人的名字", note: "你家能领到一小袋陈米", delta: { hope: -3, food: 1 }, stance: "submit" },
      { text: "把脚印踩乱，替大家多拖一刻", note: "踩雪的人病倒了", delta: { people: -1 }, stance: "kind" },
      { text: "敲响破锣，把所有人叫到村口", note: "人多了，粮耗得更快", delta: { food: -2 }, stance: "resist" },
    ],
  },
  {
    eyebrow: "除夕",
    title: "太平宴",
    body: "县令要在除夕办太平宴。每户交最后一把米，便可领一张写着“安居乐业”的红纸。",
    choices: [
      { text: "交米，红纸贴在最显眼处", note: "至少门外看起来像太平", delta: { food: -3 }, stance: "submit" },
      { text: "把米煮成一锅粥，先给最饿的人", note: "分粥的人要站到最后", delta: { people: -1 }, stance: "kind" },
      { text: "撕下告示，告诉所有人不必再交", note: "恐惧会在今夜达到顶点", delta: { hope: -3 }, stance: "resist" },
    ],
  },
];

const collectiveQuestions: Question[] = [
  {
    eyebrow: "另一种正月 · 初一",
    title: "门外站着二十七个人",
    body: "他们不是来讨粮的。有人带锅，有人带种子，有人认得山路。昨夜藏在柴房的人说：先把各家的门打开。",
    choices: [
      { text: "合灶：让每一粒米都进同一口锅", note: "交出私粮，换来统一配给", delta: { food: -2, hope: 3 }, stance: "kind" },
      { text: "分组守夜：没有一家单独挨打", note: "抽出人手，换来更多同伴", delta: { people: -1, hope: 4 }, stance: "resist" },
    ],
  },
  {
    eyebrow: "正月 · 初三",
    title: "官仓的钥匙",
    body: "铁匠、账房和更夫同时把钥匙放在桌上。原来许多人早就在等别人先开口。",
    choices: [
      { text: "开仓，按人口发粮", note: "无人哄抢，只是每家多了一盏灯", delta: { food: 6, hope: 2 }, stance: "kind" },
      { text: "留下账本，让所有人都能查", note: "要派人守住这份公开", delta: { people: -1, food: 5 }, stance: "resist" },
    ],
  },
  {
    eyebrow: "正月 · 初七",
    title: "县城方向的烟",
    body: "没有援军来。三十六个村同时敲锣，声音沿冻河传得很远。",
    choices: [
      { text: "送出种子，也送出方头村的办法", note: "春种少一点，明年会多很多", delta: { food: -3, hope: 5 }, stance: "kind" },
      { text: "把路障拆掉，迎接逃来的人", note: "口粮更紧，但村子更大", delta: { food: -2, people: 4 }, stance: "resist" },
    ],
  },
];

const sacrificeChoices: Choice[] = [
  { text: "接过那块肉，别让他的心意白费", note: "粮食与人数增加，但有些东西回不来了", delta: { food: 6, people: 2, hope: -4 }, stance: "submit" },
  { text: "按住他的刀，劝他把命留下", note: "他带来藏起的谷种，也终于哭出来", delta: { food: 3, hope: 4 }, stance: "kind" },
  { text: "拿出通缉令背面的暗号：搬来，与我们一并住", note: "户册上少掉几个人，锅边却多了位置", delta: { food: -3, people: -2, hope: 6 }, stance: "resist" },
];

const tileSeed = [
  { name: "村心", kind: "home", detail: "方头村所有人都指望你。" },
  { name: "冻田", kind: "field", detail: "土硬得像一块旧铁。" },
  { name: "空屋", kind: "ruin", detail: "门轴还在风里响。" },
  { name: "河滩", kind: "water", detail: "冰下有水，也有去路。" },
  { name: "荒坡", kind: "wild", detail: "能种树，也能藏人。" },
  { name: "旧祠", kind: "shrine", detail: "牌位很多，活人很少。" },
  { name: "官道", kind: "road", detail: "每一道车辙都通向县城。" },
  { name: "西田", kind: "field", detail: "邻居的孩子曾在这里捡穗。" },
  { name: "土窑", kind: "ruin", detail: "火灭了，窑还完整。" },
];

function statTone(delta: Partial<Stats>) {
  if ((delta.food ?? 0) < 0) return "food";
  if ((delta.people ?? 0) < 0) return "people";
  if ((delta.hope ?? 0) < 0) return "hope";
  return "gain";
}

function Delta({ delta }: { delta: Partial<Stats> }) {
  return (
    <span className="delta-list">
      {(Object.keys(resourceMeta) as Resource[]).map((key) => {
        const value = delta[key];
        if (!value) return null;
        return (
          <span className={`delta delta-${key} ${value > 0 ? "positive" : ""}`} key={key}>
            {resourceMeta[key].label} {value > 0 ? "+" : ""}{value}
          </span>
        );
      })}
    </span>
  );
}

export default function Home() {
  const [screen, setScreen] = useState<"intro" | "test" | "sacrifice" | "ending" | "village">("intro");
  const [phase, setPhase] = useState<"ordinary" | "collective">("ordinary");
  const [index, setIndex] = useState(0);
  const [stats, setStats] = useState<Stats>({ food: 18, people: 7, hope: 12 });
  const [flags, setFlags] = useState({ helpedChild: false, shelteredFugitive: false });
  const [scores, setScores] = useState({ submit: 0, kind: 0, resist: 0 });
  const [log, setLog] = useState<string[]>([]);
  const [ending, setEnding] = useState<"obedient" | "solidarity" | "collapse" | "returned">("obedient");
  const [tiles, setTiles] = useState(tileSeed);
  const [selectedTile, setSelectedTile] = useState(0);
  const [turn, setTurn] = useState(1);
  const [villageNote, setVillageNote] = useState("先看清每一块地。你不是在修一间屋，是在决定许多人怎么活。");

  const activeQuestions = phase === "ordinary" ? questions : collectiveQuestions;
  const question = activeQuestions[index];
  const progress = ((index + (phase === "collective" ? questions.length : 0)) / (questions.length + collectiveQuestions.length)) * 100;

  const restart = () => {
    setScreen("intro");
    setPhase("ordinary");
    setIndex(0);
    setStats({ food: 18, people: 7, hope: 12 });
    setFlags({ helpedChild: false, shelteredFugitive: false });
    setScores({ submit: 0, kind: 0, resist: 0 });
    setLog([]);
    setEnding("obedient");
    setTiles(tileSeed);
    setSelectedTile(0);
    setTurn(1);
  };

  const applyStats = (delta: Partial<Stats>) => {
    const next = { ...stats };
    (Object.keys(delta) as Resource[]).forEach((key) => {
      next[key] = Math.max(0, next[key] + (delta[key] ?? 0));
    });
    setStats(next);
    return next;
  };

  const choose = (choice: Choice) => {
    const nextStats = applyStats(choice.delta);
    const nextFlags = { ...flags };
    if (choice.flag) nextFlags[choice.flag] = true;
    setFlags(nextFlags);
    const nextScores = { ...scores, [choice.stance]: scores[choice.stance] + 1 };
    setScores(nextScores);
    setLog((old) => [...old.slice(-4), choice.text]);

    if (Object.values(nextStats).some((value) => value <= 0)) {
      setEnding("collapse");
      setScreen("ending");
      return;
    }

    if (phase === "ordinary" && index === questions.length - 1) {
      const paidEveryPrice = nextScores.resist >= 5 && nextFlags.helpedChild && nextFlags.shelteredFugitive;
      const openedBothDoors = nextFlags.helpedChild && nextFlags.shelteredFugitive;
      if (paidEveryPrice) {
        setScreen("sacrifice");
      } else if (openedBothDoors) {
        setPhase("collective");
        setIndex(0);
      } else {
        setEnding("obedient");
        setScreen("ending");
      }
      return;
    }

    if (phase === "collective" && index === collectiveQuestions.length - 1) {
      setEnding("solidarity");
      setScreen("ending");
      return;
    }
    setIndex(index + 1);
  };

  const chooseSacrifice = (choice: Choice, choiceIndex: number) => {
    applyStats(choice.delta);
    if (choiceIndex === 0) {
      setEnding("returned");
      setScreen("ending");
    } else if (choiceIndex === 2 && flags.shelteredFugitive) {
      setScreen("village");
    } else {
      setEnding("solidarity");
      setScreen("ending");
    }
  };

  const buildActions = useMemo(() => [
    { label: "开一座公仓", cost: { food: -3, people: -1 }, gain: { food: 5 }, result: "公仓开门。粮食第一次不再藏在谁家的床底。" },
    { label: "接纳流民", cost: { food: -4 }, gain: { people: 3, hope: 1 }, result: "新来的木匠修好了门，寡妇领来了会看病的人。" },
    { label: "办一间夜学", cost: { food: -2, people: -1 }, gain: { hope: 4 }, result: "孩子认得了账本上的字，大人也开始问每一笔粮去了哪里。" },
    { label: "修河与暗渠", cost: { people: -2, hope: -1 }, gain: { food: 6 }, result: "冰水被引进田里。春天终于不是一句空话。" },
  ], []);

  const develop = (actionIndex: number) => {
    const action = buildActions[actionIndex];
    const canPay = (Object.keys(action.cost) as Resource[]).every((key) => stats[key] + (action.cost[key] ?? 0) > 0);
    if (!canPay) {
      setVillageNote("这一步会让村子当场垮掉。先换一种办法。");
      return;
    }
    const delta: Partial<Stats> = {};
    (Object.keys(resourceMeta) as Resource[]).forEach((key) => {
      delta[key] = (action.cost[key] ?? 0) + (action.gain[key] ?? 0);
    });
    applyStats(delta);
    setTiles((old) => old.map((tile, i) => i === selectedTile ? { ...tile, detail: action.result, kind: ["store", "home", "school", "water"][actionIndex] } : tile));
    setVillageNote(action.result);
    setTurn((old) => old + 1);
  };

  return (
    <main className="game-shell">
      <header className="topbar">
        <div className="brand">
          <span className="seal">方</span>
          <div><strong>方头村</strong><small>一场关于选择的严冬</small></div>
        </div>
        {screen !== "intro" && (
          <div className="stats" aria-label="当前资源">
            {(Object.keys(resourceMeta) as Resource[]).map((key) => (
              <div className={`stat stat-${key}`} key={key}>
                <span>{resourceMeta[key].label}</span>
                <strong>{stats[key]}</strong>
                <small>{resourceMeta[key].unit}</small>
              </div>
            ))}
          </div>
        )}
      </header>

      {screen === "intro" && (
        <section className="intro panel">
          <p className="kicker">大寒将至，县里说今年仍是太平年。</p>
          <h1>活下去，<br /><em>要付什么代价？</em></h1>
          <p className="lead">你是方头村一户普通人。家里有十八斗粮、七口人，还有一点不太经用的幸福。每个回答都会带走某样东西。</p>
          <div className="legend">
            <span className="legend-food">绿色 · 消耗粮食</span>
            <span className="legend-people">红色 · 消耗人数</span>
            <span className="legend-hope">黄色 · 消耗幸福</span>
          </div>
          <button className="primary" onClick={() => setScreen("test")}>推开门，开始过冬 <span>→</span></button>
          <p className="fineprint">有些路不是由一次选择打开，而是由你反复成为怎样的人。</p>
        </section>
      )}

      {screen === "test" && question && (
        <section className="question-wrap">
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
          <div className="question-grid">
            <article className="story-card">
              <p className="eyebrow">{question.eyebrow}</p>
              <h2>{question.title}</h2>
              <p>{question.body}</p>
              <div className="winter-mark" aria-hidden="true">寒</div>
            </article>
            <div className="choices" aria-label="可选回答">
              {question.choices.map((choice, i) => (
                <button className={`choice choice-${statTone(choice.delta)}`} onClick={() => choose(choice)} key={choice.text}>
                  <span className="choice-index">0{i + 1}</span>
                  <span className="choice-copy"><strong>{choice.text}</strong><small>{choice.note}</small></span>
                  <Delta delta={choice.delta} />
                </button>
              ))}
              <p className="hint">选择一旦作出，不能回头。</p>
            </div>
          </div>
          <aside className="memory">
            <span>你记得自己做过的事</span>
            <p>{log.length ? log.join(" / ") : "雪会留下第一串脚印。"}</p>
          </aside>
        </section>
      )}

      {screen === "sacrifice" && (
        <section className="question-wrap sacrifice">
          <div className="question-grid">
            <article className="story-card">
              <p className="eyebrow">正月 · 无日</p>
              <h2>他把自己摆上了案板</h2>
              <p>你一直救济的邻居失去了最后一个家人。他在自家灶前割下自己的肉，想趁还活着，把“最后一点能吃的”送给你。你推门时，他正把刀再次按下去。</p>
              <div className="item-card"><span>道具</span><strong>通缉令背面的暗号</strong><small>“活人不是户册上的数。”</small></div>
            </article>
            <div className="choices">
              {sacrificeChoices.map((choice, i) => (
                <button className={`choice choice-${statTone(choice.delta)} ${i === 2 ? "secret-choice" : ""}`} onClick={() => chooseSacrifice(choice, i)} key={choice.text}>
                  <span className="choice-index">0{i + 1}</span>
                  <span className="choice-copy"><strong>{choice.text}</strong><small>{choice.note}</small></span>
                  <Delta delta={choice.delta} />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {screen === "ending" && (
        <section className={`ending panel ending-${ending}`}>
          <p className="kicker">{ending === "collapse" ? "严冬没有等你回答完" : "你的测试已经结束"}</p>
          {ending === "obedient" && <>
            <h1>称号：<em>顺民</em></h1>
            <p className="ending-copy">你很懂得什么该听见，什么该忘记；什么门该关上，什么头该低下。县里的档案会夸你“安分”，因为死人通常也很安分。</p>
            <blockquote>恭喜。你保住了一个最适合被统治的自己。</blockquote>
          </>}
          {ending === "solidarity" && <>
            <h1>称号：<em>众志成城</em></h1>
            <p className="ending-copy">问题忽然变简单了。不是因为冬天过去，而是每户的门都打开了。没有谁需要独自成为英雄，也没有谁必须独自饿死。</p>
            <blockquote>人们终于发现，县令只有一座衙门，他们却有三十六个村。</blockquote>
          </>}
          {ending === "collapse" && <>
            <h1>称号：<em>无米之炊</em></h1>
            <p className="ending-copy">一种资源归零时，剩下的道理都成了奢侈品。你并非选错了一道题，只是没有撑到看见题目是谁出的。</p>
          </>}
          {ending === "returned" && <>
            <h1>称号：<em>归顺者</em></h1>
            <p className="ending-copy">粮多了一点，户册上的人数也变得好看。你走了很远，最后仍把一个人当成了一块能分配的东西。</p>
            <blockquote>一号线一直没有消失。它只是在路的尽头等你回来。</blockquote>
          </>}
          <div className="final-stats">
            {(Object.keys(resourceMeta) as Resource[]).map((key) => <span key={key}>{resourceMeta[key].label}<strong>{stats[key]}</strong></span>)}
          </div>
          <button className="primary" onClick={restart}>再过一个冬天 <span>↻</span></button>
        </section>
      )}

      {screen === "village" && (
        <section className="village">
          <div className="village-heading">
            <div><p className="eyebrow">方头村 · 第 {turn} 回合</p><h1>所有人都指望你。</h1></div>
            <button className="text-button" onClick={restart}>结束本局</button>
          </div>
          <div className="village-layout">
            <div className="map" aria-label="方头村地图">
              {tiles.map((tile, i) => (
                <button key={`${tile.name}-${i}`} onClick={() => setSelectedTile(i)} className={`tile tile-${tile.kind} ${selectedTile === i ? "selected" : ""}`}>
                  <span className="tile-mark">{tile.kind === "field" ? "≋" : tile.kind === "water" ? "≈" : tile.kind === "road" ? "↗" : "■"}</span>
                  <strong>{tile.name}</strong>
                </button>
              ))}
            </div>
            <aside className="command">
              <p className="eyebrow">正在查看</p>
              <h2>{tiles[selectedTile].name}</h2>
              <p className="tile-detail">{tiles[selectedTile].detail}</p>
              <div className="action-list">
                {buildActions.map((action, i) => (
                  <button onClick={() => develop(i)} key={action.label}>
                    <strong>{action.label}</strong>
                    <Delta delta={action.cost} />
                  </button>
                ))}
              </div>
              <p className="village-note">{villageNote}</p>
            </aside>
          </div>
        </section>
      )}
      <footer><span>方头村志 · 冬卷</span><span>你看见的是数值，失去的是人。</span></footer>
    </main>
  );
}
