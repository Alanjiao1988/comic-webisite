'use strict';

const pad = (value) => String(value).padStart(2, '0');
const ROMAN_NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const toRoman = (value) => ROMAN_NUMERALS[value] || String(value);
const IMAGE_EXTENSION = 'jpg';
const pagePaths = (folder, count, series = 'seven-wonders') =>
  Array.from({ length: count }, (_, index) => `./assets/${series}/${folder}/page-${pad(index + 1)}.${IMAGE_EXTENSION}`);
const pagesWithCover = (cover, folder, count, series = 'seven-wonders') => [cover, ...pagePaths(folder, count, series)];

// PDF 合订本放在独立仓库 Alanjiao1988/comic-pdf：GitHub Pages 单站上限 1 GB，
// 378 MB 的 PDF 留在这里会吃掉一半余量，而它们只是"下载/打印"的次要入口，
// 不在阅读主路径上。下载总页：https://alanjiao1988.github.io/comic-pdf/
const PDF_SITE = 'https://alanjiao1988.github.io/comic-pdf/';
const pdfUrl = (series, book) => `${PDF_SITE}pdf/${series}/${book}.pdf`;

const LIBRARY = {
  updatedAt: '2026-06-22',
  series: [
    {
      id: 'seven-wonders',
      title: '世界七大奇迹',
      subtitle: '从启航到金字塔、空中花园、奥林匹亚、阿尔忒弥斯神庙、摩索拉斯陵墓、罗德岛巨像、亚历山大港灯塔与新的旅程，慢慢收集每一次探险。',
      label: '系列书架',
      books: [
        {
          id: 'voyage',
          title: '会醒来的奇迹地图',
          sequence: '第一章',
          summary: '奇迹不是魔法，而是人类把最难的事做成了。',
          cover: './assets/seven-wonders/voyage/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'voyage'),
          pages: pagesWithCover('./assets/seven-wonders/voyage/cover.jpg', 'voyage', 8),
        },
        {
          id: 'pyramids',
          title: '金字塔里的力之钥',
          sequence: '第二章',
          summary: '奇迹不是魔法，而是智慧、工具与合作。',
          cover: './assets/seven-wonders/pyramids/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'pyramids'),
          pages: pagesWithCover('./assets/seven-wonders/pyramids/cover.jpg', 'pyramids', 22),
        },
        {
          id: 'sky-garden',
          title: '会把水送上天空的花园',
          sequence: '第三章',
          summary: '腓尼基商人与水之匙，把孩子带进巴比伦空中花园的秘密。',
          cover: './assets/seven-wonders/sky-garden/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'sky-garden'),
          pages: pagesWithCover('./assets/seven-wonders/sky-garden/cover.jpg', 'sky-garden', 24),
        },
        {
          id: 'olympia',
          title: '奥林匹亚的光之匙',
          sequence: '第四章',
          summary: '奇迹不只来自力量，也来自观看。',
          cover: './assets/seven-wonders/olympia/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'olympia'),
          pages: pagesWithCover('./assets/seven-wonders/olympia/cover.jpg', 'olympia', 24),
        },
        {
          id: 'artemis-temple',
          title: '月光下的结构之匙',
          sequence: '第五章',
          summary: '奇迹不只来自美丽，也来自支撑。',
          cover: './assets/seven-wonders/artemis-temple/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'artemis-temple'),
          pages: pagesWithCover('./assets/seven-wonders/artemis-temple/cover.jpg', 'artemis-temple', 24),
        },
        {
          id: 'mausoleum',
          title: '让记忆站起来的陵墓',
          sequence: '第六章',
          summary: '摩索拉斯陵墓与记忆之匙，把想念变成可以被看见的形状。',
          cover: './assets/seven-wonders/mausoleum/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'mausoleum'),
          pages: pagesWithCover('./assets/seven-wonders/mausoleum/cover.jpg', 'mausoleum', 24),
        },
        {
          id: 'rhodes',
          title: '铜巨人与自由之匙',
          sequence: '第七章',
          summary: '罗德岛巨像与自由之匙，让孩子看见海风、工程与守护的力量。',
          cover: './assets/seven-wonders/rhodes/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'rhodes'),
          pages: pagesWithCover('./assets/seven-wonders/rhodes/cover.jpg', 'rhodes', 24),
        },
        {
          id: 'alexandria',
          title: '黑夜里的方向之匙',
          sequence: '第八章',
          summary: '亚历山大港灯塔与方向之匙，在黑夜和海风里点亮回家的路。',
          cover: './assets/seven-wonders/alexandria/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'alexandria'),
          pages: pagesWithCover('./assets/seven-wonders/alexandria/cover.jpg', 'alexandria', 24),
        },
        {
          id: 'new-journey',
          title: '星空指引新的旅程',
          sequence: '第九章',
          summary: '七把钥匙之后，星空地图指向新的旅程。',
          cover: './assets/seven-wonders/new-journey/cover.jpg',
          pdf: pdfUrl('seven-wonders', 'new-journey'),
          pages: pagesWithCover('./assets/seven-wonders/new-journey/cover.jpg', 'new-journey', 16),
        },
      ],
    },
    {
      id: 'ancient-egypt',
      title: '古文明穿越之旅 · 古埃及篇',
      subtitle: '西蒙、米拉、托比和诺诺穿越传送门来到尼罗河谷，跟随智慧之神托特，一卷一卷破解这片土地上的古老智慧。',
      label: '古埃及篇',
      books: [
        {
          id: 'nile-flood',
          title: '尼罗河的涨落',
          sequence: '第一卷',
          summary: '孩子们和托特一起在尼罗河边住下，用观察、刻度和星空找出洪水到来的规律。',
          cover: './assets/ancient-egypt/nile-flood/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'nile-flood'),
          pages: pagesWithCover('./assets/ancient-egypt/nile-flood/cover.jpg', 'nile-flood', 22, 'ancient-egypt'),
        },
        {
          id: 'land-survey',
          title: '土地的丈量',
          sequence: '第二卷',
          summary: '洪水退去后田界全消失，两户村民争得面红耳赤——12 节绳子拉出 3-4-5 直角，孩子们重新丈量田地。',
          cover: './assets/ancient-egypt/land-survey/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'land-survey'),
          pages: pagesWithCover('./assets/ancient-egypt/land-survey/cover.jpg', 'land-survey', 22, 'ancient-egypt'),
        },
        {
          id: 'pyramid-shadow',
          title: '测量金字塔',
          sequence: '第三卷',
          summary: '孩子们站在金字塔脚下抬头看不到顶——用一根木棍和它的影子量出了真高度。',
          cover: './assets/ancient-egypt/pyramid-shadow/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'pyramid-shadow'),
          pages: pagesWithCover('./assets/ancient-egypt/pyramid-shadow/cover.jpg', 'pyramid-shadow', 22, 'ancient-egypt'),
        },
        {
          id: 'hieroglyphs',
          title: '象形文字密码',
          sequence: '第四卷',
          summary: '为了读懂密室里的指引，孩子们进抄写学校学会象形文字和古埃及数字。',
          cover: './assets/ancient-egypt/hieroglyphs/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'hieroglyphs'),
          pages: pagesWithCover('./assets/ancient-egypt/hieroglyphs/cover.jpg', 'hieroglyphs', 22, 'ancient-egypt'),
        },
        {
          id: 'sky-calendar',
          title: '星空就是日历',
          sequence: '第五卷',
          summary: '孩子们爬上神庙顶端的观测台，跟着托特把星空读成一本一年 365 天的日历。',
          cover: './assets/ancient-egypt/sky-calendar/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'sky-calendar'),
          pages: pagesWithCover('./assets/ancient-egypt/sky-calendar/cover.jpg', 'sky-calendar', 22, 'ancient-egypt'),
        },
        {
          id: 'mummies-myths',
          title: '法老为什么要做木乃伊',
          sequence: '第六卷',
          summary: '在工匠村工坊里，孩子们跟年轻女祭司娜拉认识古埃及众神，理解为什么古人愿意花 70 天保存身体——因为爱与记忆要有归处。',
          cover: './assets/ancient-egypt/mummies-myths/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'mummies-myths'),
          pages: pagesWithCover('./assets/ancient-egypt/mummies-myths/cover.jpg', 'mummies-myths', 22, 'ancient-egypt'),
        },
        {
          id: 'tomb-secrets',
          title: '法老陵墓的秘密',
          sequence: '第七卷',
          summary: '在法老陵墓里破解对称机关，学会用几何与对称守护珍贵的记忆。',
          cover: './assets/ancient-egypt/tomb-secrets/cover.jpg',
          pdf: pdfUrl('ancient-egypt', 'tomb-secrets'),
          pages: pagesWithCover('./assets/ancient-egypt/tomb-secrets/cover.jpg', 'tomb-secrets', 22, 'ancient-egypt'),
        },
      ],
    },
    {
      id: 'two-rivers',
      title: '古文明穿越之旅 · 两河流域篇',
      subtitle: '西蒙、米拉、托比和诺诺穿越传送门来到底格里斯河与幼发拉底河之间，跟随泥板上的智者，破解人类最早的城市与文字。',
      label: '两河流域篇',
      books: [
        {
          id: 'uruk-first-city',
          title: '两条大河和最早的城市',
          sequence: '第一卷',
          summary: '孩子们跟着泥泥来到乌鲁克，用世界时间轴和城市线索解开“城市为什么会出现”的第一个谜题。',
          cover: './assets/two-rivers/uruk-first-city/cover.jpg',
          pdf: pdfUrl('two-rivers', 'uruk-first-city'),
          pages: pagesWithCover('./assets/two-rivers/uruk-first-city/cover.jpg', 'uruk-first-city', 22, 'two-rivers'),
        },
        {
          id: 'clay-tablet-counting',
          title: '泥板上的小钉子字',
          sequence: '第二卷',
          summary: '一张丢失的仓库清单让孩子们发现，楔形文字最早是为了记账和管理物品。',
          cover: './assets/two-rivers/clay-tablet-counting/cover.jpg',
          pdf: pdfUrl('two-rivers', 'clay-tablet-counting'),
          pages: pagesWithCover('./assets/two-rivers/clay-tablet-counting/cover.jpg', 'clay-tablet-counting', 22, 'two-rivers'),
        },
        {
          id: 'canal-salt-puzzle',
          title: '运河里的水路大作战',
          sequence: '第三卷',
          summary: '孩子们修复堵住的水渠，也看见长期灌溉带来的盐碱化，让文明的脆弱性第一次显现。',
          cover: './assets/two-rivers/canal-salt-puzzle/cover.jpg',
          pdf: pdfUrl('two-rivers', 'canal-salt-puzzle'),
          pages: pagesWithCover('./assets/two-rivers/canal-salt-puzzle/cover.jpg', 'canal-salt-puzzle', 22, 'two-rivers'),
        },
        {
          id: 'wheel-plow-animals',
          title: '会转的轮子和会拉车的牛',
          sequence: '第四卷',
          summary: '从陶轮、车轮到犁和驯化动物，孩子们破解“为什么转起来就省力”的发明谜题。',
          cover: './assets/two-rivers/wheel-plow-animals/cover.jpg',
          pdf: pdfUrl('two-rivers', 'wheel-plow-animals'),
          pages: pagesWithCover('./assets/two-rivers/wheel-plow-animals/cover.jpg', 'wheel-plow-animals', 22, 'two-rivers'),
        },
        {
          id: 'ziggurat-star-clock',
          title: '通向星星的阶梯塔',
          sequence: '第五卷',
          summary: '孩子们登上阶梯塔观察天空，发现巴比伦人的60进制、星座和时间观念仍留在今天的钟表里。',
          cover: './assets/two-rivers/ziggurat-star-clock/cover.jpg',
          pdf: pdfUrl('two-rivers', 'ziggurat-star-clock'),
          pages: pagesWithCover('./assets/two-rivers/ziggurat-star-clock/cover.jpg', 'ziggurat-star-clock', 22, 'two-rivers'),
        },
        {
          id: 'faraway-seal-market',
          title: '热闹集市的远方印章',
          sequence: '第六卷',
          summary: '一枚陌生印章把孩子们带进贸易谜题，也为后续印度河文明埋下伏笔。',
          cover: './assets/two-rivers/faraway-seal-market/cover.jpg',
          pdf: pdfUrl('two-rivers', 'faraway-seal-market'),
          pages: pagesWithCover('./assets/two-rivers/faraway-seal-market/cover.jpg', 'faraway-seal-market', 22, 'two-rivers'),
        },
        {
          id: 'laws-on-stone',
          title: '规则写在石头上',
          sequence: '第七卷',
          summary: '孩子们比较乌尔纳姆法典和汉谟拉比法典，理解法律如何从“写下来”开始慢慢追求更公平。',
          cover: './assets/two-rivers/laws-on-stone/cover.jpg',
          pdf: pdfUrl('two-rivers', 'laws-on-stone'),
          pages: pagesWithCover('./assets/two-rivers/laws-on-stone/cover.jpg', 'laws-on-stone', 22, 'two-rivers'),
        },
        {
          id: 'library-of-gilgamesh',
          title: '泥板图书馆和故事王',
          sequence: '第八卷',
          summary: '在亚述巴尼拔图书馆里，孩子们找到《吉尔伽美什史诗》，看见故事如何保存、传播、失传又被重新读懂。',
          cover: './assets/two-rivers/library-of-gilgamesh/cover.jpg',
          pdf: pdfUrl('two-rivers', 'library-of-gilgamesh'),
          pages: pagesWithCover('./assets/two-rivers/library-of-gilgamesh/cover.jpg', 'library-of-gilgamesh', 22, 'two-rivers'),
        },
      ],
    },
    {
      id: 'indus-valley',
      title: '古文明穿越之旅 · 古印度篇',
      subtitle: '西蒙、米拉、托比和诺诺接续两河篇的远方方形印章，来到印度河流域，跟随穆罗和米娜瓦探索摩亨佐-达罗、哈拉帕与古城里的工程智慧。',
      label: '古印度篇',
      books: [
        {
          id: 'twin-cities-seal-portal',
          title: '方印开启双子城',
          sequence: '第一卷',
          summary: '两河篇留下的方形印章发光，孩子们来到印度河边，第一次认识摩亨佐-达罗和哈拉帕的上城与下城。',
          cover: './assets/indus-valley/twin-cities-seal-portal/cover.jpg',
          pdf: pdfUrl('indus-valley', 'twin-cities-seal-portal'),
          pages: pagesWithCover('./assets/indus-valley/twin-cities-seal-portal/cover.jpg', 'twin-cities-seal-portal', 22, 'indus-valley'),
        },
        {
          id: 'brick-drain-city',
          title: '会排水的泥砖城市',
          sequence: '第二卷',
          summary: '标准烧砖、网格街道、家用水井和覆盖排水沟，让孩子们看见城市规划怎样照顾公共卫生。',
          cover: './assets/indus-valley/brick-drain-city/cover.jpg',
          pdf: pdfUrl('indus-valley', 'brick-drain-city'),
          pages: pagesWithCover('./assets/indus-valley/brick-drain-city/cover.jpg', 'brick-drain-city', 22, 'indus-valley'),
        },
        {
          id: 'unread-seal-script',
          title: '读不懂的方形印章',
          sequence: '第三卷',
          summary: '方形印章和印度河文字至今未被解读，孩子们学会区分\'证据\'与\'猜测\'。',
          cover: './assets/indus-valley/unread-seal-script/cover.jpg',
          pdf: pdfUrl('indus-valley', 'unread-seal-script'),
          pages: pagesWithCover('./assets/indus-valley/unread-seal-script/cover.jpg', 'unread-seal-script', 22, 'indus-valley'),
        },
        {
          id: 'weights-bead-workshop',
          title: '砝码和串珠工坊',
          sequence: '第四卷',
          summary: '标准砝码、度量衡和红玉髓串珠工坊，把贸易前的\'量一量\'变成可见的数学游戏。',
          cover: './assets/indus-valley/weights-bead-workshop/cover.jpg',
          pdf: pdfUrl('indus-valley', 'weights-bead-workshop'),
          pages: pagesWithCover('./assets/indus-valley/weights-bead-workshop/cover.jpg', 'weights-bead-workshop', 22, 'indus-valley'),
        },
        {
          id: 'sea-route-to-ur',
          title: '单峰牛印章去远方',
          sequence: '第五卷',
          summary: '从河港到海湾，孩子们追踪一枚单峰牛 / 独角兽印章怎样经过远途贸易来到两河的乌尔。',
          cover: './assets/indus-valley/sea-route-to-ur/cover.jpg',
          pdf: pdfUrl('indus-valley', 'sea-route-to-ur'),
          pages: pagesWithCover('./assets/indus-valley/sea-route-to-ur/cover.jpg', 'sea-route-to-ur', 22, 'indus-valley'),
        },
        {
          id: 'children-toys-cart',
          title: '孩子们的玩具车',
          sequence: '第六卷',
          summary: '动物玩具、双轮小车、弹珠和跳格子游戏，让孩子们看见古城里的儿童也会玩、会想象、会学习。',
          cover: './assets/indus-valley/children-toys-cart/cover.jpg',
          pdf: pdfUrl('indus-valley', 'children-toys-cart'),
          pages: pagesWithCover('./assets/indus-valley/children-toys-cart/cover.jpg', 'children-toys-cart', 22, 'indus-valley'),
        },
        {
          id: 'river-changes-clue',
          title: '河流改道的告别谜',
          sequence: '第七卷',
          summary: '印度河文明的衰落没有单一答案；河流改道、气候变化和城市网络改变，让人们把文化带向新的地方。',
          cover: './assets/indus-valley/river-changes-clue/cover.jpg',
          pdf: pdfUrl('indus-valley', 'river-changes-clue'),
          pages: pagesWithCover('./assets/indus-valley/river-changes-clue/cover.jpg', 'river-changes-clue', 23, 'indus-valley'),
        },
      ],
    },
    {
      id: 'ancient-wars',
      title: '古文明穿越之旅 · 古代战争篇',
      subtitle: '西蒙、米拉、托比和诺诺穿越美吉多、卡迭石、特洛伊、牧野、赤壁等十五场跨文明经典战役。每到一处，孩子们先靠自己的旅行笔记、地图和观察能力认清时代与地点，再以"从远方爱琴海来的小客人、小谋士"自我介绍，逐步获得历史人物信任。他们不是去打仗，而是当观察者和小帮手，在历史本来就会发生的关键处轻轻推一把，读懂战争背后的智慧、勇气、后勤与人心，更明白战争的代价和和平的可贵。',
      label: '古代战争篇',
      books: [
        {
          id: 'megiddo-first-record',
          title: '最早写进史书的那一仗',
          sequence: '第一卷',
          summary: '孩子们再次穿越到古埃及，偶遇法老图特摩斯三世的大军、自我介绍后成为小谋士，在美吉多城下发现这是人类最早被详细记录下来的战役。',
          cover: './assets/ancient-wars/megiddo-first-record/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'megiddo-first-record'),
          pages: pagesWithCover('./assets/ancient-wars/megiddo-first-record/cover.jpg', 'megiddo-first-record', 30, 'ancient-wars'),
        },
        {
          id: 'kadesh-first-treaty',
          title: '打成平手之后的和平约定',
          sequence: '第二卷',
          summary: '在埃及与赫梯的卡迭石之战后，孩子们帮忙抄写并传递人类已知最早的和平条约。',
          cover: './assets/ancient-wars/kadesh-first-treaty/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'kadesh-first-treaty'),
          pages: pagesWithCover('./assets/ancient-wars/kadesh-first-treaty/cover.jpg', 'kadesh-first-treaty', 22, 'ancient-wars'),
        },
        {
          id: 'trojan-horse',
          title: '肚子里藏着秘密的大木马',
          sequence: '第三卷',
          summary: '在传说中的特洛伊城下，孩子们看懂了那只大木马的计谋，也学会了不要轻易相信‘天上掉下来的礼物’。',
          cover: './assets/ancient-wars/trojan-horse/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'trojan-horse'),
          pages: pagesWithCover('./assets/ancient-wars/trojan-horse/cover.jpg', 'trojan-horse', 24, 'ancient-wars'),
        },
        {
          id: 'muye-hearts',
          title: '人心比兵器更厉害',
          sequence: '第四卷',
          summary: '在中国的牧野之战，孩子们既见证了周武王‘前徒倒戈’的真实胜利，又学会了分清《封神演义》里的哪吒、雷震子与历史上的吕尚、利簋。',
          cover: './assets/ancient-wars/muye-hearts/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'muye-hearts'),
          pages: pagesWithCover('./assets/ancient-wars/muye-hearts/cover.jpg', 'muye-hearts', 30, 'ancient-wars'),
        },
        {
          id: 'chengpu-retreat',
          title: '退一步反而赢了',
          sequence: '第五卷',
          summary: '在晋楚城濮之战，孩子们看晋文公‘退避三舍’守信用计，懂得守诺言也是一种智慧。',
          cover: './assets/ancient-wars/chengpu-retreat/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'chengpu-retreat'),
          pages: pagesWithCover('./assets/ancient-wars/chengpu-retreat/cover.jpg', 'chengpu-retreat', 22, 'ancient-wars'),
        },
        {
          id: 'cyrus-babylon',
          title: '不流一滴血进城',
          sequence: '第六卷',
          summary: '波斯王居鲁士兵不血刃拿下巴比伦，孩子们见识到聪明和宽容也能赢得胜利。',
          cover: './assets/ancient-wars/cyrus-babylon/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'cyrus-babylon'),
          pages: pagesWithCover('./assets/ancient-wars/cyrus-babylon/cover.jpg', 'cyrus-babylon', 23, 'ancient-wars'),
        },
        {
          id: 'marathon-runner',
          title: '一路跑回家报信的人',
          sequence: '第七卷',
          summary: '在希腊的马拉松平原，孩子们陪着报信的人长跑送捷报，知道了‘马拉松’长跑的由来。',
          cover: './assets/ancient-wars/marathon-runner/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'marathon-runner'),
          pages: pagesWithCover('./assets/ancient-wars/marathon-runner/cover.jpg', 'marathon-runner', 22, 'ancient-wars'),
        },
        {
          id: 'thermopylae-pass',
          title: '山口里挡住千军万马',
          sequence: '第八卷',
          summary: '在温泉关狭窄的山口，孩子们明白合适的地形能让少数人挡住大军，也读懂了勇气与代价。',
          cover: './assets/ancient-wars/thermopylae-pass/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'thermopylae-pass'),
          pages: pagesWithCover('./assets/ancient-wars/thermopylae-pass/cover.jpg', 'thermopylae-pass', 22, 'ancient-wars'),
        },
        {
          id: 'salamis-strait',
          title: '把大船引进窄海湾',
          sequence: '第九卷',
          summary: '在萨拉米斯海战，孩子们先帮雅典人把家人安全渡到岛上，再看地米斯托克利用狭窄的海湾以小胜大，懂得选对地方、齐心听信号、先护好家人，比力气大更重要。',
          cover: './assets/ancient-wars/salamis-strait/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'salamis-strait'),
          pages: pagesWithCover('./assets/ancient-wars/salamis-strait/cover.jpg', 'salamis-strait', 22, 'ancient-wars'),
        },
        {
          id: 'guiling-rescue-zhao',
          title: '不去救赵，先去打魏',
          sequence: '第十卷',
          summary: '孙膑‘围魏救赵’，孩子们学会遇到难题时换个角度，攻其必救。',
          cover: './assets/ancient-wars/guiling-rescue-zhao/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'guiling-rescue-zhao'),
          pages: pagesWithCover('./assets/ancient-wars/guiling-rescue-zhao/cover.jpg', 'guiling-rescue-zhao', 24, 'ancient-wars'),
        },
        {
          id: 'gaugamela-formation',
          title: '排好队形的大决战',
          sequence: '第十一卷',
          summary: '在高加米拉，孩子们用天文知识安抚月食恐慌、看亚历山大用纪律和巧妙的队形以少胜多对阵庞大的波斯军，懂得配合比人多更重要；还认识了少年亚历山大与战后的希腊化文明交流。',
          cover: './assets/ancient-wars/gaugamela-formation/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'gaugamela-formation'),
          pages: pagesWithCover('./assets/ancient-wars/gaugamela-formation/cover.jpg', 'gaugamela-formation', 26, 'ancient-wars'),
        },
        {
          id: 'kalinga-ashoka',
          title: '国王为什么放下了刀',
          sequence: '第十二卷',
          summary: '羯陵伽之战后，孩子们用‘三色陶片·安心角’帮救济长者倾听失去家园的人，也见证强大的阿育王看见痛苦后放下了刀。',
          cover: './assets/ancient-wars/kalinga-ashoka/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'kalinga-ashoka'),
          pages: pagesWithCover('./assets/ancient-wars/kalinga-ashoka/cover.jpg', 'kalinga-ashoka', 26, 'ancient-wars'),
        },
        {
          id: 'changping-supply',
          title: '不能只会纸上谈兵',
          sequence: '第十三卷',
          summary: '孩子们先在邯郸听完璧归赵、将相和、马服君赵奢的故事，认识赵国群英，再到长平后方帮普通士兵写竹简家书，看到智慧、团结、实战经验与粮道人心如何决定一场战役。',
          cover: './assets/ancient-wars/changping-supply/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'changping-supply'),
          pages: pagesWithCover('./assets/ancient-wars/changping-supply/cover.jpg', 'changping-supply', 30, 'ancient-wars'),
        },
        {
          id: 'cannae-crescent',
          title: '弯月一样的包围圈',
          sequence: '第十四卷',
          summary: '在坎尼会战，孩子们看汉尼拔用‘新月阵’以少围多，惊叹于巧妙的战术设计。',
          cover: './assets/ancient-wars/cannae-crescent/cover.jpg',
          pdf: pdfUrl('ancient-wars', 'cannae-crescent'),
          pages: pagesWithCover('./assets/ancient-wars/cannae-crescent/cover.jpg', 'cannae-crescent', 24, 'ancient-wars'),
        },
        {
          id: 'red-cliffs-wind',
          title: '借来的一阵东风',
          sequence: '第十五卷',
          summary: '在赤壁之战，孩子们靠\'同舟共济\'帮孙刘两营合成一条心、修好漏船同渡，远远看懂连环船的破绽与自然刮起的东南风，懂得团结合作、以弱胜强，也学会分清《三国演义》的精彩故事与真实历史。',
          cover: './assets/ancient-wars/red-cliffs-wind/cover.jpg',
          pdf: null,
          pages: pagesWithCover('./assets/ancient-wars/red-cliffs-wind/cover.jpg', 'red-cliffs-wind', 26, 'ancient-wars'),
        },
      ],
    },
  ],
};

