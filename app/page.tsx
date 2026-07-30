"use client";

import { useState } from "react";

type Resource = "food" | "people" | "hope";
type Stats = Record<Resource, number>;
type Stance = "submit" | "kind" | "resist";
type CharacterId = "tongrui" | "ouyang" | "doudou";
type Ability = "underworld" | "dogsHealed" | "fairyBeans";
type RouteFlag = "helpedChild" | "shelteredFugitive" | "shelteredGirl" | "shelteredNeighbor" | "motherGone";
type NextStep = "next" | "collective" | "sacrifice" | "obedient" | "solidarity" | "returned" | "collapse" | "hatchet" | "village" | "despot";

type Choice = {
  text: string;
  delta: Partial<Stats>;
  stance: Stance;
  outcome: string;
  flag?: RouteFlag;
  item?: string;
  requiresItem?: boolean;
  followup?: "neighbor";
  onlyCharacter?: CharacterId;
  requiresAbility?: Ability;
  grantsAbility?: Ability;
  moneyCost?: number;
  meatGain?: number;
  moneyGain?: number;
  peopleTarget?: string;
};

type Question = {
  cycle: string;
  eyebrow: string;
  title: string;
  body: string;
  choices: Choice[];
  onlyCharacter?: CharacterId;
  requiresFlag?: RouteFlag;
  blockedByFlag?: RouteFlag;
};

type PendingConsequence = {
  title: string;
  outcome: string;
  delta: Partial<Stats>;
  next: NextStep;
  illustration: number;
  item?: string;
  peopleEvent?: string;
  specialEvents?: SpecialEvent[];
  holdIndex?: boolean;
};

type SpecialEvent = {
  kind: "grain" | "song" | "collusion" | "solidarity";
  title: string;
  text: string;
  delta: Partial<Stats>;
};

type MemberStatus = "在家" | "死亡" | "失踪" | "被捕" | "重伤" | "离家";
type MemberRecord = {
  name: string;
  note: string;
  status: MemberStatus;
  statusNote: string;
};
type VillageResident = {
  name: string;
  role: string;
  status: "在村" | "负伤" | "阵亡";
};
type VillageResources = {
  wood: number;
  iron: number;
  farmland: number;
  defense: number;
};
type VillageActionId = "farm" | "wood" | "mine" | "drill" | "scout" | "attack";
type StrongholdState = "hidden" | "found" | "captured";

const resourceMeta: Record<Resource, { label: string; unit: string }> = {
  food: { label: "粮食", unit: "斗" },
  people: { label: "人数", unit: "口" },
  hope: { label: "幸福", unit: "点" },
};

const characters: Record<CharacterId, {
  name: string;
  role: string;
  portrait: string;
  description: string;
  story: string;
  abilityName: string;
  perk: string;
  initial: Stats;
  meat: number;
  money: number;
}> = {
  tongrui: {
    name: "童睿",
    role: "方家户主",
    portrait: "tong-rui-ancient.webp",
    description: "八口之家都在等他做决定。",
    story: "童睿从没当过英雄。他会藏粮、记人情，也会在每次敲门声里先数一遍家里还有几口人。灾年让他明白：有些决定错一次就够了——如果命肯再给一次机会。",
    abilityName: "命数回环",
    perk: "命数回环：资源耗尽时可以重生一次。",
    initial: { food: 16, people: 8, hope: 11 },
    meat: 0,
    money: 0,
  },
  ouyang: {
    name: "欧阳承平",
    role: "方头村猎户",
    portrait: "ouyang-chengping.webp",
    description: "六口人，两只猎犬，靠山吃山。",
    story: "欧阳承平在北山长大，认得雪地里每一种脚印。灾年封山后，他把最后十块肉挂在梁上，也把两只猎犬当成家人。别人害怕山林，他害怕的是有一天再也没有人敢进山。",
    abilityName: "猎户家底",
    perk: "猎户家底：自带十块肉，肉会优先代替粮食消耗。",
    initial: { food: 11, people: 6, hope: 12 },
    meat: 10,
    money: 0,
  },
  doudou: {
    name: "袁豆豆",
    role: "逃荒来的账房女",
    portrait: "yuan-doudou.webp",
    description: "她知道钱在太平年和灾年分别值什么。",
    story: "袁豆豆曾替县城粮铺记账，亲眼看着同一斗米在七天里换了七个价钱。逃到方头村后，她袖中只剩几枚钱，却仍相信账目能让散乱的人活得更久。山里的符水，则会让她重新理解什么才算财富。",
    abilityName: "碎银傍身",
    perk: "碎银傍身：可以花钱向里正换粮。",
    initial: { food: 12, people: 7, hope: 13 },
    meat: 0,
    money: 8,
  },
};

