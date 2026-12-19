# CSDN 稿件：完整版

## 标题（二选一）

- NProgress 用了十年，我动手写了个现代替代品：Stride，零依赖、多实例、Shadow DOM 隔离的进度条库
- 再见，全局单例进度条：Stride —— 一个更现代、更可访问的零依赖进度条库

## 摘要

NProgress 很好用，但「全局单例 + 全局选择器覆写 + 没有 ARIA」在现代前端项目里越来越不够用。我写了 Stride：零依赖、ESM 优先、默认 Shadow DOM 隔离、支持多实例挂载到任意容器、内置无障碍与基于时间的平滑 trickle，还带 Promise 集成与 SSR 守卫。npm 已发布 `stride-bar`，本文介绍它的设计、用法与实测数据。

## 标签

`前端` `JavaScript` `进度条` `NProgress` `Shadow DOM` `开源` `npm`

---

## 正文

如果你做过中后台、SSR 应用或者微前端，大概率用过 [NProgress](https://github.com/rstacruz/nprogress)。它用两行代码就能在页面顶部加一条顺滑的加载条，十年来几乎是这类需求的默认答案。

但 NProgress 诞生于 2013 年，它的几个设计在今天看来有些跟不上：

- **全局单例**：整个页面只有一个进度条，没法同时给多个区域各自显示加载进度；
- **全局选择器覆写**：样式靠 `#nprogress .bar` 这类全局选择器改，微前端 / 组件库里很容易互相污染；
- **没有无障碍支持**：没有 `role="progressbar"`，也没有实时更新的 `aria-valuenow`；
- **固定阶梯 trickle**：进度按固定步长递增，长任务时节奏显得机械；
- **没有 Promise 辅助**、也没有 SSR 防护。

于是我动手写了一个新库：**Stride**（npm 包名 `stride-bar`）。

- GitHub：<https://github.com/wangyue-China-github/stride-bar>
- npm：<https://www.npmjs.com/package/stride-bar>
- 在线演示：<https://wangyue-China-github.github.io/stride-bar/demo/>

![Stride 预览](https://wangyue-China-github.github.io/stride-bar/docs/preview.png)

## Stride 是什么

一句话：**零依赖、可隔离、可访问、实例化的进度条**。

它保留了 NProgress 最核心的体验（顶部细进度条 + 缓慢自动推进），同时把架构从「全局单例」换成了「可创建的实例」：

- 单例门面：`Stride.start()` / `Stride.done()`，迁移成本接近零；
- 多实例：`createBar({ container })` 可以挂到任意容器，互不干扰；
- 默认 Shadow DOM：组件样式与页面样式互不污染；
- CSS 变量主题：不用覆盖内部选择器；
- 内置 ARIA 与 `prefers-reduced-motion` 支持；
- ESM 优先，同时提供 UMD 构建与 TypeScript 类型；
- 零运行时依赖，SSR 环境下不报错。

## 六个让我觉得「值得重写」的点

### 1. 单例 + 多实例并存

`Stride.start()` 保持 NProgress 式手感；`createBar()` 则能创建独立实例：

```js
import Stride, { createBar } from 'stride-bar';

// 单例：熟悉的味道
Stride.start();
Stride.done();

// 实例：挂到任意容器
const bar = createBar({ container: '#card-rail' });
bar.start();
bar.set(0.4);
bar.done();
```

同一页面可以同时运行任意数量的进度条，互不干扰。

![多实例与局部挂载](https://wangyue-China-github.github.io/stride-bar/docs/preview-instances.png)

### 2. Shadow DOM 隔离 + CSS 变量主题

默认使用 Shadow DOM，页面样式进不来，组件样式也出不去——这对微前端、组件库非常友好。主题通过 CSS 变量控制：

| 变量 | 作用 |
| --- | --- |
| `--stride-gradient` | 进度条背景（默认蓝色渐变） |
| `--stride-glow-color` | 头部光晕颜色 |
| `--stride-head-color` | 头部亮点颜色 |

```js
bar.configure({
  theme: {
    '--stride-gradient': 'linear-gradient(90deg, #7c3aed, #e879f9)',
    '--stride-glow-color': 'rgba(232, 121, 249, 0.5)',
    '--stride-head-color': '#faf5ff',
  },
});
```

高度、速度、层级、偏移由选项驱动，会写入宿主元素的内联变量；高度、主题、位置改完立即生效。如果不需要 Shadow DOM，也可以 `shadow: false` 关闭，并选择是否自动注入 light DOM 样式（`injectStyles`）。

### 3. 真正做了无障碍

- 进度条自身：`role="progressbar"`、`aria-valuemin="0"`、`aria-valuemax="100"`、实时更新的 `aria-valuenow`（整数百分比）与 `aria-label`；
- 头部辉光装饰元素对辅助技术隐藏（`aria-hidden="true"`）；
- `ariaBusy: true` 时，加载期间会给容器（或 `<body>`）设置 `aria-busy="true"`；多个实例共享同一容器时使用**引用计数**，最后一个实例结束时才恢复原值，不会互相踩踏；
- 遵循 `prefers-reduced-motion: reduce`，自动关闭宽度与淡出过渡。

### 4. 基于真实耗时的 trickle

NProgress 的 trickle 是按进度阶梯加固定步长。Stride 换成了渐近缓动曲线：每步推进量随当前进度与真实耗时衰减，`trickleTau` 控制时间常数（默认 4200ms，越大越慢）。好处是：

- 长时间加载不会「忽快忽慢」；
- 浏览器后台标签页被节流后，恢复时会按真实耗时自动补偿；
- 进度只增不减，且永远不会越过 99.4%，留出最后 `done()` 的收尾空间。

### 5. Promise 集成

```js
try {
  const data = await bar.promise(fetch('/api/data').then((r) => r.json()));
  console.log(data);
} catch (error) {
  // 进度条已经收尾，异常照常向上抛
}
```

成功或失败都会自动完成并卸载，异常继续透传。

### 6. SSR 安全 + 零依赖 + 类型完整

没有 DOM 的环境（SSR、Node 脚本）里调用不会抛错，实例退化为纯逻辑状态机。整个库零运行时依赖，自带 `.d.ts`，ESM 与 UMD（CommonJS）双入口的形状保持一致。

## 快速上手

### 安装

```bash
npm install stride-bar
```

```js
import Stride, { createBar } from 'stride-bar';
```

### UMD / `<script>` 标签

```html
<script src="dist/stride.umd.js"></script>
<script>
  Stride.start();
  Stride.done();
</script>
```

UMD 构建会暴露 `window.Stride`。Shadow 模式始终内部注入样式；light DOM 模式若关闭 `injectStyles`，需要自行引入 `dist/stride.css`。

### 单例（NProgress 风格）

```js
Stride.configure({ height: 4, ariaLabel: '页面加载' });
Stride.start();
Stride.inc();   // 步长随当前进度衰减
Stride.done();
```

### 实例（局部挂载、多实例并行）

```js
const bar = createBar({
  container: '#card-rail',
  height: 3,
  ariaBusy: true,
  theme: {
    '--stride-gradient': 'linear-gradient(90deg, #22d3ee, #a5f3fc)',
    '--stride-glow-color': 'rgba(103, 232, 249, 0.5)',
  },
});

bar.start();
bar.set(0.4);
bar.done();
```

> 容器不需要提前是定位元素：如果它的计算样式是 `position: static`，Stride 会把它改成 `relative`（这是唯一的 DOM 副作用）。

### 事件

```js
const off = bar.on('progress', ({ progress, status }) => {
  console.log(progress, status);
});

bar.on('done', () => console.log('done'));
off(); // 取消监听
```

除实例监听外，宿主元素上还会派发 `stride:start`、`stride:progress`、`stride:done`、`stride:remove` 自定义事件。

## API 一览

| 成员 | 说明 |
| --- | --- |
| `Stride.create(options)` / `createBar(options)` | 创建独立实例 |
| `bar.start()` | 挂载并开始，初始值为 `minimum` |
| `bar.set(n)` | 设置 0–1 的精确进度；`1` 等同于完成 |
| `bar.inc(amount?)` | 按当前进度衰减步长推进，最多到 0.994 |
| `bar.done(force?)` | 完成、淡出并卸载；`force` 可在空闲时强制演示 |
| `bar.remove()` | 立即卸载并重置 |
| `bar.destroy()` | 卸载并永久使实例失效 |
| `bar.configure(patch)` | 合并配置；高度、主题、位置立即生效 |
| `bar.promise(p)` | 启动并跟随 Promise，成功/失败都收尾 |
| `bar.on(type, fn)` / `bar.off(type, fn)` | 监听事件，`on` 返回取消函数 |
| `bar.progress` / `bar.status` / `bar.active` | 只读状态 |
| `bar.el` | 宿主元素（未挂载时为 `null`） |

单例门面提供同名的 `start / set / inc / done / remove / configure / promise / on / off`，以及 `progress / status / active` 只读属性。

## 主要选项

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `container` | `null` | 元素或选择器；提供后进入容器模式 |
| `parent` | `null` | 视口模式的挂载点，默认 `<body>` |
| `position` | `'top'` | `'top'` 或 `'bottom'` |
| `height` | `3` | 1–24 px |
| `zIndex` | `9999` | 宿主层级 |
| `offset` | `0` | 距视口边缘的距离（px） |
| `speed` | `280` | 宽度过渡毫秒数 |
| `fadeSpeed` | `180` | 完成后淡出毫秒数 |
| `minimum` | `0.08` | `start()` 的初始进度 |
| `trickle` | `true` | 是否自动推进 |
| `trickleSpeed` | `240` | 推进间隔（ms，最小 50） |
| `trickleTau` | `4200` | 渐近曲线时间常数，越大越慢 |
| `jitter` | `0` | 每步随机噪声，0–0.05 |
| `shadow` | `true` | 使用 Shadow DOM 隔离 |
| `injectStyles` | `true` | light DOM 模式下自动注入样式 |
| `nonce` | `''` | 注入 `<style>` 的 CSP nonce |
| `ariaLabel` | `'Loading'` | 进度条的 `aria-label` |
| `ariaBusy` | `false` | 加载期间给容器加 `aria-busy` |
| `theme` | `null` | 以 `--stride-` 开头的 CSS 变量 |

数值选项会被夹取到合理区间，非法枚举回退默认值；`container`、`parent`、`shadow` 属于布局级选项，修改后需要下一次挂载才会生效。

## 实测数据

| 项目 | 数值 |
| --- | --- |
| JS（`dist/stride.umd.js`，未压缩） | 17.61 KB / **4.72 KB gzip** |
| CSS（`dist/stride.css`） | 1.95 KB / **0.71 KB gzip** |
| 单元测试 | 20 项全部通过（`node:test`） |
| 浏览器验证 | Edge headless，1440 宽；顶部/底部、容器模式、Shadow/light 双模式、`aria-busy` 引用计数均已实测 |

说明：当前 dist 是未压缩产物（构建脚本零依赖，只做模块拼接并统计 gzip 体积）；生产环境通过打包器引用 ESM 源码时会正常压缩与 tree-shake。

## 和 NProgress 的诚实对比

| 能力 | Stride | NProgress 0.2.0 |
| --- | --- | --- |
| 运行模型 | 多实例 + 单例门面，可挂到任意容器 | 全局单例，固定窗口顶部 |
| 样式 | 默认 Shadow DOM 隔离；CSS 变量主题；自动注入 | 需手动引入 CSS，通过 `#nprogress` 选择器覆写 |
| 可访问性 | progressbar 角色、实时 `aria-valuenow`、可选 `aria-busy`、reduced motion | 无内建 ARIA |
| Trickle | 基于真实耗时的渐近曲线，掉帧/后台节流可补偿 | 按进度阶梯增加固定步长 |
| Promise | `bar.promise(p)` 自动收尾 | 无内建辅助 |
| 体积（gzip） | 4.72 KB JS + 0.71 KB CSS（未压缩产物） | 1.67 KB JS + 0.54 KB CSS（官方 min 版） |
| 浏览器 | 现代浏览器（ES2020、Shadow DOM） | 很老的项目也能跑，含 jQuery 集成 |
| 生态 | 新库，缺少多年实战打磨 | 十年以上、海量项目验证 |

Stride 暂时不如 NProgress 的地方也说清楚：

1. **体积更大**：功能更多加上未压缩产物，gzip 比 NProgress 官方 min 版大；
2. **浏览器范围更窄**：不支持 IE，依赖 Shadow DOM 与 ES2020；
3. **生态和实战验证不足**：NProgress 有十年的边角修复、主题、教程与 jQuery 集成；
4. **概念更多**：NProgress 只需「引 CSS + 调一行」，Stride 多了实例、Shadow DOM、CSS 变量；
5. **深度定制路径不同**：Shadow DOM 隔离意味着不能再靠全局选择器硬改内部样式，必须走 CSS 变量或关闭 Shadow 模式；
6. **没有 spinner 选项**，也没有官方主题市场；
7. **trickle 节奏不同**：习惯 NProgress 阶梯增量的人需要适应渐近速度；
8. **同一实例不适合同时跟踪多个并发 Promise**：最后一个 `done()` 会先收尾。

如果你只需要一条全局顶部进度条、且项目需要兼容很老的浏览器，NProgress 依然是稳妥选择；如果你在做现代框架项目、微前端、组件库，或者在意可访问性与样式隔离，Stride 值得一试。

## 谁适合用 Stride

- Vue / React / Svelte / 原生 JS 项目：打包器直接引 ESM，零依赖；
- 微前端与组件库：Shadow DOM 隔离，多实例互不打扰；
- 对无障碍有要求的项目：进度值实时进入 ARIA，`aria-busy` 自动恢复；
- SSR / SSR 框架：无 DOM 环境不报错；
- 需要把加载进度显示在**局部容器**而不是整页顶部的场景。

## 链接汇总

- GitHub 仓库：<https://github.com/wangyue-China-github/stride-bar>
- npm 包：<https://www.npmjs.com/package/stride-bar>
- 在线演示（可交互，切换高度/位置/主题，查看事件流）：<https://wangyue-China-github.github.io/stride-bar/demo/>
- 开源协议：MIT

## 写在最后

Stride 目前是 `0.1.0`，API 已经稳定但仍在早期阶段。如果你试用后发现问题，或者想要 spinner、更多主题之类的功能，欢迎在 GitHub 提 Issue / PR，也欢迎在评论区告诉我你的使用场景。

如果觉得这个小库对你有帮助，给个 Star 就是最大的支持。