const STORAGE_KEY = 'comic-reader-state-v1';
const TURN_DURATION = 1500;
const PRELOAD_AHEAD = 5;
const PRELOAD_BEHIND = 1;
const SERIES_TITLE_PREFIX = '古文明穿越之旅';

const els = {};
const preloadCache = new Map();
const warmedBooks = new Set();
let serviceWorkerRegistration = null;
let renderedThumbnailBookKey = '';
let pageTurnTimer = null;
let shelfScrollDrag = null;
let suppressStageClick = false;
let shelfTouchPan = null;
let suppressShelfClick = false;
let wheelTurnAccumulator = 0;
let wheelTurnDirection = 0;
let wheelTurnLocked = false;
let wheelTurnResetTimer = null;
const state = {
  activeSeriesId: 'seven-wonders',
  activeBookId: 'voyage',
  pageIndex: 0,
  view: 'shelf',
  sidebarOpen: false,
  animating: false,
  pointerStart: null,
};

function $(id) {
  return document.getElementById(id);
}

function currentSeries() {
  return LIBRARY.series.find((series) => series.id === state.activeSeriesId) || LIBRARY.series[0];
}

function currentBook() {
  const series = currentSeries();
  return series.books.find((book) => book.id === state.activeBookId) || series.books[0];
}