const questions: Question[] = [
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 初二",
    title: "里正奉命征粮",
    body: "里正把盖着县衙红印的征粮令摊在桌上：朝廷有命，冬粮再加两成，今日称走。两个差役已经堵住门，秤钩挂在你家粮袋上。",
    choices: [
      { text: "照令打开明仓，请他们过秤", delta: { food: -2 }, stance: "submit", outcome: "里正专挑最沉的粮袋称走，临走还用刀背敲了敲土墙。他夸你懂朝廷规矩。孩子盯着空出来的墙角，没有问晚饭。" },
      { text: "只认明仓，咬死家里再没有粮", delta: { hope: -2 }, stance: "resist", outcome: "差役翻遍灶台和床底，刀尖几次贴着藏暗粮的夹墙划过。人走以后，全家仍不敢说话，仿佛墙里的粮会自己发出声音。" },
      { text: "当面问清朝廷的命令为何年年加码", delta: { people: -1, hope: -3 }, stance: "resist", outcome: "里正没有回答，只笑着走了。夜里门外一直有脚步声，全家抱着被子不敢睡。父亲惊厥过去，天亮时身体已经凉了；慌乱中，灶上的粥也烧干了。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 初三",
    title: "我是不是要当这乱世的狗",
    body: "村里的地痞堵在后巷。他们说童睿有脑子、有家底，只要肯替官府做脏事，往后便能吃别人不敢吃的肉。",
    onlyCharacter: "tongrui",
    choices: [
      { text: "把门关上：人活着不能只剩一张嘴", delta: { hope: 1 }, stance: "kind", outcome: "地痞在门外笑了很久，最后骂你是个饿死也要端着的人。童睿没有回嘴，只把门闩插得更紧。" },
      { text: "我有能力吃肉，我不该忍辱负重", delta: { food: 10, people: 5, hope: 20 }, stance: "resist", grantsAbility: "underworld", outcome: "五个地痞带着棍棒住进院里，叫童睿一声“大哥”。粮仓突然满了，屋里也热闹起来；可每一双新筷子，都指向村里更穷的人家。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 初五",
    title: "墙那边的孩子",
    body: "邻居敲门借米。他说只借一顿，等开春一定还。身后的孩子已经没有力气哭。",
    choices: [
      { text: "自家的米缸也见底，关上门", delta: { hope: -2 }, stance: "submit", outcome: "门外的影子停了很久才离开。晚上你听见隔墙有人把空碗摔碎，又一片片捡了起来。" },
      { text: "送去三升米，把孩子接来烤火", delta: { food: -2 }, stance: "kind", flag: "helpedChild", outcome: "孩子吃得太急，把第一口粥全吐了出来。母亲替他擦干净，又盛了半碗。你家的米缸一眼就能看见底。" },
      { text: "带邻居去截下官仓的运粮车", delta: { people: -1, food: 2 }, stance: "resist", flag: "helpedChild", outcome: "你们抢回两袋粮，却有人倒在车轮下面。粮刚分完，县城方向就亮起了搜捕的火把。" },
      { text: "命令地痞踹开穷户的门，把粮搬回来", delta: { food: 5, people: 1, hope: 2 }, stance: "submit", requiresAbility: "underworld", outcome: "地痞从比你家更空的米缸里刮出最后一把糠，还押来一个不敢回家的年轻人。童睿吃上热粥，却第一次发现棍棒也需要天天喂饱。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 初八",
    title: "母亲咳了一整夜",
    body: "母亲说山阴还有冻不死的草药。她一个人去，家里就能少分一碗饭，也许还能带药回来。",
    choices: [
      { text: "给她裹上旧棉袄，让她天亮就走", delta: { people: -1 }, stance: "submit", flag: "motherGone", peopleTarget: "妈妈", outcome: "雪到午后便封了山。母亲没有回来。那件旧棉袄后来挂在山口的枯枝上，袖子朝着村子的方向。" },
      { text: "把门闩插上，不许她出去", delta: { food: -1 }, stance: "kind", outcome: "母亲在炕上咳得更重，却还在。你把自己那碗粥推给她，假装已经吃过。" },
      { text: "陪她进山，摸黑也要把药找到", delta: { people: -1, hope: 1 }, stance: "resist", peopleTarget: "堂哥", outcome: "你们找到一小把苦根。回程时堂弟跌进雪沟，直到第二天才被人拖回来。他没能醒，母亲的咳嗽却轻了一些。" },
    ],
  },
  {
    cycle: "第一轮 · 猎犬还在叫",
    eyebrow: "腊月 · 初九",
    title: "两只猎犬一同病了",
    body: "黑耳和黄尾趴在灶边发抖。村里人说灾年不该拿粮救狗，可欧阳承平知道，猎犬活着，雪山里就不只有死人。",
    onlyCharacter: "ouyang",
    choices: [
      { text: "省下药和粮，让它们自己熬", delta: { hope: -1 }, stance: "submit", outcome: "黄尾没熬过夜。黑耳活了下来，却再也不肯离开空狗窝。" },
      { text: "拿肉汤和草药救治两只猎犬", delta: { food: -2, hope: 1 }, stance: "kind", grantsAbility: "dogsHealed", outcome: "两只狗轮流吐了一夜，天亮后终于能站起来。黑耳把鼻子贴在门缝上，已经重新闻见雪里的活物。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 十一",
    title: "她要卖掉女儿",
    body: "村西的女人牵来小女儿，说换两斗粮就行。说话时，她一直越过你看屋里的孩子，像在估量什么。",
    choices: [
      { text: "这不是我家的事，让她们走", delta: { hope: -2 }, stance: "submit", outcome: "女人点点头，临走时又回头看了你家孩子一眼。那目光不像在求人，更像在记一条路。" },
      { text: "不买人，只给她们一袋粮", delta: { food: -3 }, stance: "kind", outcome: "女人接过粮，却没有道谢。小女孩偷偷把一颗石子放在你门槛上，说这样她还能找到这里。" },
      { text: "让母女都住进来，锅里一起分", delta: { food: -3, hope: -1 }, stance: "resist", flag: "shelteredGirl", outcome: "屋里多铺了一张草席。夜里女人醒了三次，每次都盯着灶台，也盯着你的孩子。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 十四",
    title: "井绳突然断了",
    body: "全村只剩东井还有水。井绳断在最冷的一夜，里正说谁家出人下井，谁家就先打水。",
    choices: [
      { text: "让家里最瘦的人下去接绳", delta: { people: -1 }, stance: "submit", outcome: "绳接上了，人却没上来。井水从此有一点铁锈味，大家都说是井壁的缘故。" },
      { text: "拆门板做绞盘，轮流取水", delta: { food: -1 }, stance: "kind", outcome: "门板没了，寒风整夜灌进屋。井水总算每家都分到一点，没有人说是谁先喝。" },
      { text: "封井，逼里正交出他家的水缸", delta: { hope: -3 }, stance: "resist", outcome: "里正交了水，第二天告示上却多了三个“带头闹事”的名字。第一个就是你。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 十五",
    title: "冻河上卡住一条粮船",
    body: "押船的官差去村里找人凿冰，只留一个老卒守着。船舱里全是本县交上去、准备运走的冬粮。",
    choices: [
      { text: "帮官差凿开冰，让粮船尽快离村", delta: { people: -1 }, stance: "submit", outcome: "冰开时有人掉进河里。粮船顺水而去，老卒说会替方头村记下一笔功劳。" },
      { text: "趁夜在船底凿洞，让粮袋漂回岸边", delta: { food: 4 }, stance: "resist", outcome: "几十袋粮泡了水，却仍能煮粥。第二天官差封了河，村里第一次有人吃饱，也第一次有人被列进死罪名单。" },
      { text: "让猎犬沿河追野兔，不碰官粮", delta: { food: 4, hope: 2 }, stance: "kind", onlyCharacter: "ouyang", requiresAbility: "dogsHealed", meatGain: 3, outcome: "黑耳和黄尾追出三只雪兔。欧阳承平没有碰官船，猎犬却替六口人找回了久违的肉味。" },
    ],
  },
  {
    cycle: "第一轮 · 人都还在",
    eyebrow: "腊月 · 十六",
    title: "里正说银子仍然值钱",
    body: "里正私下留了一袋细粮，只同还相信银子的人做买卖。灾民围在门外，他先看见了袁豆豆袖里的钱。",
    onlyCharacter: "doudou",
    choices: [
      { text: "花两枚钱换回五斗粮", delta: { food: 5 }, stance: "submit", moneyCost: 2, outcome: "银钱落进里正袖里，细粮进了袁豆豆的袋子。门外的人看着这场买卖，终于明白规矩只替还有钱的人开门。" },
      { text: "不买，让他留着银子和骂名", delta: { hope: 1 }, stance: "resist", outcome: "袁豆豆把钱重新缝进袖口。里正笑她不懂行情，门外却有人第一次朝她点头。" },
    ],
  },
  {
    cycle: "第二轮 · 门越敲越响",
    eyebrow: "腊月 · 十七",
    title: "里正这次不借了",
    body: "他带着绳索进门，直接说：每户再交一袋粮。交不出的，拿人抵。",
    choices: [
      { text: "拆开藏粮的墙，把最好的交出去", delta: { food: -2 }, stance: "submit", outcome: "里正用刀背敲了敲墙，确认没有夹层才走。你听见他在院外说：这家还能再挤一次。" },
      { text: "拖到天黑，谎称粮在亲戚家", delta: { hope: -2 }, stance: "kind", outcome: "差役坐在门口等了一天。孩子连咳嗽都用被子捂住。天黑后他们拿走口粮，也记下了你的名字。" },
      { text: "关门落闩，谁也不交", delta: { people: -1 }, stance: "resist", outcome: "门撑了半刻钟。混乱里有人被拖走，剩下的人一夜没敢点灯。墙上留下许多刀砍的白印。" },
    ],
  },
  {
    cycle: "第二轮 · 门越敲越响",
    eyebrow: "腊月 · 十九",
    title: "邻居又来借米",
    body: "这次他没有带孩子，只说孩子睡着了。他手里的空碗洗得很干净。",
    choices: [
      { text: "告诉他，上次借的还没有还", delta: { hope: -2 }, stance: "submit", outcome: "邻居把碗藏进怀里，说自己只是走错了门。隔墙那边从此再也没有孩子的声音。" },
      { text: "把最后一把细粮倒进他的碗", delta: { food: -2 }, stance: "kind", flag: "helpedChild", outcome: "邻居看着那把米，忽然蹲下哭了。他说孩子昨天就不在了，可自己还是习惯来替他讨饭。" },
      { text: "敲锣叫来全巷，把剩粮放在一处", delta: { food: -2, people: -1, hope: 1 }, stance: "resist", flag: "helpedChild", outcome: "有人藏粮被发现，也有人第一次承认家里已经断炊。分粮时一个老人悄悄倒下，锣声却传到了下一条巷子。" },
      { text: "让地痞去下一条巷子，把能吃的都带回来", delta: { food: 5, people: 1, hope: 2 }, stance: "submit", requiresAbility: "underworld", outcome: "棍棒比空碗更快。地痞押回一个无处可去的人，也带回几袋掺沙的粮。院里有人欢呼，隔墙却开始有人磨刀。" },
    ],
  },
  {
    cycle: "第二轮 · 山里有神仙",
    eyebrow: "腊月 · 二十",
    title: "老神仙递来一碗符水",
    body: "袁豆豆在山路上遇见一个白胡子老人。他说这碗符水喝下去可能会死，也可能从此不再挨饿。",
    onlyCharacter: "doudou",
    choices: [
      { text: "不拿命赌一碗来历不明的水", delta: { hope: -1 }, stance: "submit", outcome: "老人端着碗走进雪雾。袁豆豆后来才闻到，那所谓符水其实只是白粥的香气。" },
      { text: "喝下符水，死也做个饱死鬼", delta: { food: 3, hope: 3 }, stance: "resist", grantsAbility: "fairyBeans", outcome: "符水入口，分明是一碗温热白粥。老人又给她一碗豆子，让她夜里放在门外。第二天，碗里果然又有白粥和能吃的豆子。" },
    ],
  },
  {
    cycle: "第二轮 · 门越敲越响",
    eyebrow: "腊月 · 廿一",
    title: "母亲又提起那座山",
    body: "咳嗽已经带血。母亲说，上次没走成，这次再不去就只会白白吃掉大家的粮。",
    blockedByFlag: "motherGone",
    choices: [
      { text: "这次不再拦她", delta: { people: -1 }, stance: "submit", flag: "motherGone", peopleTarget: "妈妈", outcome: "她走得很轻，像怕吵醒谁。你在枕边发现她省下的半块饼，硬得像一块石头。" },
      { text: "烧掉她的草鞋，让她无路可走", delta: { hope: -2 }, stance: "kind", outcome: "屋里多了一点火，却没人觉得暖。母亲看着自己的脚，很久没有再说话。" },
      { text: "全家轮流背她，去山里找药", delta: { people: -1, hope: 1 }, stance: "resist", peopleTarget: "堂哥", outcome: "药找到了，背她的人却冻伤了一双腿。这个冬天，他再不能出门干活；母亲被平安背回了家。" },
      { text: "把神仙豆和空碗放在门外", delta: { food: 4, hope: 2 }, stance: "kind", requiresAbility: "fairyBeans", outcome: "天亮时碗里盛着白粥，豆子也重新满了。母亲喝下半碗，咳嗽第一次没有带血；袁豆豆开始相信，有些神仙只是比别人多留了一口饭。" },
    ],
  },
  {
    cycle: "第二轮 · 门越敲越响",
    eyebrow: "腊月 · 廿三",
    title: "棺材匠来量门",
    body: "棺材匠说今年木料紧，早定尺寸能便宜些。他不收钱，只想知道你家谁最可能先用。",
    choices: [
      { text: "让他给老人量，免得以后措手不及", delta: { hope: -3 }, stance: "submit", outcome: "尺子贴上母亲肩膀时，她停止了咳嗽。当天夜里，她把自己的口粮推回锅边。" },
      { text: "拿粮换木料，把棺材先做成柴", delta: { food: -2, hope: 1 }, stance: "kind", outcome: "木板在灶里烧了半夜。第二天棺材匠死在路边，怀里还抱着那把尺。" },
      { text: "把尺折断，叫他去量县衙的大门", delta: { people: -1 }, stance: "resist", outcome: "棺材匠笑了一声。三天后他被吊在村口，胸前挂着半截断尺。" },
    ],
  },
  {
    cycle: "第二轮 · 门越敲越响",
    eyebrow: "腊月 · 廿五",
    title: "祠堂只剩最后一捆柴",
    body: "族老说这捆柴要留着守祖宗牌位。祠堂外却躺着三个冻僵的外乡人，其中一个还在喘气。",
    choices: [
      { text: "祖宗的火不能断，把祠堂门关上", delta: { hope: -2 }, stance: "submit", outcome: "香火整夜没灭。清晨开门时，台阶上只剩三个被雪盖住的人形。" },
      { text: "拆下供桌生火，先把活人救醒", delta: { food: -1, people: 2 }, stance: "kind", outcome: "供桌烧得很旺，两个人醒了过来。他们不会认方家的祖宗，却会劈柴、补墙，也记得是谁开了门。" },
      { text: "让地痞占下祠堂，向每个烤火的人收粮", delta: { food: 4, hope: 2 }, stance: "submit", requiresAbility: "underworld", outcome: "祠堂成了童睿的地盘。火边的人交出最后一点粮，地痞笑着数袋子；祖宗牌位被烟熏黑，没人敢抬头。" },
    ],
  },
  {
    cycle: "第二轮 · 门越敲越响",
    eyebrow: "腊月 · 廿六",
    title: "柴房外的通缉犯",
    body: "一个被朝廷通缉的人倒在门前。他烧过催税的册子，只求藏一夜。窝藏者，全家同罪。",
    choices: [
      { text: "给一碗水，然后指明去县城的路", delta: { hope: -2 }, stance: "submit", outcome: "他听懂了你的意思，把水慢慢喝完。天亮后，县城门口多挂了一颗头。" },
      { text: "藏进柴房，把全家的命押在门闩上", delta: { food: -1, people: -1 }, stance: "kind", flag: "shelteredFugitive", item: "通缉令背面的暗号", outcome: "差役搜到灶间时，柴房里一点声音也没有。搜查结束后，他从通缉令背面抄下一句暗号交给你：活人不是户册上的数。" },
      { text: "解开他的绳，连夜去烧剩下的账册", delta: { hope: -3 }, stance: "resist", flag: "shelteredFugitive", item: "通缉令背面的暗号", outcome: "火从账房烧到税册库。你们踩着结冰的河回来时，身后已经响起追兵的马蹄。他把暗号塞进你手里，说它能让一些门打开。" },
    ],
  },
  {
    cycle: "第三轮 · 有人没有再来",
    eyebrow: "腊月 · 廿七",
    title: "今天里正没来",
    body: "按惯例，他该来收最后一遍粮。你等到天黑，院外只有雪。你忽然想不起上次在村里见到他是什么时候。",
    choices: [
      { text: "门照旧开着，继续等", delta: { hope: -2 }, stance: "submit", outcome: "没人来反而更可怕。每一阵风都像脚步。你们整夜坐在门边，直到灯油耗尽。" },
      { text: "派人去里正家看看", delta: { food: -1, people: -1 }, stance: "kind", outcome: "里正家门大开，粮袋全空了，地上却没有拖拽的痕迹。去查看的人回来后一直说，屋里有肉腥味。" },
      { text: "趁无人看守，打开他家的粮窖", delta: { people: -1, hope: -2, food: 5 }, stance: "resist", outcome: "粮窖下面还有一层暗室，里面不是粮。你把门重新盖上，只带走能吃的东西；一个同伴从此不肯再碰肉。" },
    ],
  },
  {
    cycle: "第三轮 · 有人没有再来",
    eyebrow: "腊月 · 廿八",
    title: "邻居送来一块肉",
    body: "那个曾为孩子来讨饭的邻居，忽然送来一块肉报恩。他说是在山里发现的，已经切好，没有皮，也没有骨头。你看着他凹下去的脸，觉得他比你家更需要这一口。",
    choices: [
      { text: "收下这份报恩，不再追问肉的来处", delta: { food: 2, hope: -2 }, stance: "submit", outcome: "锅里第一次有了油星。童睿没有再问，邻居也没有回家。夜深以后，隔墙传来一下又一下迟缓的磨刀声。" },
      { text: "他也不容易，把肉给他送回去", delta: { food: -1, hope: -1 }, stance: "kind", followup: "neighbor", outcome: "童睿端着肉推开邻居家的门。屋里没有孩子，只有一只空碗。邻居正坐在案板边，刀口抵着自己的大腿；所谓山里的肉，原来一直长在他身上。" },
      { text: "叫上曾给过他饭的人，一起把肉送回去", delta: { food: -1, hope: 1 }, stance: "resist", followup: "neighbor", outcome: "众人推门时，邻居已经割开第二道伤口。他说孩子死后，活着也没有什么盼头，至少还能把自己变成别人锅里的一顿饭。" },
    ],
  },
  {
    cycle: "第三轮 · 有人没有再来",
    eyebrow: "腊月 · 廿九",
    title: "小女儿自己来了",
    body: "卖女儿的女人没来。女孩站在门外，怀里抱着那颗放在你门槛上的石子。她说母亲已经饿死了。",
    choices: [
      { text: "告诉她，这里也养不活更多人", delta: { hope: -3 }, stance: "submit", outcome: "女孩没有哭，只把石子放回门槛，转身走进雪里。她的脚印到巷口便看不见了。" },
      { text: "让她进屋，从今天起算家里一口", delta: { food: -2, people: 1, hope: -1 }, stance: "kind", flag: "shelteredGirl", outcome: "她进门后先问能不能干活，再问能不能少吃。直到有人叫她的名字，她才突然哭起来。" },
      { text: "敲开每一户门，谁有一口就分她一口", delta: { food: -2, people: -1, hope: 1 }, stance: "resist", flag: "shelteredGirl", outcome: "有人骂你多事，也有人端来半碗糠。女孩在七户人家的灶边活了下来，但去敲第八扇门的人被差役抓走。" },
    ],
  },
  {
    cycle: "第三轮 · 有人没有再来",
    eyebrow: "除夕 · 清晨",
    title: "山路上的药篮",
    body: "有人在山口捡到母亲的药篮。里面有一把新挖的苦根，篮底压着半块她一直没舍得吃的饼。",
    requiresFlag: "motherGone",
    choices: [
      { text: "人没回来，药也没有用了", delta: { hope: -3 }, stance: "submit", outcome: "你把药篮扔进灶里。火烧得很旺，饼却从灰里滚了出来，没人敢捡。" },
      { text: "带人沿脚印进山，无论如何找她", delta: { food: -2, people: -1 }, stance: "kind", outcome: "你们找到一处塌雪。挖到天黑，只挖出那件旧棉袄。回村时又少了一个人。" },
      { text: "用暗号请那个人带路，去山后的藏身处", delta: { food: -1, hope: -1, people: 1 }, stance: "resist", requiresItem: true, outcome: "暗号在山后换来一扇门。母亲不在那里，但三个躲藏的人跟你回了村，其中一人会治咳病。" },
    ],
  },
  {
    cycle: "第三轮 · 有人没有再来",
    eyebrow: "除夕 · 黄昏",
    title: "太平宴仍要照办",
    body: "县令的告示说：今夜每户交最后一把米，便可领一张“安居乐业”。村口却已经没有人敲锣催粮。",
    choices: [
      { text: "照旧交米，把红纸贴在最显眼处", delta: { food: -3 }, stance: "submit", outcome: "没人来收。你把米放在雪地里，把红纸贴好。天亮时米不见了，纸上的四个字还很红。" },
      { text: "把米煮成一锅粥，先给最饿的人", delta: { food: -1, people: -1, hope: 1 }, stance: "kind", outcome: "队伍安静得像送葬。分粥的人站到最后，等轮到他时，锅底只剩一层焦黑。" },
      { text: "敲响破锣：今夜起，不再向县里交一粒粮", delta: { people: -1, hope: -3 }, stance: "resist", outcome: "第一声锣后没人开门。第三声之后，一扇、两扇、十几扇门同时打开。远处官道上也亮起了火。" },
    ],
  },
];

const collectiveQuestions: Question[] = [
  {
    cycle: "另一种正月 · 门全开了",
    eyebrow: "正月 · 初一",
    title: "门外站着二十七个人",
    body: "他们不是来讨粮的。有人带锅，有人带种子，有人认得山路。柴房里藏过的人说：先把各家的门打开。",
    choices: [
      { text: "合灶：所有私粮都进同一口锅", delta: { food: -2, hope: 2 }, stance: "kind", outcome: "有人舍不得，也还是解开了粮袋。第一顿粥很稀，但没有一家单独断炊。" },
      { text: "分组守夜：没有一家独自挨打", delta: { people: -1, hope: 2 }, stance: "resist", outcome: "守夜的人冻伤了手，差役却第一次没能随便推开一户人家的门。" },
    ],
  },
  {
    cycle: "另一种正月 · 门全开了",
    eyebrow: "正月 · 初三",
    title: "官仓的三把钥匙",
    body: "铁匠、账房和更夫同时把钥匙放在桌上。原来许多人一直在等别人先开口。",
    choices: [
      { text: "开仓，按人口发粮", delta: { people: -1, food: 4 }, stance: "kind", outcome: "开锁的人被守仓兵刺伤。仓门还是开了，没有哄抢，每家只拿走该拿的那份。" },
      { text: "留下账本，让每个人都能查", delta: { food: -1, hope: 3 }, stance: "resist", outcome: "人们第一次知道粮去了哪里。愤怒没有让锅变满，却让许多低着的头抬了起来。" },
    ],
  },
  {
    cycle: "另一种正月 · 门全开了",
    eyebrow: "正月 · 初七",
    title: "三十六个村同时敲锣",
    body: "声音沿冻河传得很远。没有谁再问哪一家先反抗，因为已经分不清第一声从哪里响起。",
    choices: [
      { text: "送出种子，也送出方头村的办法", delta: { food: -3, hope: 4 }, stance: "kind", outcome: "春种会少一点，但河对岸亮起了回答的火。每一处火都是一个不肯独自饿死的村子。" },
      { text: "拆掉路障，迎接逃来的人", delta: { food: -2, people: 3, hope: 1 }, stance: "resist", outcome: "锅更挤了，守夜的人却更多了。问题忽然变得简单：不是谁替谁死，而是大家怎么一起活。" },
    ],
  },
];

const sacrificeChoices: Choice[] = [
  { text: "夺下刀劝他活着，但各家仍守各家的门", delta: { hope: -1 }, stance: "submit", outcome: "童睿包住他的伤口，却没敢说“跟我回家”。邻居点点头，把那块肉扔进雪里。门重新关上时，屋里仍只剩他一个人。" },
  { text: "把他带回家，从此多添一双筷子", delta: { food: -2, people: 1, hope: 2 }, stance: "kind", flag: "shelteredNeighbor", outcome: "家里先添了一张草席，也从此多了一张吃饭的嘴。邻居回屋背来最后一袋口粮，说这是给孩子留的，如今应该让活人吃掉。" },
  { text: "亮出暗号，叫人一起把他和口粮接回家", delta: { food: -2, people: 1, hope: 3 }, stance: "resist", flag: "shelteredNeighbor", requiresItem: true, outcome: "暗处的人走出来替他包扎伤口。邻居把最后一袋口粮抱在怀里，同童睿一起跨过门槛。方头村第一次有人公开说：活人不是户册上的数。" },
];

const villageActions: { id: VillageActionId; label: string; detail: string }[] = [
  { id: "farm", label: "开荒种田", detail: "把荒地翻成田。田越多，每日收成越稳。" },
  { id: "wood", label: "组织伐木", detail: "木材可修寨墙，也能换成农具。" },
  { id: "mine", label: "开采北坡铁矿", detail: "需要先探明山路。铁能让村勇真正拿起兵器。" },
  { id: "drill", label: "操练村勇", detail: "消耗粮食与木材，提高全村防御。" },
  { id: "scout", label: "巡查北山", detail: "寻找失踪人口，也寻找传闻中的山寨。" },
  { id: "attack", label: "攻打山寨", detail: "夺下铁、粮与地盘。准备不足会死人。" },
];

const villageResidents: VillageResident[] = [
  { name: "赵木匠", role: "修屋与寨门", status: "在村" },
  { name: "孙铁匠", role: "打农具与兵刃", status: "在村" },
  { name: "周账房", role: "清点公粮", status: "在村" },
  { name: "陈三婶", role: "管大灶", status: "在村" },
  { name: "刘满仓", role: "老农", status: "在村" },
  { name: "何小禾", role: "留种人", status: "在村" },
  { name: "马守义", role: "村口哨兵", status: "在村" },
  { name: "石小六", role: "北坡向导", status: "在村" },
  { name: "秦大力", role: "壮丁", status: "在村" },
  { name: "吴阿婆", role: "照看幼童", status: "在村" },
  { name: "宋巧手", role: "缝补甲衣", status: "在村" },
  { name: "田二郎", role: "挑水人", status: "在村" },
  { name: "冯小满", role: "传信人", status: "在村" },
  { name: "顾石头", role: "村勇", status: "在村" },
  { name: "罗春苗", role: "药草人", status: "在村" },
  { name: "蒋大山", role: "伐木人", status: "在村" },
  { name: "许冬生", role: "村勇", status: "在村" },
  { name: "韩青禾", role: "农户", status: "在村" },
  { name: "郑小虎", role: "村勇", status: "在村" },
  { name: "王月娘", role: "照料伤员", status: "在村" },
  { name: "李豆苗", role: "农户", status: "在村" },
  { name: "郭长弓", role: "猎户", status: "在村" },
  { name: "梁火生", role: "烧炭人", status: "在村" },
  { name: "潘小水", role: "河边渔人", status: "在村" },
  { name: "谢平安", role: "守夜人", status: "在村" },
  { name: "沈砚秋", role: "识字人", status: "在村" },
  { name: "唐阿福", role: "农户", status: "在村" },
  { name: "曹山花", role: "管种子", status: "在村" },
];

const villagePolicies: Record<CharacterId, { name: string; detail: string }> = {
  tongrui: { name: "众户同耕", detail: "田地收益更高，众人愿意把私种交进公仓。" },
  ouyang: { name: "猎户巡山", detail: "巡山更快，攻寨与守村时获得额外战力。" },
  doudou: { name: "清册统粮", detail: "全村每日口粮消耗降低，公仓更经得住拖延。" },
};

const households: Record<CharacterId, { name: string; note: string }[]> = {
  tongrui: [
    { name: "爸爸", note: "撑着这个家的老人" },
    { name: "妈妈", note: "咳嗽已经拖了很久" },
    { name: "堂哥", note: "家里最能出力的人" },
    { name: "哥哥", note: "守门，也守着暗仓" },
    { name: "老婆", note: "每天最后一个放下碗" },
    { name: "嫂子", note: "会把糠也煮得像饭" },
    { name: "侄女", note: "已经学会说自己不饿" },
    { name: "儿子", note: "还不知道太平是什么意思" },
  ],
  ouyang: [
    { name: "欧阳承平", note: "猎户，也是这一家的主心骨" },
    { name: "父亲", note: "会修弓，也会看风雪" },
    { name: "母亲", note: "守着肉干和药罐" },
    { name: "妻子", note: "能在雪地辨出兽踪" },
    { name: "弟弟", note: "第一次独自拉开猎弓" },
    { name: "侄子", note: "负责喂黑耳和黄尾" },
  ],
  doudou: [
    { name: "袁豆豆", note: "懂账，也懂银钱什么时候会失效" },
    { name: "父亲", note: "逃荒路上伤了腿" },
    { name: "母亲", note: "把铜钱缝在旧衣里" },
    { name: "姐姐", note: "每天最后一个喝粥" },
    { name: "弟弟", note: "还相信县城里有粮" },
    { name: "外婆", note: "记得上一次大灾年" },
    { name: "小妹", note: "会把豆子一颗颗数清" },
  ],
};

const initialHousehold = (character: CharacterId): MemberRecord[] => households[character].map((person) => ({
  ...person,
  status: "在家",
  statusNote: "",
}));

function tone(delta: Partial<Stats>) {
  if ((delta.food ?? 0) < 0) return "food";
  if ((delta.people ?? 0) < 0) return "people";
  if ((delta.hope ?? 0) < 0) return "hope";
  return "gain";
}

function balancedDelta(delta: Partial<Stats>): Partial<Stats> {
  const hope = delta.hope;
  return {
    ...delta,
    hope: hope !== undefined && hope < -1 ? hope + 1 : hope,
  };
}

function illustrationFor(title: string) {
  if (/里正|征粮|官府|县城|朝廷/.test(title)) return 0;
  if (/邻居|孩子|粮|肉/.test(title)) return 1;
  if (/母亲|草药|山/.test(title)) return 2;
  if (/女儿|女孩|卖/.test(title)) return 3;
  if (/通缉|犯人|柴房|庇护/.test(title)) return 4;
  return 5;
}

function ConsequenceIllustration({ scene }: { scene: number }) {
  return (
    <div className={`consequence-art scene-${scene}`} aria-label="这次选择之后的场景插图">
      <svg viewBox="0 0 720 300" role="img" aria-hidden="true">
        <path className="art-sky" d="M0 0h720v300H0z" />
        <path className="art-hills" d="M0 196 92 123l68 54 88-105 96 111 72-78 95 83 83-69 126 88v93H0z" />
        <circle className="art-moon" cx="610" cy="58" r="27" />
        <path className="art-ground" d="M0 224c122-35 221 25 345-2 119-27 227-5 375 20v58H0z" />

        {scene === 0 && <>
          <path className="art-building" d="M32 120h235v112H32zM20 120l130-62 132 62" />
          <path className="art-door" d="M72 151h62v81H72z" />
          <path className="art-paper" d="M410 92h86v105h-86z" />
          <circle className="art-seal" cx="470" cy="166" r="18" />
          <path className="art-person" d="M336 104c0 18-24 18-24 0s24-18 24 0Zm-12 17-25 91h52zM560 114c0 17-23 17-23 0s23-17 23 0Zm-12 17-27 82h52z" />
          <path className="art-line" d="M367 205h184M389 205l18-58m-18 58-18-58M407 172h-36" />
          <path className="art-grain" d="M205 178q30-37 60 0v55h-60zM259 184q28-32 56 0v49h-56z" />
        </>}

        {scene === 1 && <>
          <path className="art-building" d="M400 102h260v137H400zM380 103l150-73 150 73" />
          <path className="art-door" d="M435 139h76v100h-76z" />
          <path className="art-person" d="M258 109c0 20-28 20-28 0s28-20 28 0Zm-14 20-38 105h76zM346 151c0 14-20 14-20 0s20-14 20 0Zm-10 15-28 70h56z" />
          <path className="art-line" d="M273 174q42 20 70 1" />
          <path className="art-bowl" d="M287 174q28 31 56 0z" />
          <path className="art-grain" d="m146 246 45-16 38 23-45 20z" />
        </>}

        {scene === 2 && <>
          <path className="art-mountain" d="m0 211 176-171 110 123 94-106 139 166M109 106l67-66 39 44" />
          <path className="art-person" d="M484 117c0 20-27 20-27 0s27-20 27 0Zm-14 18-42 104h82z" />
          <path className="art-line" d="m451 166-52 67m84-72 42 65M525 226l24-83" />
          <path className="art-herb" d="M550 221q-23-25 1-41m0 26q22-24 35-3m-35-8q-18-27-34-14" />
          <path className="art-wind" d="M315 101q70-29 117 0M269 139q63-25 111 2" />
        </>}

        {scene === 3 && <>
          <path className="art-stall" d="M70 102h227v124H70zM47 102h273l-31-49H82z" />
          <path className="art-line" d="M112 143h141M112 173h141" />
          <path className="art-person" d="M428 104c0 19-27 19-27 0s27-19 27 0Zm-14 17-40 111h80zM518 151c0 14-20 14-20 0s20-14 20 0Zm-10 15-27 68h54zM635 125c0 17-24 17-24 0s24-17 24 0Zm-12 17-33 91h66z" />
          <path className="art-line" d="M442 156h60M592 178l-73 7" />
          <path className="art-grain" d="M180 194q28-31 56 0v38h-56z" />
        </>}

        {scene === 4 && <>
          <path className="art-building" d="M65 99h302v145H65zM43 99 218 32 391 99" />
          <path className="art-door" d="M239 130h87v114h-87z" />
          <path className="art-person fugitive" d="M293 151c0 15-21 15-21 0s21-15 21 0Zm-11 15-30 74h61zM495 112c0 18-25 18-25 0s25-18 25 0Zm-13 17-36 108h72zM621 126c0 17-23 17-23 0s23-17 23 0Zm-12 16-32 94h66z" />
          <path className="art-torch" d="M516 151v73m0-74q-22-26 0-48 23 22 0 48ZM643 157v68m0-68q-19-25 0-44 21 20 0 44Z" />
          <path className="art-paper" d="M168 163h50v65h-50z" />
        </>}

        {scene === 5 && <>
          <path className="art-tower" d="M570 73h82v165h-82zM547 73h128l-26-34h-76zM589 106h44v38h-44z" />
          {[140, 218, 298, 380, 462].map((x, i) => <g key={x}>
            <circle className="art-person" cx={x} cy={133 + (i % 2) * 13} r="14" />
            <path className="art-person" d={`M${x} ${150 + (i % 2) * 13}l-37 89h74z`} />
          </g>)}
          <path className="art-fire" d="M309 246q-36-31 4-73-1 28 19 34 19-35 31-44 24 54-10 83z" />
          <path className="art-line" d="m111 230 4-135m-28 26 28-26 25 29m363 107 15-135m-32 34 32-34 17 36" />
        </>}
      </svg>
      <span>选择之后 · {["征粮", "饥邻", "雪山", "卖女", "藏匿", "村火"][scene] ?? "余波"}</span>
    </div>
  );
}

function CostMarks({ delta, result = false }: { delta: Partial<Stats>; result?: boolean }) {
  const displayedDelta = balancedDelta(delta);
  return (
    <span className="delta-list">
      {(Object.keys(resourceMeta) as Resource[]).map((key) => {
        const value = displayedDelta[key] ?? 0;
        if (!value) return null;
        const severity = Math.abs(value) >= 3 ? "大幅" : Math.abs(value) === 2 ? "明显" : "";
        return (
          <span className={`delta delta-${key} ${value > 0 ? "positive" : ""}`} key={key}>
            {resourceMeta[key].label}{result ? `${severity}${value > 0 ? "回升" : "下降"}` : "代价"}
          </span>
        );
      })}
    </span>
  );
}

export default function Home() {
  const [screen, setScreen] = useState<"role" | "intro" | "test" | "consequence" | "sacrifice" | "ending" | "village" | "flash">("role");
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterId>("tongrui");
  const [phase, setPhase] = useState<"ordinary" | "collective">("ordinary");
  const [index, setIndex] = useState(0);
  const [stats, setStats] = useState<Stats>(characters.tongrui.initial);
  const [flags, setFlags] = useState<Record<RouteFlag, boolean>>({ helpedChild: false, shelteredFugitive: false, shelteredGirl: false, shelteredNeighbor: false, motherGone: false });
  const [scores, setScores] = useState<Record<Stance, number>>({ submit: 0, kind: 0, resist: 0 });
  const [abilities, setAbilities] = useState<Record<Ability, boolean>>({ underworld: false, dogsHealed: false, fairyBeans: false });
  const [specialResources, setSpecialResources] = useState({ meat: 0, money: 0 });
  const [rebirthAvailable, setRebirthAvailable] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const [pending, setPending] = useState<PendingConsequence | null>(null);
  const [ending, setEnding] = useState<"obedient" | "solidarity" | "collapse" | "returned" | "hatchet" | "despot" | "victory">("obedient");
  const [armyArrived, setArmyArrived] = useState(false);
  const [villageNote, setVillageNote] = useState("探子说官兵一个月后才到。你本以为还有时间。");
  const [villageDay, setVillageDay] = useState(1);
  const [villageResources, setVillageResources] = useState<VillageResources>({ wood: 4, iron: 0, farmland: 0, defense: 0 });
  const [villageRoster, setVillageRoster] = useState<VillageResident[]>([]);
  const [strongholdState, setStrongholdState] = useState<StrongholdState>("hidden");
  const [policyAdopted, setPolicyAdopted] = useState(false);
  const [villageLog, setVillageLog] = useState<string[]>([]);
  const [householdOpen, setHouseholdOpen] = useState(false);
  const [memberRecords, setMemberRecords] = useState<MemberRecord[]>(initialHousehold("tongrui"));
  const [aidUsed, setAidUsed] = useState({ grain: false, song: false, collusion: false });
  const [leaderPrompt, setLeaderPrompt] = useState(false);
  const [ouyangUnlocked, setOuyangUnlocked] = useState(() => typeof window !== "undefined" && window.localStorage.getItem("fangtou-ouyang-unlocked") === "yes");
  const [doudouUnlocked, setDoudouUnlocked] = useState(() => typeof window !== "undefined" && window.localStorage.getItem("fangtou-army-defeated") === "yes");
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockMessage, setUnlockMessage] = useState("");
  const [revealedCharacter, setRevealedCharacter] = useState<CharacterId | null>(null);

  const character = characters[selectedCharacter];
  const ordinaryQuestions = questions
    .filter((entry) => !entry.onlyCharacter || entry.onlyCharacter === selectedCharacter)
    .filter((entry) => !entry.requiresFlag || flags[entry.requiresFlag])
    .filter((entry) => !entry.blockedByFlag || !flags[entry.blockedByFlag]);
  const activeQuestions = phase === "ordinary" ? ordinaryQuestions : collectiveQuestions;
  const rawQuestion = activeQuestions[index];
  const question = rawQuestion ? {
    ...rawQuestion,
    body: rawQuestion.body.replaceAll("童睿", character.name),
    choices: rawQuestion.choices
      .filter((choice) => !choice.onlyCharacter || choice.onlyCharacter === selectedCharacter)
      .filter((choice) => !choice.requiresItem || flags.shelteredFugitive)
      .filter((choice) => !choice.requiresAbility || abilities[choice.requiresAbility])
      .map((choice) => ({ ...choice, outcome: choice.outcome.replaceAll("童睿", character.name) })),
  } : null;
  const total = ordinaryQuestions.length + collectiveQuestions.length;
  const progress = ((index + (phase === "collective" ? ordinaryQuestions.length : 0)) / Math.max(total, 1)) * 100;

  const beginCharacter = (nextCharacter: CharacterId, startImmediately = false) => {
    const profile = characters[nextCharacter];
    setSelectedCharacter(nextCharacter);
    setPhase("ordinary");
    setIndex(0);
    setStats({ ...profile.initial });
    setFlags({ helpedChild: false, shelteredFugitive: false, shelteredGirl: false, shelteredNeighbor: false, motherGone: false });
    setScores({ submit: 0, kind: 0, resist: 0 });
    setAbilities({ underworld: false, dogsHealed: false, fairyBeans: false });
    setSpecialResources({ meat: profile.meat, money: profile.money });
    setRebirthAvailable(nextCharacter === "tongrui");
    setLog([]);
    setPending(null);
    setEnding("obedient");
    setArmyArrived(false);
    setVillageNote("探子说官兵一个月后才到。你本以为还有时间。");
    setVillageDay(1);
    setVillageResources({ wood: 4, iron: 0, farmland: 0, defense: 0 });
    setVillageRoster([]);
    setStrongholdState("hidden");
    setPolicyAdopted(false);
    setVillageLog([]);
    setHouseholdOpen(false);
    setMemberRecords(initialHousehold(nextCharacter));
    setAidUsed({ grain: false, song: false, collusion: false });
    setLeaderPrompt(false);
    setRevealedCharacter(null);
    setScreen(startImmediately ? "test" : "intro");
  };

  const resetGame = (startImmediately = false) => {
    if (startImmediately) {
      beginCharacter(selectedCharacter, true);
      return;
    }
    setScreen("role");
  };

  const unlockOuyang = () => {
    if (unlockPassword.trim() !== "方头人") {
      setUnlockMessage("暗号不对。通关后的人，应该记得大家喊过什么。");
      return;
    }
    window.localStorage.setItem("fangtou-ouyang-unlocked", "yes");
    setOuyangUnlocked(true);
    setUnlockPassword("");
    setUnlockMessage("第二张户册已经解锁。名字要在选择后才会出现。");
  };

  const applyStats = (delta: Partial<Stats>) => {
    const adjustedDelta = balancedDelta(delta);
    const next = { ...stats };
    if (selectedCharacter === "ouyang" && (adjustedDelta.food ?? 0) < 0 && specialResources.meat > 0) {
      const meatUsed = Math.min(specialResources.meat, Math.abs(adjustedDelta.food ?? 0));
      adjustedDelta.food = (adjustedDelta.food ?? 0) + meatUsed;
      setSpecialResources((old) => ({ ...old, meat: old.meat - meatUsed }));
    }
    (Object.keys(adjustedDelta) as Resource[]).forEach((key) => {
      next[key] = Math.max(0, next[key] + (adjustedDelta[key] ?? 0));
    });
    setStats(next);
    return next;
  };

  const reviveTongRui = (baseStats: Stats, events: SpecialEvent[]) => {
    if (selectedCharacter !== "tongrui" || !rebirthAvailable || (baseStats.food > 0 && baseStats.people > 0 && baseStats.hope > 0)) {
      return baseStats;
    }
    const revived = {
      food: Math.max(6, baseStats.food),
      people: Math.max(3, baseStats.people),
      hope: Math.max(8, baseStats.hope),
    };
    setRebirthAvailable(false);
    setStats(revived);
    events.push({
      kind: "solidarity",
      title: "童睿重生了一次",
      text: "白光吞没柴刀、空锅和户册。童睿再次睁眼时，灶里还有余火，门后仍有呼吸声。命数替他挡下了一次结局，但不会再有第二次。",
      delta: { food: 6, people: 3, hope: 8 },
    });
    return revived;
  };

  const recordPeopleCost = (delta: Partial<Stats>, narrative: string, context: string, explicitTarget?: string) => {
    if ((delta.people ?? 0) >= 0) return undefined;
    const available = memberRecords.filter((member) => member.status === "在家");
    if (!available.length) return "家里已经没有能从户册上划去的人了。";

    const familyAlias: Record<string, string> = selectedCharacter === "tongrui"
      ? { 爸爸: "爸爸", 妈妈: "妈妈", 堂哥: "堂哥", 孩子: "儿子", 分粥人: "嫂子", 守夜人: "哥哥" }
      : selectedCharacter === "ouyang"
        ? { 爸爸: "父亲", 妈妈: "母亲", 堂哥: "弟弟", 孩子: "侄子", 分粥人: "妻子", 守夜人: "弟弟" }
        : { 爸爸: "父亲", 妈妈: "母亲", 堂哥: "姐姐", 孩子: "小妹", 分粥人: "姐姐", 守夜人: "弟弟" };
    const preferredName = explicitTarget
      ? (familyAlias[explicitTarget] ?? explicitTarget)
      : (narrative.includes("堂弟") ? familyAlias.堂哥
      : narrative.includes("父亲") ? familyAlias.爸爸
      : narrative.includes("母亲") || narrative.startsWith("她走") ? familyAlias.妈妈
      : narrative.includes("孩子") ? familyAlias.孩子
      : narrative.includes("老人") ? familyAlias.爸爸
      : narrative.includes("分粥") ? familyAlias.分粥人
      : narrative.includes("守夜") ? familyAlias.守夜人
      : narrative.includes("信使") ? familyAlias.堂哥
      : undefined);
    const preferred = available.find((member) => member.name === preferredName);
    const fallbackOrder = households[selectedCharacter].slice(1).map((member) => member.name);
    const target = preferred
      ?? fallbackOrder.map((name) => available.find((member) => member.name === name)).find(Boolean)
      ?? available[0];

    const status: MemberStatus = /吊在|没能醒|身体已经凉|倒在|刀划开|没上来|死/.test(narrative)
      ? "死亡"
      : /没有回来|少了一个人|未归|不见/.test(narrative)
        ? "失踪"
        : /拖走|抓走|差役|守仓兵/.test(narrative)
          ? "被捕"
          : /冻伤|压伤|重伤|不能出门/.test(narrative)
            ? "重伤"
            : "离家";

    const statusText: Record<Exclude<MemberStatus, "在家">, string> = {
      死亡: `${target.name}死了。户册上的名字被一道红线划去。`,
      失踪: `${target.name}失踪了。家里仍给他留着碗，但人再没回来。`,
      被捕: `${target.name}被带走了。人已经不在家，户册旁只剩“下落不明”。`,
      重伤: `${target.name}受了重伤，再也无法出门出力。`,
      离家: `${target.name}离开了这个家，此后没有回来。`,
    };
    const peopleEvent = statusText[status];
    setMemberRecords((old) => old.map((member) => member.name === target.name
      ? { ...member, status, statusNote: `${context}：${peopleEvent}` }
      : member));
    return peopleEvent;
  };

  const resolveRouteAid = (baseStats: Stats, nextFlags: typeof flags, nextScores: typeof scores) => {
    const rescued = { ...baseStats };
    const nextAid = { ...aidUsed };
    const events: SpecialEvent[] = [];

    if (rescued.people <= 0) return { stats: rescued, events };

    if (phase === "ordinary" && nextScores.submit >= 3 && !nextAid.collusion) {
      const delta = { food: 8, hope: 18 };
      rescued.food += delta.food;
      rescued.hope += delta.hope;
      nextAid.collusion = true;
      events.push({
        kind: "collusion",
        title: "狼狈为奸",
        text: "里正忽然来叫你帮忙。你替差役指出邻居藏粮的墙，亲手撬开那扇门。邻居愤怒地看着你，里正却拍着你的肩，把搜出的粮分了一袋给你。你第一次觉得，顺从原来也能换来安心。",
        delta,
      });
    }

    if (rescued.food <= 0 && nextFlags.helpedChild && !nextAid.grain) {
      const delta = { food: 4 };
      rescued.food += delta.food;
      nextAid.grain = true;
      events.push({
        kind: "grain",
        title: "门外的一碗粮",
        text: "天亮时，门槛外多了一只缺口的碗，里面装着谁家都舍不得拿出的细粮。雪地里没有脚印。你不知道是谁放的，只知道曾经有人记得你开过门。",
        delta,
      });
    }

    if (rescued.hope <= 0 && nextFlags.shelteredGirl && !nextAid.song) {
      const delta = { hope: 4 };
      rescued.hope += delta.hope;
      nextAid.song = true;
      events.push({
        kind: "song",
        title: "小女孩开始唱歌",
        text: "屋里已经没人说话。被你收留的小女孩忽然唱起母亲教她的童谣，声音很轻，却让每个人都想起自己还活着。歌唱完时，灶火仍是冷的，但有人重新站了起来。",
        delta,
      });
    }

    setAidUsed(nextAid);
    setStats(rescued);
    return { stats: rescued, events };
  };

  const decideNext = (nextStats: Stats, nextFlags: typeof flags, nextScores: typeof scores): NextStep => {
    if (nextStats.people <= 0) return "hatchet";
    if (nextStats.food <= 0 || nextStats.hope <= 0) return "collapse";
    if (phase === "ordinary" && index === activeQuestions.length - 1) {
      if (abilities.underworld) return "despot";
      const allIn = nextScores.resist >= 5
        && nextFlags.helpedChild
        && nextFlags.shelteredGirl
        && nextFlags.shelteredFugitive
        && nextFlags.shelteredNeighbor;
      if (allIn) return "village";
      const helpedWithoutRebellion = nextScores.kind >= 5
        && nextFlags.helpedChild
        && nextFlags.shelteredGirl
        && !nextFlags.shelteredFugitive;
      if (helpedWithoutRebellion) return "collective";
      return "obedient";
    }
    if (phase === "collective" && index === collectiveQuestions.length - 1) return "solidarity";
    return "next";
  };

  const choose = (choice: Choice) => {
    if ((choice.moneyCost ?? 0) > specialResources.money) return;
    const underworldUpkeep = abilities.underworld ? { food: -2, hope: -3 } : {};
    const fairyAid = abilities.fairyBeans ? { food: 2, hope: 1 } : {};
    const totalDelta: Partial<Stats> = {
      ...choice.delta,
      food: (choice.delta.food ?? 0) + (underworldUpkeep.food ?? 0) + (fairyAid.food ?? 0),
      hope: (choice.delta.hope ?? 0) + (underworldUpkeep.hope ?? 0) + (fairyAid.hope ?? 0),
    };
    const rawStats = applyStats(totalDelta);
    const peopleEvent = recordPeopleCost(choice.delta, choice.outcome, question?.title ?? "这次选择", choice.peopleTarget);
    if (choice.grantsAbility) {
      setAbilities((old) => ({ ...old, [choice.grantsAbility as Ability]: true }));
    }
    if (choice.moneyCost || choice.moneyGain || choice.meatGain) {
      setSpecialResources((old) => ({
        meat: old.meat + (choice.meatGain ?? 0),
        money: old.money - (choice.moneyCost ?? 0) + (choice.moneyGain ?? 0),
      }));
    }
    const nextFlags = { ...flags };
    if (choice.flag) nextFlags[choice.flag] = true;
    setFlags(nextFlags);
    const nextScores = { ...scores, [choice.stance]: scores[choice.stance] + 1 };
    setScores(nextScores);
    setLog((old) => [...old.slice(-5), choice.text]);
    const aided = resolveRouteAid(rawStats, nextFlags, nextScores);
    const specialEvents = [...aided.events];
    if (abilities.underworld) {
      specialEvents.push({
        kind: "collusion",
        title: "养狗也要喂肉",
        text: "地痞吃你的粮、睡你的屋，也开始替你盯着每一扇门。童睿越有力量，就越不能容许任何人看出他的害怕。",
        delta: underworldUpkeep,
      });
    }
    if (abilities.fairyBeans) {
      specialEvents.push({
        kind: "grain",
        title: "门外的碗又满了",
        text: "清晨，袁豆豆放在门外的碗里又有白粥和豆子。没人看见老神仙来过，但一家人确实因此少挨了一顿饿。",
        delta: fairyAid,
      });
    }
    if (choice.grantsAbility) {
      specialEvents.push({
        kind: "solidarity",
        title: choice.grantsAbility === "underworld" ? "能力觉醒 · 乱世之狗" : choice.grantsAbility === "dogsHealed" ? "能力觉醒 · 猎犬追踪" : "能力觉醒 · 神仙豆",
        text: choice.grantsAbility === "underworld"
          ? "此后部分事件会出现命令地痞抢夺的答案；代价是每轮都要供养他们，也要供养自己的恐惧。"
          : choice.grantsAbility === "dogsHealed"
            ? "此后山野事件会出现派猎犬捕猎的答案，肉和希望都更容易获得。"
            : "此后部分绝粮事件会出现神仙豆的答案，门外的碗会在清晨重新装满。",
        delta: {},
      });
    }
    const resolvedStats = reviveTongRui(aided.stats, specialEvents);
    const routeNext = decideNext(resolvedStats, nextFlags, nextScores);
    const next = choice.followup === "neighbor" && routeNext !== "collapse" && routeNext !== "hatchet"
      ? "sacrifice"
      : routeNext;

    if (next === "collective") {
      const delta = { food: 5, people: 2, hope: 5 };
      setStats({
        food: resolvedStats.food + delta.food,
        people: resolvedStats.people + delta.people,
        hope: resolvedStats.hope + delta.hope,
      });
      specialEvents.push({
        kind: "solidarity",
        title: "你帮助过的人回来了",
        text: "你没有烧账册，也没有拿到任何暗号。可你送过粮、留过门、收留过无处可去的人。除夕之后，他们带着锅、柴、种子和能出力的手重新站在你家门前：这一次，轮到大家帮助你。",
        delta,
      });
    }

    setPending({
      title: question?.title ?? "选择的后果",
      outcome: choice.outcome,
      delta: choice.delta,
      next,
      illustration: illustrationFor(question?.title ?? ""),
      item: choice.item,
      peopleEvent,
      specialEvents,
      holdIndex: choice.flag === "motherGone" && question?.title === "母亲又提起那座山",
    });
    setScreen("consequence");
  };

  const continueAfterConsequence = () => {
    if (!pending) return;
    switch (pending.next) {
      case "collapse":
        setEnding("collapse");
        setScreen("ending");
        break;
      case "hatchet":
        setEnding("hatchet");
        setScreen("ending");
        break;
      case "collective":
        setPhase("collective");
        setIndex(0);
        setScreen("test");
        break;
      case "sacrifice":
        setScreen("sacrifice");
        break;
      case "obedient":
        setEnding("obedient");
        setScreen("ending");
        break;
      case "solidarity":
        setEnding("solidarity");
        setScreen("ending");
        break;
      case "returned":
        setEnding("returned");
        setScreen("ending");
        break;
      case "despot":
        setEnding("despot");
        setScreen("ending");
        break;
      case "village":
        enterVillage();
        break;
      default:
        setIndex((old) => old + (pending.holdIndex ? 0 : 1));
        setScreen("test");
    }
    setPending(null);
  };

  const chooseSacrifice = (choice: Choice, choiceIndex: number) => {
    let rawStats = applyStats(choice.delta);
    const peopleEvent = recordPeopleCost(choice.delta, choice.outcome, "案板前的选择");
    const nextFlags = { ...flags };
    if (choice.flag) nextFlags[choice.flag] = true;
    setFlags(nextFlags);
    const nextScores = { ...scores, [choice.stance]: scores[choice.stance] + 1 };
    setScores(nextScores);
    const neighborEvents: SpecialEvent[] = [];

    if (choice.flag === "shelteredNeighbor") {
      const grainDelta = { food: 3 };
      rawStats = { ...rawStats, food: rawStats.food + grainDelta.food };
      setStats(rawStats);
      neighborEvents.push({
        kind: "grain",
        title: "邻居背回最后一袋口粮",
        text: `那是他为孩子藏下、一直舍不得动的口粮。人进了${character.name}家的门，粮也跟着进了门；只是从今往后，锅边也确实多了一张嘴。`,
        delta: grainDelta,
      });
    }

    const aided = resolveRouteAid(rawStats, nextFlags, nextScores);
    const next: NextStep = aided.stats.people <= 0
      ? "hatchet"
      : aided.stats.food <= 0 || aided.stats.hope <= 0
        ? "collapse"
        : "next";
    setPending({
      title: choiceIndex === 0 ? "门仍旧关上了" : "方家又添了一口人",
      outcome: choice.outcome.replaceAll("童睿", character.name),
      delta: choice.delta,
      next,
      illustration: 1,
      peopleEvent,
      specialEvents: [...neighborEvents, ...aided.events],
    });
    setScreen("consequence");
  };

  const enterVillage = () => {
    const family = memberRecords
      .filter((member) => member.status === "在家")
      .map((member) => ({ name: member.name, role: member.note, status: "在村" as const }));
    const names = new Set(family.map((member) => member.name));
    const roster = [...family, ...villageResidents.filter((member) => !names.has(member.name))];
    setVillageRoster(roster);
    setStats({
      food: Math.max(stats.food + 24, 34),
      people: roster.length,
      hope: Math.max(stats.hope + 10, 22),
    });
    setVillageDay(1);
    setVillageResources({ wood: 4, iron: 0, farmland: 0, defense: 0 });
    setStrongholdState("hidden");
    setPolicyAdopted(false);
    setVillageLog(["全村开仓并册：从现在起，粮是公粮，人是方头村的人。"]);
    setVillageNote("急报改了日期：官兵七日后抵达。北山似乎有人烟，也有人说那里藏着一座山寨。");
    setArmyArrived(false);
    setLeaderPrompt(true);
    setScreen("village");
  };

  const adoptPolicy = () => {
    setPolicyAdopted(true);
    setStats((current) => ({ ...current, hope: current.hope + 2 }));
    setVillageNote(`${character.name}确立村略“${villagePolicies[selectedCharacter].name}”。这不是一句口号，而是接下来七日所有人的做法。`);
    setVillageLog((current) => [`确立村略：${villagePolicies[selectedCharacter].name}`, ...current].slice(0, 6));
  };

  const developVillage = (actionId: VillageActionId) => {
    if (armyArrived) return;
    const resources = { ...villageResources };
    let foodChange = 0;
    let hopeChange = 0;
    let note = "";
    let roster = [...villageRoster];

    if (actionId === "farm") {
      resources.farmland += 1;
      foodChange += 3 + resources.farmland + (policyAdopted && selectedCharacter === "tongrui" ? 2 : 0);
      note = `第${villageDay}日，荒地被翻成第${resources.farmland}片公田。新粮还未成熟，但早种下的杂粮已经进仓。`;
    } else if (actionId === "wood") {
      resources.wood += 6;
      note = `伐木队从南坡拖回六车木料。寨墙、农具和拒马终于不必拆屋来做。`;
    } else if (actionId === "scout") {
      if (strongholdState === "hidden") {
        setStrongholdState("found");
        hopeChange += 1;
        note = `巡山人在北坡发现炊烟：传闻中的黑石寨确实存在。失踪的里正也曾被人看见押进寨门。`;
      } else {
        resources.iron += selectedCharacter === "ouyang" && policyAdopted ? 3 : 2;
        note = `巡山人摸清一条矿道，背回几筐露铁。黑石寨的薄弱处也被画在了地上。`;
      }
    } else if (actionId === "mine") {
      if (strongholdState === "hidden") return;
      resources.iron += 4;
      foodChange -= 1;
      note = `北坡矿道重新响起铁镐声。四筐露铁进了孙铁匠的炉子。`;
    } else if (actionId === "drill") {
      if (resources.wood < 2 || stats.food < 3) return;
      resources.wood -= 2;
      resources.defense += 4;
      foodChange -= 2;
      note = `村勇用木枪练到天黑，寨墙也多了两层拒马。方头村第一次像一处能守住的地方。`;
    } else if (actionId === "attack") {
      if (strongholdState !== "found") return;
      const attackPower = resources.defense + resources.iron + (policyAdopted && selectedCharacter === "ouyang" ? 5 : 0);
      if (attackPower >= 7) {
        setStrongholdState("captured");
        resources.iron += 8;
        resources.defense += 3;
        foodChange += 10;
        hopeChange += 4;
        const rescued: VillageResident[] = [
          { name: "魏石匠", role: "山寨囚工", status: "在村" },
          { name: "小栓子", role: "失踪村童", status: "在村" },
          { name: "里正", role: "在山寨暗仓中被找到", status: "在村" },
        ];
        roster = [...roster, ...rescued];
        note = `黑石寨被攻破。粮窖、铁矿和三名失踪者都归了方头村。里正躲在暗仓里，身边还放着被征走的村粮账本。`;
      } else {
        const casualtyIndexes = roster.map((resident, i) => resident.status === "在村" ? i : -1).filter((i) => i >= 0).slice(-2);
        roster = roster.map((resident, i) => casualtyIndexes.includes(i) ? { ...resident, status: "阵亡" as const } : resident);
        hopeChange -= 4;
        resources.defense += 1;
        note = `村勇撞上山寨滚木，两个人没能回来。活着的人记住了寨墙的缺口，但这次进攻失败了。`;
      }
    }

    const upkeep = Math.max(1, Math.ceil(roster.filter((resident) => resident.status === "在村").length / 14) - (policyAdopted && selectedCharacter === "doudou" ? 1 : 0));
    foodChange += resources.farmland - upkeep;
    const nextDay = villageDay + 1;
    const living = roster.filter((resident) => resident.status === "在村").length;
    setVillageResources(resources);
    setVillageRoster(roster);
    setStats((current) => ({
      food: Math.max(0, current.food + foodChange),
      people: living,
      hope: Math.max(0, current.hope + hopeChange),
    }));
    setVillageDay(nextDay);
    setVillageNote(`${note} 今日全村口粮支出已从公仓扣除。`);
    setVillageLog((current) => [`第${villageDay}日：${note}`, ...current].slice(0, 6));
    if (nextDay >= 8) {
      setArmyArrived(true);
      setVillageNote(`${note} 入夜后官道火把连成一线。七日已尽，官兵到了。`);
    }
  };

  const faceArmy = (resist: boolean) => {
    if (!resist) {
      setEnding("obedient");
      setScreen("ending");
      return;
    }
    const battlePower = villageResources.defense * 2
      + villageResources.iron
      + villageResources.farmland
      + Math.floor(stats.people / 8)
      + (strongholdState === "captured" ? 12 : 0)
      + (policyAdopted && selectedCharacter === "ouyang" ? 4 : 0)
      + (policyAdopted && selectedCharacter === "tongrui" ? 2 : 0);
    if (battlePower >= 44) {
      window.localStorage.setItem("fangtou-army-defeated", "yes");
      setDoudouUnlocked(true);
      setEnding("victory");
      setScreen("ending");
      return;
    }
    setScreen("flash");
  };

  return (
    <main className={`game-shell ${screen === "flash" ? "white-flash" : ""}`}>
      <header className="topbar">
        <div className="brand">
          <span className="seal">方</span>
          <div><strong>方头村</strong><small>{screen === "role" ? "一场关于选择的严冬 · 1.1" : `${character.name} · ${character.role}`}</small></div>
        </div>
        {screen !== "role" && screen !== "intro" && screen !== "flash" && (
          <div className="stats" aria-label="当前资源">
            {(Object.keys(resourceMeta) as Resource[]).map((key) => (
              <div className={`stat stat-${key}`} key={key}>
                <span>{resourceMeta[key].label}</span>
                <strong>{stats[key]}</strong>
                <small>{resourceMeta[key].unit}</small>
              </div>
            ))}
            {screen === "village" && <div className="stat stat-wood"><span>木材</span><strong>{villageResources.wood}</strong><small>车</small></div>}
            {screen === "village" && <div className="stat stat-iron"><span>铁矿</span><strong>{villageResources.iron}</strong><small>筐</small></div>}
            {screen !== "village" && selectedCharacter === "ouyang" && <div className="stat stat-meat"><span>肉</span><strong>{specialResources.meat}</strong><small>块</small></div>}
            {screen !== "village" && selectedCharacter === "doudou" && <div className="stat stat-money"><span>钱</span><strong>{specialResources.money}</strong><small>枚</small></div>}
            {screen !== "village" && selectedCharacter === "tongrui" && <div className="stat stat-life"><span>重生</span><strong>{rebirthAvailable ? 1 : 0}</strong><small>次</small></div>}
          </div>
        )}
      </header>

      {screen !== "role" && screen !== "flash" && (
        <button
          className="household-toggle"
          type="button"
          aria-expanded={householdOpen}
          aria-controls="household-inventory"
          onClick={() => setHouseholdOpen(true)}
        >
          <span>家底</span>
          <small>粮仓 · 户册</small>
        </button>
      )}

      {householdOpen && (
        <div className="household-backdrop" onClick={() => setHouseholdOpen(false)}>
          <aside id="household-inventory" className="household-panel" onClick={(event) => event.stopPropagation()} aria-label="家底清单">
            <div className="household-heading">
              <div><p className="eyebrow">{character.name}的物品栏</p><h2>家底</h2></div>
              <button type="button" onClick={() => setHouseholdOpen(false)} aria-label="关闭家底">×</button>
            </div>
            <section className="inventory-section grain-inventory">
              <div className="inventory-title"><span className="grain-dot" />粮仓</div>
              <article>
                <small>明仓</small>
                <strong>正大光明剩下的粮食</strong>
                <p>交过税、过过秤，村里谁都知道它在这里。里正每次征粮，都先看这一仓。</p>
              </article>
              <article>
                <small>暗仓</small>
                <strong>一年里一点点偷藏下来的口粮</strong>
                <p>夹在土墙和灶台后，一把一把省出来。只够一家人在最坏的时候多撑几日。</p>
              </article>
              {selectedCharacter === "ouyang" && <article><small>猎物架</small><strong>剩余肉干：{specialResources.meat} 块</strong><p>每当需要消耗粮食，肉会被优先取下抵用。黑耳与黄尾睡在架子下面。</p></article>}
              {selectedCharacter === "doudou" && <article><small>袖中钱袋</small><strong>剩余钱：{specialResources.money} 枚</strong><p>钱填不饱肚子，但里正仍愿意用别人的粮来换。</p></article>}
            </section>
            <section className="inventory-section people-inventory">
              <div className="inventory-title">
                <span className="people-dot" />
                户册 · {memberRecords.filter((member) => member.status === "在家").length} 人仍在家
              </div>
              <div className="people-list">
                {memberRecords.map((person, personIndex) => (
                  <article key={person.name} className={person.status === "在家" ? "" : "member-lost"}>
                    <span>{String(personIndex + 1).padStart(2, "0")}</span>
                    <div>
                      <strong>{person.name}{person.status !== "在家" && <em>{person.status}</em>}</strong>
                      <small>{person.status === "在家" ? person.note : person.statusNote}</small>
                    </div>
                  </article>
                ))}
              </div>
            </section>
            <p className="inventory-footnote">右上角人数还会计入后来加入或逃来的外人；这里保存的是{character.name}开局家人的命运。{selectedCharacter === "ouyang" ? " 两只猎犬不计入人口。" : ""}</p>
          </aside>
        </div>
      )}

      {screen === "role" && (
        <section className="character-select">
          <div className="character-select-heading">
            <p className="kicker">方头村 · 选择户主</p>
            <h1>选一个<em>轮廓</em></h1>
            <p>姓名将在入局后揭开。</p>
          </div>
          <div className="character-grid">
            {(Object.keys(characters) as CharacterId[]).map((id) => {
              const profile = characters[id];
              const unlocked = id === "tongrui" || (id === "ouyang" ? ouyangUnlocked : doudouUnlocked);
              const revealed = revealedCharacter === id && unlocked;
              return (
                <article className={`character-card ${unlocked ? "is-unlocked" : "is-locked"} ${revealed ? "is-revealed" : ""}`} key={id}>
                  <div className="character-image">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`${import.meta.env.BASE_URL}${profile.portrait}`} alt={revealed ? `${profile.name}的角色照片` : "待选择角色的剪影"} decoding="async" />
                    {revealed && <div className="character-reveal-name"><small>{profile.role}</small><strong>{profile.name}</strong></div>}
                    {!unlocked && <div className="character-lock"><strong>锁</strong><span>{id === "ouyang" ? "需要暗号" : "需要通关"}</span></div>}
                  </div>
                  <div className="character-card-copy">
                    <span>{revealed ? profile.role : unlocked ? "户册已开放" : "户册被封住"}</span>
                    <h2>{revealed ? profile.name : id === "tongrui" ? "角色一" : id === "ouyang" ? "角色二" : "角色三"}</h2>
                    <p>{revealed ? profile.description : unlocked ? "点亮轮廓，查看此人的户册。" : id === "ouyang" ? "知道方头村最后那句话的人，才能打开这张户册。" : "只有真正击败官兵，封条才会自行脱落。"}</p>
                    {id === "ouyang" && !unlocked ? (
                      <div className="unlock-form">
                        <input value={unlockPassword} onChange={(event) => setUnlockPassword(event.target.value)} placeholder="输入解锁密码" aria-label="欧阳承平解锁密码" />
                        <button type="button" onClick={unlockOuyang}>核对暗号</button>
                      </div>
                    ) : (
                      <button type="button" disabled={!unlocked} onClick={() => revealed ? beginCharacter(id) : setRevealedCharacter(id)}>
                        {!unlocked ? "尚未解锁" : revealed ? `以${profile.name}入局` : "点亮这个轮廓"}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {unlockMessage && <p className="unlock-message" role="status">{unlockMessage}</p>}
        </section>
      )}

      {screen === "intro" && (
        <section className="role-setup">
          <p className="kicker">户册已揭 · 大寒将至</p>
          <div className="role-card role-revealed">
            <div className="role-portrait">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${import.meta.env.BASE_URL}${character.portrait}`} alt={`${character.name}，${character.role}`} decoding="async" />
              <small>方头村户册 · {character.role}</small>
            </div>
            <div className="role-copy">
              <p className="eyebrow">你将扮演</p>
              <h1>{character.name}</h1>
              <p className="role-prophecy">{character.story}</p>
              <div className="role-starting-stats">
                <span>家粮<strong>{stats.food}斗</strong></span>
                <span>家人<strong>{stats.people}口</strong></span>
                <span>幸福<strong>{stats.hope}点</strong></span>
              </div>
              <div className="role-ability">
                <span>金手指 · {character.abilityName}</span>
                <strong>{character.perk}</strong>
                <small>能力会在对应事件或资源濒临耗尽时发挥作用。</small>
              </div>
              <button className="primary" onClick={() => setScreen("test")}>推开门，开始过冬 <span>→</span></button>
            </div>
          </div>
          <p className="fineprint">县里说今年仍是太平年。同一扇门，却会被敲响很多次。</p>
        </section>
      )}

      {screen === "test" && question && (
        <section className="question-wrap">
          <div className="cycle-strip"><span>{question.cycle}</span><small>{index + 1} / {activeQuestions.length}</small></div>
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
                <button className={`choice choice-${tone(choice.delta)}`} disabled={(choice.moneyCost ?? 0) > specialResources.money} onClick={() => choose(choice)} key={choice.text}>
                  <span className="choice-index">0{i + 1}</span>
                  <span className="choice-copy">
                    <strong>{choice.text}</strong>
                    {choice.moneyCost && <small>消耗 {choice.moneyCost} 枚钱</small>}
                    {choice.meatGain && <small>额外获得 {choice.meatGain} 块肉</small>}
                  </span>
                  <CostMarks delta={choice.delta} />
                </button>
              ))}
              <p className="hint">你只能看见代价落在哪，却不知道会有多重。</p>
            </div>
          </div>
          <aside className="memory"><span>{character.name}记得自己做过的事</span><p>{log.length ? log.join(" / ") : "雪会留下第一串脚印。"}</p></aside>
        </section>
      )}

      {screen === "consequence" && pending && (
        <section className="consequence panel">
          <p className="kicker">{character.name}的选择，随后变成这样</p>
          <h1>{pending.title}</h1>
          <ConsequenceIllustration scene={pending.illustration} />
          <div className="dialogue-card">
            <span className="dialogue-mark">“</span>
            <p>{pending.outcome}</p>
          </div>
          <div className="result-row">
            <span>此事留下的痕迹</span>
            <CostMarks delta={pending.delta} result />
          </div>
          {pending.peopleEvent && (
            <div className="people-consequence" role="status">
              <span>户册变动</span>
              <strong>{pending.peopleEvent}</strong>
              <button type="button" onClick={() => setHouseholdOpen(true)}>打开家底查看</button>
            </div>
          )}
          {pending.specialEvents?.map((event) => (
            <div className={`route-event route-event-${event.kind}`} role="status" key={event.title}>
              <span>特殊事件</span>
              <h2>{event.title}</h2>
              <p>{event.text}</p>
              <CostMarks delta={event.delta} result />
            </div>
          ))}
          {pending.item && (
            <div className="item-acquired" role="status">
              <span className="item-glint">获得道具</span>
              <strong>{pending.item}</strong>
              <p>它不会替你付出代价，但会让以后某个不存在的答案出现。</p>
            </div>
          )}
          <button className="primary" onClick={continueAfterConsequence}>继续往下活 <span>→</span></button>
        </section>
      )}

      {screen === "sacrifice" && (
        <section className="question-wrap sacrifice">
          <div className="question-grid">
            <article className="story-card">
              <p className="eyebrow">腊月 · 廿七夜</p>
              <h2>肉原来长在他身上</h2>
              <p>{character.name}把肉送回来，本想让邻居自己留着。推门后才看见，他正从腿上割下第二块肉。孩子死了，他说活着已经没有盼头；若还能让别人多活一顿，也算没有白熬这个冬天。现在的问题不是肉从哪里来，而是要不要把这个人带回家。</p>
              {flags.shelteredFugitive && <div className="item-card"><span>持有道具</span><strong>通缉令背面的暗号</strong><small>“活人不是户册上的数。”</small></div>}
            </article>
            <div className="choices">
              {sacrificeChoices.filter((choice) => !choice.requiresItem || flags.shelteredFugitive).map((choice, i) => (
                <button className={`choice choice-${tone(choice.delta)} ${choice.requiresItem ? "secret-choice" : ""}`} onClick={() => chooseSacrifice(choice, choice.requiresItem ? 2 : i)} key={choice.text}>
                  <span className="choice-index">0{i + 1}</span>
                  <span className="choice-copy"><strong>{choice.text.replaceAll("童睿", character.name)}</strong></span>
                  <CostMarks delta={choice.delta} />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {screen === "ending" && (
        <section className={`ending panel ending-${ending}`}>
          <p className="kicker">{ending === "collapse" || ending === "hatchet" ? "严冬没有等你回答完" : "你的测试已经结束"}</p>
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
          {ending === "hatchet" && <>
            <h1>称号：<em>最后一口</em></h1>
            <p className="ending-copy">屋里已经没有别人了。你叫了一遍每个人的名字，没有人回答。灶边没有粮，门外没有脚印，连小女孩的歌也停了。</p>
            <blockquote>你慢慢看向墙边那把劈柴的刀。游戏结束。</blockquote>
          </>}
          {ending === "returned" && <>
            <h1>称号：<em>归顺者</em></h1>
            <p className="ending-copy">粮多了一点，户册上的人数也变得好看。你走了很远，最后仍把一个人当成了一块能分配的东西。</p>
            <blockquote>一号线一直没有消失。它只是在路的尽头等你回来。</blockquote>
          </>}
          {ending === "despot" && <>
            <h1>称号：<em>乱世之狗</em></h1>
            <p className="ending-copy">童睿终于不再忍辱负重。村里最穷的人先学会躲着他，里正随后学会同他分账。官兵来到方头村时，没有推举他成为村子的意志，只递给他一条更结实的锁链。</p>
            <blockquote>你确实吃到了肉。只是后来，人们关门时防的已经不只是官府。</blockquote>
          </>}
          {ending === "victory" && <>
            <h1>称号：<em>方头不臣</em></h1>
            <p className="ending-copy">官兵撞上寨墙时，黑石寨的铁已经打成枪头，七日种下的粮已经分进每口锅。方头村没有等来救兵——方头村自己成了救兵。</p>
            <blockquote>县城第一次在册子上写下：此村不可轻取。</blockquote>
          </>}
          {ending !== "collapse" && ending !== "hatchet" && (
            <div className="unlock-reward">
              <span>{ending === "victory" ? "战胜官兵" : "通关记录"}</span>
              <strong>{ending === "victory" ? "袁豆豆的户册已经解锁" : "猎户户册的暗号已经记下"}</strong>
              <p>{ending === "victory" ? "下一轮可从角色轮廓中选择她。" : <>暗号是：<em>方头人</em></>}</p>
            </div>
          )}
          <div className="final-stats">
            {(Object.keys(resourceMeta) as Resource[]).map((key) => <span key={key}>{resourceMeta[key].label}<strong>{stats[key]}</strong></span>)}
          </div>
          <button className="primary" onClick={() => resetGame(false)}>再过一个冬天 <span>↻</span></button>
        </section>
      )}

      {screen === "village" && (
        <section className="village war-room">
          {leaderPrompt && (
            <div className="leader-oath" role="dialog" aria-modal="true" aria-label="成为方头村的意志">
              <span>第三条线 · 领导者</span>
              <h2>您成为了方头村的意志</h2>
              <p>人群里不知是谁先喊了一声，随后每个人都跟着重复：</p>
              <blockquote>“我们都是方头人。”</blockquote>
              <button type="button" onClick={() => setLeaderPrompt(false)}>接过方头村</button>
            </div>
          )}
          <div className="village-heading">
            <div><p className="eyebrow">方头村 · 备战</p><h1>{armyArrived ? "官兵已经到了。" : "所有人都在等你下令。"}</h1></div>
            <div className={`countdown ${armyArrived ? "arrived" : ""}`}><span>官兵抵达</span><strong>{armyArrived ? "今日" : `${8 - villageDay}日后`}</strong></div>
          </div>
          <div className="commander-dashboard">
            <div className="commander-portrait">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${import.meta.env.BASE_URL}${character.portrait}`} alt={`${character.name}的村庄指挥头像`} decoding="async" />
            </div>
            <div className="commander-identity">
              <span>方头村主事</span>
              <h2>{character.name}</h2>
              <p>{character.role} · 村略「{villagePolicies[selectedCharacter].name}」</p>
              <small>{policyAdopted ? "村略已经生效" : "村略尚未确立"}</small>
            </div>
            <div className="commander-resources" aria-label="全村公共资源">
              <span>公粮<strong>{stats.food}</strong><small>斗</small></span>
              <span>人口<strong>{stats.people}</strong><small>口</small></span>
              <span>民心<strong>{stats.hope}</strong><small>点</small></span>
              <span>公田<strong>{villageResources.farmland}</strong><small>片</small></span>
              <span>木材<strong>{villageResources.wood}</strong><small>车</small></span>
              <span>铁矿<strong>{villageResources.iron}</strong><small>筐</small></span>
              <span>寨防<strong>{villageResources.defense}</strong><small>级</small></span>
            </div>
          </div>
          <div className="war-layout">
            <div className="strategy-map" aria-label="方头村势力地图">
              <div className="territory territory-village"><small>我方</small><strong>方头村</strong><span>{stats.people}口 · 寨防{villageResources.defense}</span></div>
              <div className={`territory territory-farm ${villageResources.farmland ? "developed" : ""}`}><small>生产区</small><strong>河滩公田</strong><span>{villageResources.farmland ? `${villageResources.farmland}片已开垦` : "仍是荒地"}</span></div>
              <div className={`territory territory-mine ${strongholdState !== "hidden" ? "developed" : ""}`}><small>资源区</small><strong>北坡铁矿</strong><span>{strongholdState === "hidden" ? "山路未明" : `${villageResources.iron}筐露铁`}</span></div>
              <div className={`territory territory-stronghold state-${strongholdState}`}><small>{strongholdState === "captured" ? "我方" : "敌对"}</small><strong>{strongholdState === "hidden" ? "北山迷雾" : "黑石寨"}</strong><span>{strongholdState === "captured" ? "山寨已归方头村" : strongholdState === "found" ? "里正疑在寨中" : "等待巡查"}</span></div>
              <div className={`territory territory-road ${armyArrived ? "invaded" : ""}`}><small>官府</small><strong>县城官道</strong><span>{armyArrived ? "官兵压境" : `${8 - villageDay}日后抵达`}</span></div>
            </div>
            <aside className="command">
              {!armyArrived ? <>
                <p className="eyebrow">第{villageDay}日 · 下达命令</p>
                <p className="tile-detail">{villageNote}</p>
                {!policyAdopted && (
                  <div className="policy-card">
                    <span>{character.name}的村略</span>
                    <h2>{villagePolicies[selectedCharacter].name}</h2>
                    <p>{villagePolicies[selectedCharacter].detail}</p>
                    <button type="button" onClick={adoptPolicy}>确立村略</button>
                  </div>
                )}
                <div className="action-list">
                  {villageActions.map((action) => {
                    const disabled = action.id === "mine" && strongholdState === "hidden"
                      || action.id === "attack" && strongholdState !== "found"
                      || action.id === "drill" && (villageResources.wood < 2 || stats.food < 3);
                    return <button disabled={disabled} onClick={() => developVillage(action.id)} key={action.id}>
                      <strong>{action.label}</strong><small>{action.detail}</small>
                    </button>
                  })}
                </div>
              </> : <>
                <p className="eyebrow danger">没有下一道命令了</p>
                <h2>马蹄声停在村口</h2>
                <p className="tile-detail">{villageNote}</p>
                <div className="final-choice">
                  <button className="submit-army" onClick={() => faceArmy(false)}><strong>带领村民归顺</strong><small>交出名单、粮食与武器，求一条活路</small></button>
                  <button className="resist-army" onClick={() => faceArmy(true)}><strong>带领村民反抗</strong><small>不问代价，敲响最后一声锣</small></button>
                </div>
              </>}
            </aside>
          </div>
          <div className="village-bottom">
            <section className="village-roster">
              <div className="village-section-title"><span>全村户册</span><strong>{stats.people}人可用</strong></div>
              <div className="resident-grid">
                {villageRoster.map((resident, residentIndex) => (
                  <article className={`resident resident-${resident.status}`} key={`${resident.name}-${residentIndex}`}>
                    <span>{String(residentIndex + 1).padStart(2, "0")}</span>
                    <div><strong>{resident.name}</strong><small>{resident.status === "在村" ? resident.role : resident.status}</small></div>
                  </article>
                ))}
              </div>
            </section>
            <section className="village-history">
              <div className="village-section-title"><span>七日村志</span></div>
              {villageLog.map((entry) => <p key={entry}>{entry}</p>)}
            </section>
          </div>
        </section>
      )}

      {screen === "flash" && (
        <section className="flash-screen">
          <p>{character.name}举起手时，天地只剩一整片白。</p>
          <h1>第一天</h1>
          <span>门外有人敲门。里正摊开征粮令：朝廷有命，冬粮再加两成。</span>
          <button onClick={() => resetGame(true)}>再次睁开眼</button>
        </section>
      )}

      <footer><span>方头村志 · 冬卷 · 户主{character.name}</span><span>你看见的是数值，失去的是人。</span></footer>
    </main>
  );
}
