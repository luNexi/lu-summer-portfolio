// 每个模块下可以放多个项目。按展示顺序增删 boards，图片以 1920px 宽度标注高度。
const works = {
  "mobile": [
    {
      "name": "Gai溜子",
      "description": "从挑选周末去处到约人同行，串起城市漫步的路线规划与结伴体验。",
      "boards": [
        { "title": "Gai溜子 · 画板 01", "src": "assets/mobile-01.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 02", "src": "assets/mobile-02.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 03", "src": "assets/mobile-03.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 04", "src": "assets/mobile-04.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 05", "src": "assets/mobile-05.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 06", "src": "assets/mobile-06.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 07", "src": "assets/mobile-07.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 08", "src": "assets/mobile-08.jpg", "height": 1080 },
        { "title": "Gai溜子 · 首页设计", "src": "assets/mobile-09.jpg", "height": 1778 },
        { "title": "Gai溜子 · 画板 10", "src": "assets/mobile-10.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 11", "src": "assets/mobile-11.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 12", "src": "assets/mobile-12.jpg", "height": 1080 },
        { "title": "Gai溜子 · 画板 13", "src": "assets/mobile-13.jpg", "height": 1080 },
        { "title": "Gai溜子 · 摇个搭子", "src": "assets/mobile-14.jpg", "height": 2371 },
        { "title": "Gai溜子 · 画板 15", "src": "assets/mobile-15.jpg", "height": 1080 },
        { "title": "Gai溜子 · 视觉总览", "src": "assets/mobile-16.jpg", "height": 1080 }
      ]
    }
  ],
  "dataviz": [
    {
      "name": "智慧城市可视化",
      "description": "面向城市管理与决策场景的数据可视化大屏，涵盖城市经济、生态环境与三维 GIS 空间交互。",
      "boards": [
        { "title": "智慧城市可视化 · 项目介绍", "src": "assets/dataviz-01.jpg", "height": 1080 },
        { "title": "智慧城市可视化 · 颜色设计", "src": "assets/dataviz-02.jpg", "height": 1080 },
        { "title": "智慧城市可视化 · GIS 3D 地图设计", "src": "assets/dataviz-03.jpg", "height": 1080 },
        { "title": "智慧城市可视化 · 环境监测大屏", "src": "assets/dataviz-04.jpg", "height": 1080 },
        { "title": "智慧城市可视化 · 产业经济大屏", "src": "assets/dataviz-05.jpg", "height": 1080 }
      ]
    },
    {
      "name": "其他可视化",
      "description": "探索航空运维、数字高程地形与浅色建筑等多元场景的三维数据大屏视觉表达。",
      "boards": [
        { "title": "其他可视化 · 封面概览", "src": "assets/dataviz-06.jpg", "height": 1080 },
        { "title": "航空新城 · 航线与工单大屏", "src": "assets/dataviz-07.jpg", "height": 1080 },
        { "title": "航空新城 · 三维检修大屏", "src": "assets/dataviz-08.jpg", "height": 1080 },
        { "title": "数字高程模型 · 地形可视化", "src": "assets/dataviz-09.jpg", "height": 1080 },
        { "title": "浅色建筑数据大屏", "src": "assets/dataviz-10.jpg", "height": 1080 }
      ]
    }
  ],
  "business": [
    {
      "name": "Nexora",
      "description": "AI 文档自动化与可复用工作流平台，涵盖模板搭建、多类型字段配置、原文溯源、流程编排与知识库问答。",
      "boards": [
        { "title": "Nexora · 项目概览", "src": "assets/business-01.jpg", "height": 1080 },
        { "title": "Nexora · 项目背景", "src": "assets/business-02.jpg", "height": 1080 },
        { "title": "Nexora · 用户研究", "src": "assets/business-03.jpg", "height": 1080 },
        { "title": "Nexora · 用户体验", "src": "assets/business-04.jpg", "height": 1080 },
        { "title": "Nexora · 配置历史与版本回溯", "src": "assets/business-05.jpg", "height": 1080 },
        { "title": "Nexora · 多类型属性灵活组合", "src": "assets/business-06.jpg", "height": 1080 },
        { "title": "Nexora · 自由调整工作布局", "src": "assets/business-07.jpg", "height": 1114 },
        { "title": "Nexora · 自然语言开启任务", "src": "assets/business-08.jpg", "height": 1982 },
        { "title": "Nexora · 场景化模板快速创建", "src": "assets/business-09.jpg", "height": 1080 },
        { "title": "Nexora · 推理依据与原文溯源", "src": "assets/business-10.jpg", "height": 1431 },
        { "title": "Nexora · 自定义结构化表格", "src": "assets/business-11.jpg", "height": 1365 },
        { "title": "Nexora · 可视化属性流与条件流", "src": "assets/business-12.jpg", "height": 1951 },
        { "title": "Nexora · 知识库与上下文问答", "src": "assets/business-13.jpg", "height": 2169 },
        { "title": "Nexora · 页面展示", "src": "assets/business-14.jpg", "height": 1080 }
      ]
    }
  ],
  "website": [
    {
      "name": "TokenX",
      "description": "面向开发者与企业的一站式大模型 API 聚合平台，涵盖品牌视觉、Spline 3D 动效、组件规范、模型选择与计费管理。",
      "boards": [
        { "title": "TokenX · 项目介绍与组件库", "src": "assets/website-01.jpg", "height": 4696 },
        { "title": "TokenX · Spline 3D 动效与主题", "src": "assets/website-02.jpg", "height": 2152 },
        { "title": "TokenX · 官网首页内容", "src": "assets/website-03.jpg", "height": 2106 },
        { "title": "TokenX · 模型选择与筛选", "src": "assets/website-04.jpg", "height": 1329 },
        { "title": "TokenX · 按需付费与多渠道充值", "src": "assets/website-05.jpg", "height": 1688 },
        { "title": "TokenX · 模型管理与配置", "src": "assets/website-06.jpg", "height": 3279 },
        { "title": "TokenX · API 与私人令牌管理", "src": "assets/website-07.jpg", "height": 3123 },
        { "title": "TokenX · 界面视觉总览", "src": "assets/website-08.jpg", "height": 1208 }
      ]
    }
  ],
  "other": [
    {
      "name": "设计杂集",
      "description": "收录活动视觉、字体、插画和三维图标等不同形式的设计尝试。",
      "boards": [
        {
          "title": "年度创作",
          "src": "assets/work-45.webp",
          "thumb": "assets/small-45.webp",
          "height": 1944
        },
        {
          "title": "活动视觉与字体",
          "src": "assets/work-46.webp",
          "thumb": "assets/small-46.webp",
          "height": 4010
        },
        {
          "title": "三维场景与图标",
          "src": "assets/work-47.webp",
          "thumb": "assets/small-47.webp",
          "height": 3844
        }
      ]
    }
  ]
};