function splitSeriesTitle(series) {
  const title = series.title || '';
  const prefixPattern = new RegExp(`^${SERIES_TITLE_PREFIX}\\s*[·・]\\s*(.+)$`);
  const match = title.match(prefixPattern);
  if (match) {
    return { kicker: SERIES_TITLE_PREFIX, title: match[1] };
  }
  return { kicker: series.label || '系列书架', title };
}

function seriesDisplayTitle(series) {
  return splitSeriesTitle(series).title;
}

function seriesKicker(series) {
  return splitSeriesTitle(series).kicker;
}

function activeBookIndex(series = currentSeries()) {
  const index = series.books.findIndex((book) => book.id === state.activeBookId);
  return index >= 0 ? index : 0;
}

function clampPage(index, book = currentBook()) {
  return Math.max(0, Math.min(index, book.pages.length - 1));
}

function pageIndexFromRoute(value, book) {
  const pageNumber = Number.parseInt(value, 10);
  if (!Number.isFinite(pageNumber)) return 0;
  return clampPage(pageNumber - 1, book);
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      activeSeriesId: state.activeSeriesId,
      activeBookId: state.activeBookId,
      pageIndex: state.pageIndex,
      view: state.view,
    }),
  );
}

function restoreState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!saved || typeof saved !== 'object') return;
    const series = LIBRARY.series.find((item) => item.id === saved.activeSeriesId);
    const book = series?.books.find((item) => item.id === saved.activeBookId);
    if (series && book) {
      state.activeSeriesId = series.id;
      state.activeBookId = book.id;
      state.pageIndex = clampPage(Number.isInteger(saved.pageIndex) ? saved.pageIndex : 0, book);
      state.view = saved.view === 'reader' ? 'reader' : 'shelf';
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function applyHashRoute() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!hash || hash === 'library') return;
  const [seriesId, bookId, pageRaw] = hash.split('/');
  const series = LIBRARY.series.find((item) => item.id === seriesId);
  const book = series?.books.find((item) => item.id === bookId);
  if (!series || !book) return;
  state.activeSeriesId = series.id;
  state.activeBookId = book.id;
  state.pageIndex = pageRaw ? pageIndexFromRoute(pageRaw, book) : 0;
  state.view = 'reader';
}

