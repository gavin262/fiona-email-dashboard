# Syrebo 海外客户销售跟进管理网站

上海司羿智能（Syrebo）内部使用的海外客户销售跟进系统，支持客户分层、48 小时首复提醒、逾期跟进、A 类专属沟通频率、待办看板、转化统计与规则/自定义字段配置。

## 本地运行

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:3000 。数据保存在 `data/syrebo-crm.sqlite`。

首次启动会写入明确标注为「示例数据」的海外客户。正式使用前可在设置页清空示例数据。

## 主要页面

- `/` 客户列表与全局提醒
- `/customers/new` 新建客户
- `/customers/[id]` 客户详情与跟进时间线
- `/board` 待办看板
- `/stats` 转化统计
- `/settings` 规则与字段设置
