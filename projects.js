// 模块的 url 指向站内详情页，画板与分组在 works.js 配置。
// 注意：数组顺序对应泳池中 4 个漂浮物的初始区域（鸭子、游泳圈、狐狸、皮球），
// 下方文件夹目录顺序由 dirOrder 控制（移动端设计 → 可视化设计 → B端设计 → 设计杂集）。
const projects = [
  {
    id: 'mobile',
    dirOrder: 1,
    tabTag: '01 · APP',
    watermark: 'APP',
    title: '移动端设计',
    subtitle: 'MOBILE APP DESIGN',
    summary: '聚焦移动端产品体验、交互动效与视觉系统构建。',
    url: '#/mobile',
    kind: 'duck',
    accent: '#f5b418',
    image: 'assets/duck.png'
  },
  {
    id: 'business',
    dirOrder: 3,
    tabTag: '03 · B2B',
    watermark: 'B2B',
    title: 'B端设计',
    subtitle: 'BUSINESS DESIGN',
    summary: '复杂业务流程梳理、中后台效率工具与企业级设计规范。',
    url: '#/business',
    kind: 'ring',
    accent: '#f7c52e',
    image: 'assets/ring-yellow.png'
  },
  {
    id: 'dataviz',
    dirOrder: 2,
    tabTag: '02 · VIZ',
    watermark: 'VIZ',
    title: '可视化设计',
    subtitle: 'DATA VISUALIZATION',
    summary: '数据大屏、空间地图视觉表达与实时信息层级呈现。',
    url: '#/dataviz',
    kind: 'fox',
    accent: '#18a8bd',
    image: 'assets/fox.png',
    layers: {
      base: 'assets/fox-base.png',
      chill: 'assets/fox-chill.png',
      glasses: 'assets/fox-glasses.png'
    }
  },
  {
    id: 'other',
    dirOrder: 4,
    tabTag: '04 · MIX',
    watermark: 'MIX',
    title: '设计杂集',
    subtitle: 'OTHER DESIGN',
    summary: '三维视觉实验、品牌插画、运营视觉与个人创意探索。',
    url: '#/other',
    kind: 'ball',
    accent: '#4868f5',
    image: 'assets/ball.png'
  }
];

// 冲浪板：Web设计模块配置（默认指向站内作品页 '#/website'；如需改为外部官网链接，填完整 https://... 即可）
const siteEntry = {
  id: 'website',
  title: 'Web设计',
  subtitle: 'WEB DESIGN',
  url: '#/website',
  kind: 'surfboard',
  accent: '#ff7355',
  image: 'assets/surfboard.png',
  layers: {
    rig: 'bear',
    board: 'assets/bear-board.png',
    footL: 'assets/bear-foot-l.png',
    footR: 'assets/bear-foot-r.png',
    shorts: 'assets/bear-shorts.png',
    pawL: 'assets/bear-paw-l.png',
    pawR: 'assets/bear-paw-r.png',
    head: 'assets/bear-head.png'
  }
};

// 集齐 5 颗彩球后浮出的「隐藏夏日明信片」内容配置（随时可改）
const postcardConfig = {
  badge: '隐藏彩蛋 · 5/5 集齐纪念',
  title: '被你捞到啦！',
  greeting: '竟然耐心地把海面上的 5 颗彩球全都集齐了！这片夏日海域里藏着我\n对交互、动效和视觉细节的小执念，很高兴用这种方式和你打个招呼。',
  contacts: [
    { label: '微信', value: 'Lu_Design', hint: '可在 projects.js 中替换微信号' },
    { label: '邮箱', value: 'hello@lu.design', hint: '可在 projects.js 中替换邮箱' }
  ]
};

// 第三屏「浅滩海岸 · 个人技能与简历」配置（随时可改）
const beachConfig = {
  title: '个人技能',
  resumeLabel: '下载简历',
  resumeUrl: '', // 填入简历 PDF 路径或链接，例如 'assets/Lu-Resume.pdf' 或 'https://...'
  resumeFilename: 'Lu-个人简历.pdf',
  foxQuotes: [
    '沙滩晒太阳改一稿 ~',
    'Codex 搭组件真快！',
    '先喝口椰汁再对齐 1px',
    '脚下沙滩可以点下载简历哦',
    'Blender 渲染出图中…'
  ],
  tools: [
    { id: 'figma',   name: 'Figma',   x: 0.140, y: 0.61, rot: -7 },
    { id: 'blender', name: 'Blender', x: 0.285, y: 0.59, rot: 6  },
    { id: 'codex',   name: 'Codex',   x: 0.165, y: 0.76, rot: 7  },
    { id: 'claude',  name: 'Claude',  x: 0.315, y: 0.75, rot: -6 }
  ]
};