function updateHash() {
  if (state.view === 'shelf') {
    history.replaceState(null, '', '#library');
    return;
  }
  const hash = `#${state.activeSeriesId}/${state.activeBookId}/${state.pageIndex + 1}`;
  history.replaceState(null, '', hash);
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove('is-visible'), 1300);
}

function connectionSavesData() {
  return navigator.connection?.saveData === true;
}

function runWhenIdle(callback, timeout = 1000) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(callback, { timeout });
    return;
  }
  window.setTimeout(callback, Math.min(timeout, 250));
}

function preloadImage(src, fetchPriority = 'auto') {
  if (!src) return Promise.resolve();
  if (preloadCache.has(src)) return preloadCache.get(src);

  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    if ('fetchPriority' in img) img.fetchPriority = fetchPriority;
    img.onload = () => resolve(src);
    img.onerror = () => reject(new Error(`Image failed to load: ${src}`));
    img.src = src;
    if (img.complete && img.naturalWidth > 0) resolve(src);
  }).catch((error) => {
    preloadCache.delete(src);
    throw error;
  });

  preloadCache.set(src, promise);
  return promise;
}

function preloadPageIndexes(book, indexes, fetchPriority = 'low') {
  const urls = [...new Set(indexes)]
    .filter((index) => index >= 0 && index < book.pages.length)
    .map((index) => book.pages[index]);

  return Promise.allSettled(urls.map((url) => preloadImage(url, fetchPriority)));
}

function readingWindowIndexes(book, pageIndex = state.pageIndex) {
  const indexes = [pageIndex];
  for (let index = 1; index <= PRELOAD_AHEAD; index += 1) indexes.push(pageIndex + index);
  for (let index = 1; index <= PRELOAD_BEHIND; index += 1) indexes.push(pageIndex - index);
  return indexes.filter((index) => index >= 0 && index < book.pages.length);
}

function preloadReadingWindow(book = currentBook()) {
  return preloadPageIndexes(book, readingWindowIndexes(book), 'high');
}

function sendCacheUrlsToServiceWorker(urls) {
  if (!('serviceWorker' in navigator)) return;
  const worker = navigator.serviceWorker.controller || serviceWorkerRegistration?.active;
  if (!worker) return;
  worker.postMessage({ type: 'CACHE_URLS', urls });
}

function sendBookToServiceWorker(book) {
  // book.pdf is cross-origin now (it lives on the comic-pdf site), so it is
  // deliberately not warmed: the SW skips cross-origin requests anyway, and
  // pre-fetching a ~9 MB PDF nobody asked for would just waste iPad bandwidth.
  sendCacheUrlsToServiceWorker([book.cover, ...book.pages].filter(Boolean));
}

function warmBookInBackground(book, startIndex = 0) {
  if (!book || warmedBooks.has(book.id) || connectionSavesData()) return;
  warmedBooks.add(book.id);
  sendBookToServiceWorker(book);

  const orderedIndexes = Array.from({ length: book.pages.length }, (_, index) => (startIndex + index) % book.pages.length);
  let cursor = 0;

  const warmNextBatch = () => {
    const batch = orderedIndexes.slice(cursor, cursor + 2);
    cursor += batch.length;
    preloadPageIndexes(book, batch, 'low').finally(() => {
      if (cursor < orderedIndexes.length) runWhenIdle(warmNextBatch, 1400);
    });
  };

  runWhenIdle(warmNextBatch, 1200);
}

function warmBookStart(book) {
  if (!book || connectionSavesData()) return;
  preloadPageIndexes(book, [0, 1, 2, 3], 'low');
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((registration) => {
        serviceWorkerRegistration = registration;
        if (state.view === 'reader') sendBookToServiceWorker(currentBook());
      })
      .catch(() => {});
  });
}

function setSidebar(open) {
  state.sidebarOpen = open;
  els.appShell.classList.toggle('sidebar-is-open', open);
  els.scrim.hidden = !open;
}

function isDrawerSidebar() {
  return window.matchMedia?.('(max-width: 1190px)').matches ?? false;
}

function cancelPageTurn() {
  resetWheelTurnState();
  if (pageTurnTimer) {
    window.clearTimeout(pageTurnTimer);
    pageTurnTimer = null;
  }
  state.animating = false;
  state.pointerStart = null;
  els.pageStack.querySelectorAll('.page-turn-layer').forEach((layer) => layer.remove());
  els.pageImage.classList.remove('is-hidden');
  els.imageLoader.classList.remove('is-visible');
}

function scrollSeriesTabIntoView(seriesId = state.activeSeriesId, behavior = 'smooth') {
  requestAnimationFrame(() => {
    els.seriesTabs
      ?.querySelector(`[data-series-toggle="${seriesId}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior });
  });
}

function scrollBookCardIntoView(bookId = state.activeBookId, behavior = 'smooth') {
  requestAnimationFrame(() => {
    els.bookGrid
      ?.querySelector(`[data-book-card="${bookId}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior });
  });
}

function clampRatio(value) {
  return Math.max(0, Math.min(1, value));
}

function shelfBookIndexFromScrollRatio(ratio, series = currentSeries()) {
  return Math.max(0, Math.min(series.books.length - 1, Math.round(ratio * (series.books.length - 1))));
}

function shelfScrollRatioFromBookIndex(index, series = currentSeries()) {
  return series.books.length <= 1 ? 0 : index / (series.books.length - 1);
}

function shelfScrollLabel(index, series = currentSeries()) {
  const book = series.books[index];
  if (!book) return '';
  return `${index + 1} / ${series.books.length} · ${book.sequence} · ${book.title}`;
}

function updateShelfScrollThumb(ratio, index = shelfBookIndexFromScrollRatio(ratio)) {
  if (els.shelfScrollRail.hidden) return;
  const series = currentSeries();
  const safeIndex = Math.max(0, Math.min(index, series.books.length - 1));
  const label = shelfScrollLabel(safeIndex, series);
  els.shelfScrollLabel.textContent = String(safeIndex + 1);
  els.shelfScrollThumb.setAttribute('aria-valuemin', '1');
  els.shelfScrollThumb.setAttribute('aria-valuemax', String(series.books.length));
  els.shelfScrollThumb.setAttribute('aria-valuenow', String(safeIndex + 1));
  els.shelfScrollThumb.setAttribute('aria-valuetext', label);
  els.shelfScrollThumb.title = label;

  requestAnimationFrame(() => {
    const railHeight = els.shelfScrollRail.clientHeight;
    const thumbHeight = els.shelfScrollThumb.offsetHeight;
    const maxTop = Math.max(0, railHeight - thumbHeight);
    els.shelfScrollThumb.style.top = `${Math.round(clampRatio(ratio) * maxTop)}px`;
  });
}

function updateShelfScrollRail() {
  const canUseRail = state.view === 'shelf' && currentSeries().books.length > 1;
  els.shelfScrollRail.hidden = !canUseRail;
  if (canUseRail) updateShelfScrollThumbFromScroll();
}

function updateShelfScrollThumbFromScroll() {
  if (shelfScrollDrag || els.shelfScrollRail.hidden) return;
  const maxScroll = Math.max(0, els.shelfView.scrollHeight - els.shelfView.clientHeight);
  const ratio = maxScroll > 0
    ? els.shelfView.scrollTop / maxScroll
    : shelfScrollRatioFromBookIndex(activeBookIndex());
  updateShelfScrollThumb(ratio);
}

function scrollShelfToRatio(ratio) {
  const safeRatio = clampRatio(ratio);
  const maxScroll = Math.max(0, els.shelfView.scrollHeight - els.shelfView.clientHeight);
  // Proportional mapping: the thumb ratio drives scrollTop 1:1, so the extremes
  // are always exact — ratio 0 fully reveals the heading + first row, ratio 1
  // fully reveals the last row. The previous discrete book-index snapping fought
  // the multi-column grid and could never reliably return to the very top.
  els.shelfView.scrollTop = maxScroll > 0 ? safeRatio * maxScroll : 0;
  const index = shelfBookIndexFromScrollRatio(safeRatio);
  updateShelfScrollThumb(safeRatio, index);
  return index;
}

function shelfRatioFromRailPointer(event) {
  const railRect = els.shelfScrollRail.getBoundingClientRect();
  const thumbHeight = els.shelfScrollThumb.offsetHeight || 58;
  const y = event.clientY - railRect.top - thumbHeight / 2;
  return clampRatio(y / Math.max(1, railRect.height - thumbHeight));
}

function beginShelfScrollDrag(event) {
  if (els.shelfScrollRail.hidden) return;
  event.preventDefault();
  shelfScrollDrag = { pointerId: event.pointerId };
  els.shelfScrollRail.classList.add('is-dragging');
  scrollShelfToRatio(shelfRatioFromRailPointer(event));
}

function moveShelfScrollDrag(event) {
  if (!shelfScrollDrag) return;
  event.preventDefault();
  scrollShelfToRatio(shelfRatioFromRailPointer(event));
}

function endShelfScrollDrag(event) {
  if (!shelfScrollDrag) return;
  event.preventDefault();
  scrollShelfToRatio(shelfRatioFromRailPointer(event));
  shelfScrollDrag = null;
  els.shelfScrollRail.classList.remove('is-dragging');
  // The rail is a scroll affordance, not a book selector. We intentionally do
  // NOT mutate state.activeBookId or call render() here. render() rebuilds
  // bookGrid.innerHTML, which resets the shelf-view scrollTop back to 0 on every
  // release, and it also reassigns state.activeBookId (a spurious selection
  // change just from scrolling). The previous code masked the scroll reset by
  // calling scrollBookCardIntoView() afterwards, but for any top-row book
  // (everything except book 0 in a multi-column grid) scrollIntoView({block:
  // 'nearest'}) snaps the card flush to the container top and pushes the shelf
  // heading off-screen -- the reported "cannot fully return to the top" bug.
  // Keeping the dragged scrollTop and only re-syncing the thumb makes the rail
  // behave like a true proportional scrollbar (ratio 0 -> top with the heading
  // and first row fully visible, ratio 1 -> bottom).
  updateShelfScrollThumbFromScroll();
}

function cancelShelfScrollDrag() {
  if (!shelfScrollDrag) return;
  shelfScrollDrag = null;
  els.shelfScrollRail.classList.remove('is-dragging');
  updateShelfScrollThumbFromScroll();
}

function beginShelfTouchPan(event) {
  if (state.view !== 'shelf' || event.pointerType === 'mouse') return;
  if (event.pointerType === 'touch' && 'ontouchstart' in window) return;
  if (event.target.closest?.('.shelf-scroll-rail')) return;
  shelfTouchPan = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    scrollTop: els.shelfView.scrollTop,
    moved: false,
  };
}

function beginShelfNativeTouchPan(event) {
  if (state.view !== 'shelf' || event.touches.length !== 1) return;
  if (event.target.closest?.('.shelf-scroll-rail')) return;
  const touch = event.touches[0];
  shelfTouchPan = {
    pointerId: touch.identifier,
    x: touch.clientX,
    y: touch.clientY,
    scrollTop: els.shelfView.scrollTop,
    moved: false,
    nativeTouch: true,
  };
}

function moveShelfTouchPan(event) {
  if (!shelfTouchPan || event.pointerId !== shelfTouchPan.pointerId) return;
  moveShelfTouchPanByPoint(event.clientX, event.clientY, event);
}

function findChangedTouch(event) {
  if (!shelfTouchPan) return null;
  for (let index = 0; index < event.changedTouches.length; index += 1) {
    const touch = event.changedTouches[index];
    if (touch.identifier === shelfTouchPan.pointerId) return touch;
  }
  return null;
}

function moveShelfNativeTouchPan(event) {
  const touch = findChangedTouch(event);
  if (!touch) return;
  moveShelfTouchPanByPoint(touch.clientX, touch.clientY, event);
}

function moveShelfTouchPanByPoint(clientX, clientY, event) {
  const dy = clientY - shelfTouchPan.y;
  const xDelta = clientX - shelfTouchPan.x;
  if (!shelfTouchPan.moved) {
    if (Math.abs(dy) < 8 || Math.abs(dy) < Math.abs(xDelta) * 1.2) return;
    shelfTouchPan.moved = true;
    suppressShelfClick = true;
  }
  event.preventDefault();
  els.shelfView.scrollTop = shelfTouchPan.scrollTop - dy;
  updateShelfScrollThumbFromScroll();
}

function endShelfTouchPan(event) {
  if (!shelfTouchPan || event.pointerId !== shelfTouchPan.pointerId) return;
  endShelfTouchPanState();
}

function endShelfNativeTouchPan(event) {
  if (!findChangedTouch(event)) return;
  endShelfTouchPanState();
}

function endShelfTouchPanState() {
  const moved = shelfTouchPan.moved;
  shelfTouchPan = null;
  if (!moved) return;
  window.setTimeout(() => {
    suppressShelfClick = false;
  }, 300);
}

function cancelShelfTouchPan() {
  shelfTouchPan = null;
  suppressShelfClick = false;
}

function renderSidebar() {
  els.seriesTabs.innerHTML = LIBRARY.series
    .map((item, index) => {
      const isActive = item.id === state.activeSeriesId;
      const displayTitle = seriesDisplayTitle(item);
      const kicker = seriesKicker(item);
      return `
        <button class="series-tab ${isActive ? 'is-active' : ''}" type="button" data-series-toggle="${item.id}" role="tab" aria-selected="${isActive}">
          <span class="series-title">
            <span class="series-copy">
              <strong>${toRoman(index + 1)}. ${displayTitle}</strong>
              <em>${kicker}</em>
            </span>
          </span>
          <small>${item.books.length} 本</small>
        </button>
      `;
    })
    .join('');
}

function renderShelf() {
  const series = currentSeries();
  els.shelfEyebrow.textContent = seriesKicker(series);
  els.shelfHeading.textContent = seriesDisplayTitle(series);
  els.shelfCount.textContent = `${series.books.length} 本漫画书`;
  els.bookGrid.innerHTML = series.books
    .map(
      (book) => `
        <article class="book-card ${book.id === state.activeBookId ? 'is-current' : ''}" data-book-card="${book.id}">
          <button class="cover-button" type="button" data-open-book="${book.id}" aria-label="阅读${book.title}">
            <img src="${book.cover}" alt="${book.title}封面" loading="eager" decoding="async" />
          </button>
          <div class="book-card-body">
            <p>${book.sequence} · ${book.pages.length} 页</p>
            <h3>${book.title}</h3>
            <span>${book.summary}</span>
          </div>
          <div class="book-card-actions">
            <button class="primary-button" type="button" data-open-book="${book.id}">
              <span aria-hidden="true">▶</span>
              <span>开始阅读</span>
            </button>
            ${book.pdf ? `<a class="ghost-link" href="${book.pdf}" target="_blank" rel="noreferrer">PDF</a>` : ''}
          </div>
        </article>
      `,
    )
    .join('');
}

function renderTopbar() {
  const series = currentSeries();
  const book = currentBook();
  els.seriesName.textContent = seriesDisplayTitle(series);
  els.currentBookTitle.textContent = state.view === 'reader' ? book.title : '漫画书架';
  if (book.pdf) els.pdfButton.href = book.pdf;
  els.pdfButton.classList.toggle('is-hidden', state.view !== 'reader' || !book.pdf);
  els.shelfButton.classList.toggle('is-hidden', state.view !== 'reader');
}

function renderThumbnails() {
  const book = currentBook();
  const bookKey = `${state.activeSeriesId}/${book.id}`;
  if (renderedThumbnailBookKey !== bookKey) {
    els.thumbnailStrip.innerHTML = book.pages
      .map(
        (page, index) => `
          <button class="thumb-button" type="button" data-page="${index}" aria-label="第${index + 1}页">
            <img src="${page}" alt="" loading="lazy" decoding="async" />
            <span>${index + 1}</span>
          </button>
        `,
      )
      .join('');
    renderedThumbnailBookKey = bookKey;
  }

  els.thumbnailStrip.querySelectorAll('.thumb-button').forEach((button) => {
    const active = Number(button.dataset.page) === state.pageIndex;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-current', active ? 'page' : 'false');
  });

  const activeThumb = els.thumbnailStrip.querySelector('.thumb-button.is-active');
  activeThumb?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' });
}

function updateReaderControls() {
  const book = currentBook();
  els.bookKicker.textContent = book.sequence;
  els.readerTitle.textContent = book.title;
  els.pageBadge.textContent = `${state.pageIndex + 1} / ${book.pages.length}`;
  els.pageSlider.max = String(book.pages.length);
  els.pageSlider.value = String(state.pageIndex + 1);
  els.prevButton.disabled = state.pageIndex === 0;
  els.nextButton.disabled = state.pageIndex === book.pages.length - 1;
  els.prevHotspot.disabled = state.pageIndex === 0;
  els.nextHotspot.disabled = state.pageIndex === book.pages.length - 1;
  renderThumbnails();
  preloadReadingWindow(book);
}

function setBaseImage(book = currentBook()) {
  const src = book.pages[state.pageIndex];
  if (els.pageImage.getAttribute('src') === src && els.pageImage.complete) {
    els.imageLoader.classList.remove('is-visible');
    preloadReadingWindow(book);
    warmBookInBackground(book, state.pageIndex);
    return;
  }

  els.imageLoader.classList.add('is-visible');
  els.pageImage.onload = () => {
    els.imageLoader.classList.remove('is-visible');
    preloadReadingWindow(book);
    warmBookInBackground(book, state.pageIndex);
  };
  els.pageImage.onerror = () => {
    els.imageLoader.classList.remove('is-visible');
    showToast('这一页暂时无法载入');
  };
  preloadImage(src, 'high').catch(() => {});
  els.pageImage.src = src;
  els.pageImage.alt = `${book.title} 第${state.pageIndex + 1}页`;
}

function renderReader() {
  const book = currentBook();
  state.pageIndex = clampPage(state.pageIndex, book);
  setBaseImage(book);
  updateReaderControls();
}

function render() {
  renderSidebar();
  renderShelf();
  renderTopbar();
  els.shelfView.hidden = state.view !== 'shelf';
  els.readerView.hidden = state.view !== 'reader';
  els.appShell.classList.toggle('reader-mode', state.view === 'reader');
  updateShelfScrollRail();
  if (state.view === 'reader') renderReader();
  saveState();
  updateHash();
}

function openBook(bookId, pageIndex = 0) {
  const series = currentSeries();
  const book = series.books.find((item) => item.id === bookId);
  if (!book) return;
  state.activeBookId = book.id;
  state.pageIndex = clampPage(pageIndex, book);
  state.view = 'reader';
  resetWheelTurnState();
  setSidebar(false);
  render();
  warmBookInBackground(book, state.pageIndex);
}

function goToShelf() {
  cancelPageTurn();
  resetWheelTurnState();
  state.view = 'shelf';
  render();
  setSidebar(isDrawerSidebar());
  requestAnimationFrame(() => {
    els.shelfView.scrollTop = 0;
  });
}

function switchSeries(seriesId) {
  const series = LIBRARY.series.find((item) => item.id === seriesId);
  if (!series) return;
  state.activeSeriesId = series.id;
  state.activeBookId = series.books[0].id;
  state.pageIndex = 0;
  state.view = 'shelf';
  render();
  els.shelfView.scrollTop = 0;
  updateShelfScrollRail();
  scrollSeriesTabIntoView(series.id, 'auto');
}

function toggleSeries(seriesId) {
  const series = LIBRARY.series.find((item) => item.id === seriesId);
  if (!series) return;
  switchSeries(series.id);
}

function createPageTurnLayer(src, className, withBack = false) {
  const sheet = document.createElement('div');
  sheet.className = className;

  const image = new Image();
  image.src = src;
  image.alt = '';
  image.className = 'page-image page-turn-image';
  sheet.append(image);

  if (withBack) {
    const back = document.createElement('span');
    back.className = 'page-turn-back';

    const shade = document.createElement('span');
    shade.className = 'page-turn-shade';

    const curl = document.createElement('span');
    curl.className = 'page-turn-curl';

    sheet.append(back, shade, curl);
  }

  return { sheet, image };
}

function animateToPage(nextIndex, direction) {
  const book = currentBook();
  const targetIndex = clampPage(nextIndex, book);
  if (targetIndex === state.pageIndex || state.animating) return;

  const oldSrc = book.pages[state.pageIndex];
  const newSrc = book.pages[targetIndex];
  const under = createPageTurnLayer(newSrc, 'page-turn-layer page-turn-under');
  const over = createPageTurnLayer(oldSrc, `page-turn-layer page-turn-over ${direction}`, true);

  state.animating = true;
  els.imageLoader.classList.add('is-visible');
  els.pageImage.classList.add('is-hidden');
  els.pageStack.append(under.sheet, over.sheet);
  state.pageIndex = targetIndex;
  updateReaderControls();
  saveState();
  updateHash();

  under.image.onload = () => {
    els.imageLoader.classList.remove('is-visible');
  };
  under.image.onerror = () => {
    els.imageLoader.classList.remove('is-visible');
    showToast('这一页暂时无法载入');
  };
  if (under.image.complete && under.image.naturalWidth > 0) {
    els.imageLoader.classList.remove('is-visible');
  }

  preloadImage(newSrc, 'high')
    .then(() => els.imageLoader.classList.remove('is-visible'))
    .catch(() => null);

  if (pageTurnTimer) window.clearTimeout(pageTurnTimer);
  pageTurnTimer = window.setTimeout(() => {
    pageTurnTimer = null;
    if (state.view !== 'reader') return;
    els.pageImage.onload = () => {
      els.imageLoader.classList.remove('is-visible');
    };
    els.pageImage.onerror = () => {
      els.imageLoader.classList.remove('is-visible');
      showToast('这一页暂时无法载入');
    };
    els.pageImage.src = newSrc;
    els.pageImage.alt = `${book.title} 第${state.pageIndex + 1}页`;
    els.pageImage.classList.remove('is-hidden');
    over.sheet.remove();
    under.sheet.remove();
    state.animating = false;
    if (els.pageImage.complete && els.pageImage.naturalWidth > 0) {
      els.imageLoader.classList.remove('is-visible');
    }
    warmBookInBackground(book, state.pageIndex);
  }, TURN_DURATION);
}

function nextPage() {
  const book = currentBook();
  if (state.pageIndex >= book.pages.length - 1) {
    showToast('已经是最后一页');
    return;
  }
  animateToPage(state.pageIndex + 1, 'next');
}

function prevPage() {
  if (state.pageIndex <= 0) {
    showToast('已经是第一页');
    return;
  }
  animateToPage(state.pageIndex - 1, 'prev');
}

function jumpToPage(index) {
  const direction = index > state.pageIndex ? 'next' : 'prev';
  animateToPage(index, direction);
}

function turnPageFromStagePointer(event, target) {
  if (state.view !== 'reader') return;
  if (!state.pointerStart) return;

  const dx = event.clientX - state.pointerStart.x;
  const dy = event.clientY - state.pointerStart.y;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const startedOnHotspot = Boolean(state.pointerStart.hotspot);
  const hotspotDirection = state.pointerStart.hotspot;
  state.pointerStart = null;

  if (absX >= 46 && absX >= absY * 1.2) {
    suppressStageClick = true;
    if (dx < 0) nextPage();
    if (dx > 0) prevPage();
    window.setTimeout(() => {
      suppressStageClick = false;
    }, 0);
    return;
  }

  if (startedOnHotspot && absX < 10 && absY < 10) {
    if (hotspotDirection === 'next' || target === els.nextHotspot) nextPage();
    if (hotspotDirection === 'prev' || target === els.prevHotspot) prevPage();
    suppressStageClick = true;
    window.setTimeout(() => {
      suppressStageClick = false;
    }, 0);
  }
}

function handleHotspotClick(event, action) {
  if (suppressStageClick) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  action();
}

function resetWheelTurnState() {
  wheelTurnAccumulator = 0;
  wheelTurnDirection = 0;
  if (wheelTurnResetTimer) {
    window.clearTimeout(wheelTurnResetTimer);
    wheelTurnResetTimer = null;
  }
}

function normalizedWheelDelta(event) {
  const dominantDelta = event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)
    ? event.deltaY
    : event.deltaX;
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return dominantDelta * 16;
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return dominantDelta * els.stageShell.clientWidth;
  return dominantDelta;
}

function handleStageWheel(event) {
  if (state.view !== 'reader') return;

  const horizontalDelta = normalizedWheelDelta(event);
  const verticalDelta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
  if (Math.abs(horizontalDelta) <= Math.abs(verticalDelta) * 1.15) return;

  event.preventDefault();
  if (state.animating || wheelTurnLocked) return;

  const direction = Math.sign(horizontalDelta);
  if (!direction) return;
  if (direction !== wheelTurnDirection) {
    wheelTurnDirection = direction;
    wheelTurnAccumulator = 0;
  }

  wheelTurnAccumulator += horizontalDelta;
  if (wheelTurnResetTimer) window.clearTimeout(wheelTurnResetTimer);
  wheelTurnResetTimer = window.setTimeout(resetWheelTurnState, 160);

  if (Math.abs(wheelTurnAccumulator) < 72) return;

  wheelTurnLocked = true;
  resetWheelTurnState();
  if (direction > 0) nextPage();
  if (direction < 0) prevPage();
  window.setTimeout(() => {
    wheelTurnLocked = false;
  }, 450);
}

function bindEvents() {
  els.openSidebarButton.addEventListener('click', () => setSidebar(true));
  els.closeSidebarButton.addEventListener('click', () => setSidebar(false));
  els.scrim.addEventListener('click', () => setSidebar(false));
  els.shelfButton.addEventListener('click', goToShelf);
  els.readerHomeButton.addEventListener('click', goToShelf);
  els.prevButton.addEventListener('click', prevPage);
  els.nextButton.addEventListener('click', nextPage);
  els.prevHotspot.addEventListener('click', (event) => handleHotspotClick(event, prevPage));
  els.nextHotspot.addEventListener('click', (event) => handleHotspotClick(event, nextPage));
  els.pageSlider.addEventListener('input', (event) => jumpToPage(Number(event.target.value) - 1));
  els.shelfScrollRail.addEventListener('pointerdown', beginShelfScrollDrag);
  els.shelfView.addEventListener('scroll', updateShelfScrollThumbFromScroll, { passive: true });
  els.shelfView.addEventListener('pointerdown', beginShelfTouchPan);
  els.shelfView.addEventListener('pointermove', moveShelfTouchPan);
  els.shelfView.addEventListener('pointerup', endShelfTouchPan);
  els.shelfView.addEventListener('pointercancel', cancelShelfTouchPan);
  els.shelfView.addEventListener('touchstart', beginShelfNativeTouchPan, { passive: true });
  els.shelfView.addEventListener('touchmove', moveShelfNativeTouchPan, { passive: false });
  els.shelfView.addEventListener('touchend', endShelfNativeTouchPan);
  els.shelfView.addEventListener('touchcancel', cancelShelfTouchPan);
  document.addEventListener('pointermove', moveShelfScrollDrag);
  document.addEventListener('pointerup', endShelfScrollDrag);
  document.addEventListener('pointercancel', cancelShelfScrollDrag);

  els.seriesTabs.addEventListener('click', (event) => {
    const button = event.target.closest('[data-series-toggle]');
    if (button) toggleSeries(button.dataset.seriesToggle);
  });

  els.bookGrid.addEventListener('click', (event) => {
    if (suppressShelfClick) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const button = event.target.closest('[data-open-book]');
    if (button) openBook(button.dataset.openBook, 0);
  });

  els.bookGrid.addEventListener('pointerover', (event) => {
    const button = event.target.closest('[data-open-book]');
    if (!button) return;
    const book = currentSeries().books.find((item) => item.id === button.dataset.openBook);
    warmBookStart(book);
  });

  els.thumbnailStrip.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (button) jumpToPage(Number(button.dataset.page));
  });

  els.stageShell.addEventListener('pointerdown', (event) => {
    const hotspot = event.target.closest?.('.turn-hotspot');
    state.pointerStart = {
      x: event.clientX,
      y: event.clientY,
      hotspot: hotspot === els.nextHotspot ? 'next' : hotspot === els.prevHotspot ? 'prev' : null,
    };
  });

  els.stageShell.addEventListener('pointerup', (event) => {
    turnPageFromStagePointer(event, event.target);
  });

  els.stageShell.addEventListener('pointercancel', () => {
    state.pointerStart = null;
  });

  els.stageShell.addEventListener('wheel', handleStageWheel, { passive: false });

  els.stageShell.addEventListener('click', (event) => {
    if (!suppressStageClick) return;
    event.preventDefault();
    event.stopPropagation();
  });

  document.addEventListener('keydown', (event) => {
    if (state.view !== 'reader') return;
    if (event.key === 'ArrowRight' || event.key === ' ') {
      event.preventDefault();
      nextPage();
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      prevPage();
    }
    if (event.key === 'Escape') setSidebar(false);
  });

  window.addEventListener('hashchange', () => {
    applyHashRoute();
    render();
  });
}

function collectElements() {
  [
    'appShell',
    'sidebar',
    'scrim',
    'closeSidebarButton',
    'openSidebarButton',
    'seriesTabs',
    'shelfButton',
    'readerHomeButton',
    'pdfButton',
    'seriesName',
    'currentBookTitle',
    'shelfView',
    'shelfEyebrow',
    'shelfHeading',
    'shelfCount',
    'bookGrid',
    'shelfScrollRail',
    'shelfScrollThumb',
    'shelfScrollLabel',
    'readerView',
    'bookKicker',
    'readerTitle',
    'pageBadge',
    'stageShell',
    'pageStack',
    'pageImage',
    'imageLoader',
    'prevHotspot',
    'nextHotspot',
    'prevButton',
    'nextButton',
    'pageSlider',
    'thumbnailStrip',
    'toast',
  ].forEach((id) => {
    els[id] = $(id);
  });
}

function init() {
  collectElements();
  restoreState();
  applyHashRoute();
  bindEvents();
  render();
  registerServiceWorker();
}

document.addEventListener('DOMContentLoaded', init);
