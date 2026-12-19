# Stride

零依赖、可隔离、可访问的进度条。ESM 优先，同时提供 UMD 构建与 TypeScript 类型。

仓库：<https://github.com/wangyue-China-github/stride-bar> · 在线演示：<https://wangyue-China-github.github.io/stride-bar/demo/>

[![npm downloads/month](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fwangyue-China-github%2Fstride-bar%2Fmain%2Fmetrics%2Fdownloads.json&query=%24.npm.lastMonth&label=npm&suffix=%2Fmonth&color=2563eb)](https://www.npmjs.com/package/stride-bar)
[![npmmirror downloads/month](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fwangyue-China-github%2Fstride-bar%2Fmain%2Fmetrics%2Fdownloads.json&query=%24.npmmirror.lastMonth&label=npmmirror&suffix=%2Fmonth&color=06b6d4)](https://npmmirror.com/package/stride-bar)

Stride 借鉴了 [NProgress](https://github.com/rstacruz/nprogress) 的核心体验（顶部细进度条 + 缓慢自动推进），但把结构从「全局单例」改成「可创建的实例」，并用 Shadow DOM、CSS 变量和 ARIA 补齐了现代 Web 应用需要的能力。

![Stride 预览](https://raw.githubusercontent.com/wangyue-China-github/stride-bar/main/docs/preview.png)

## 特性

- **单例 + 多实例**：`Stride.start()` 保持 NProgress 式手感；`createBar({ container })` 可以挂到任意容器，互不干扰
- **样式隔离**：默认 Shadow DOM，页面样式与组件样式互不污染；也可关闭改用自动注入的全局样式
- **CSS 变量主题**：改渐变、辉光、头部颜色不需要覆盖内部选择器
- **可访问性**：`role="progressbar"`、实时 `aria-valuenow`、可选 `aria-busy`（多实例引用计数与值恢复）、`prefers-reduced-motion`
- **基于时间的 trickle**：按真实耗时做渐近缓动，后台标签页被节流后会自动补偿；进度永不回退，也不会越过 99.4%
- **Promise 集成**：`bar.promise(p)` 成功或失败都会收尾，异常继续向上抛
- **SSR 安全**：没有 DOM 时调用不会抛错，实例退化为逻辑状态机
- **零运行时依赖**，自带 `.d.ts`

![多实例与局部挂载](https://raw.githubusercontent.com/wangyue-China-github/stride-bar/main/docs/preview-instances.png)

## 实测数据

| 项目 | 数值 |
| --- | --- |
| JS（`dist/stride.umd.js`，未压缩） | 17.61 KB / **4.72 KB gzip** |
| CSS（`dist/stride.css`） | 1.95 KB / **0.71 KB gzip** |
| 单元测试 | 20 项，全部通过（`node:test`） |
| 浏览器验证 | Edge headless，1440 宽；顶部/底部、容器模式、Shadow/light 两种模式、`aria-busy` 引用计数均已实测 |

## 与 NProgress 的差异

| 能力 | Stride | NProgress 0.2.0 |
| --- | --- | --- |
| 运行模型 | 多实例 + 单例门面，可挂到任意容器 | 全局单例，固定窗口顶部 |
| 样式 | 默认 Shadow DOM 隔离；CSS 变量主题；自动注入 | 需手动引入 CSS，通过 `#nprogress` 选择器覆写 |
| 可访问性 | progressbar 角色、实时 `aria-valuenow`、可选 `aria-busy`、reduced motion | 无内建 ARIA |
| Trickle | 基于真实耗时的渐近曲线，掉帧/后台节流可补偿 | 按进度阶梯增加固定步长（<20% 每步 +10%，之后逐步减小） |
| Promise | `bar.promise(p)` 自动收尾 | 无内建辅助 |
| 体积（gzip） | **4.72 KB JS + 0.71 KB CSS**（未压缩产物） | **1.67 KB JS + 0.54 KB CSS**（官方 min 版） |
| 浏览器 | 现代浏览器（ES2020、Shadow DOM） | 很老的项目也能跑，含 jQuery 集成 |
| 生态 | 新库，API 现代，缺少多年实战打磨 | 十年以上、海量项目验证，主题与教程丰富 |

> 体积为本地实测：NProgress 0.2.0 的 cdnjs min 文件，Stride 0.1.0 当前构建。作为参考，NProgress 未压缩源码为 11.29 KB / 3.48 KB gzip，Stride 为 17.61 KB / 4.72 KB gzip。

### Stride 更好的地方

1. **多实例与局部进度条**：同一页面可以同时存在任意数量的进度条，NProgress 是一个全局元素。
2. **样式隔离与主题化**：Shadow DOM 解决微前端/组件库中的样式冲突；CSS 变量替代 `#nprogress .bar` 这种全局覆写。
3. **可访问性内置**：进度值实时写入 ARIA，`ariaBusy` 还能在加载期间把容器标记为 busy，并正确恢复原值。
4. **更平滑的推进模型**：trickle 用时间衰减曲线而不是固定阶梯，长时间加载不会出现「忽快忽慢」；标签页被节流后也会按真实耗时追赶。
5. **Promise 与生命周期完整**：`promise()`、`configure()`、事件、`remove()/destroy()`、SSR 守卫都是开箱即用的。
6. **默认视觉更完整**：渐变、发光头部、胶囊形端点、过渡曲线、reduced motion 都内置，零配置也能拿得出手。

### Stride 不如 NProgress 的地方

1. **体积更大**：即使功能对齐，实例、事件、ARIA 与双模式样式都会增加体积；当前 dist 还是未压缩产物。
2. **浏览器范围更窄**：不支持 IE，依赖 Shadow DOM 与 ES2020；NProgress 在老项目里更稳。
3. **生态和实战验证不足**：NProgress 有十年的边角修复、主题、教程与 jQuery 集成；Stride 目前只有本仓库的测试与一次浏览器实测。
4. **简单性更差**：NProgress 只需「引 CSS + 调一行」，Stride 多了实例、Shadow DOM、CSS 变量等概念。
5. **深度定制路径不同**：Shadow DOM 的隔离意味着不能再靠全局选择器硬改内部样式，必须走 CSS 变量或关闭 Shadow 模式。
6. **功能缺口**：NProgress 自带 spinner 选项；Stride 目前没有 spinner，也没有对应的官方主题市场。
7. **trickle 节奏不同**：习惯 NProgress 阶梯增量的人，需要适应 Stride 的渐近速度。

## 快速开始

### 仓库内直接使用

```js
import Stride, { createBar } from './src/stride.js';
```

### 作为包使用

```bash
npm install stride-bar
```

```js
import Stride, { createBar } from 'stride-bar';
```

### `<script>` 标签（UMD）

```html
<script src="dist/stride.umd.js"></script>
<script>
  Stride.start();
  Stride.done();
</script>
```

UMD 构建会暴露 `window.Stride`。Shadow 模式始终在内部注入样式；light DOM 模式若关闭 `injectStyles`，需要自行引入 `dist/stride.css`。

## 用法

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

容器不需要是定位元素：如果它的计算样式是 `position: static`，Stride 会把它改成 `relative`（这是唯一的 DOM 副作用）。

### Promise 集成

```js
try {
  const data = await bar.promise(fetch('/api/data').then((response) => response.json()));
  console.log(data);
} catch (error) {
  // 进度条已经收尾，异常照常抛出
}
```

### 事件

```js
const off = bar.on('progress', ({ progress, status }) => {
  console.log(progress, status);
});

bar.on('done', () => console.log('done'));

off();
```

除实例监听外，宿主元素上还会派发 `stride:start`、`stride:progress`、`stride:done`、`stride:remove` 自定义事件。

## API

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

## 选项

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

数值选项会被夹取到合理区间，非法枚举会回退默认值。`container`、`parent`、`shadow` 属于布局级选项，修改后需要下一次挂载才会生效。

## 主题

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

高度、速度、层级、偏移由选项驱动，会写入宿主元素的内联变量。

## 可访问性

- 进度条本身：`role="progressbar"`、`aria-valuemin="0"`、`aria-valuemax="100"`、实时 `aria-valuenow`（整数百分比）、`aria-label`
- 头部辉光对辅助技术隐藏（`aria-hidden="true"`）
- `ariaBusy: true` 时，加载期间会给容器（或 `<body>`）设置 `aria-busy="true"`；多个实例共享同一容器时使用引用计数，并在结束时恢复原值
- 遵循 `prefers-reduced-motion: reduce`，直接关闭宽度与淡出过渡

## 构建与测试

```bash
npm run build   # 生成 dist/stride.umd.js、dist/stride.umd.cjs、dist/stride.css
npm test        # 构建 + 20 项单元测试
npm run demo    # http://localhost:4317/
npm run downloads  # 抓取下载量并写入 metrics/downloads.json
```

构建脚本本身也零依赖：把 `src/` 下的模块拼成 UMD，并用 Node 内置 `zlib` 输出 gzip 体积。当前 dist 为未压缩产物；生产环境通过打包器引用 ESM 源码时会正常压缩与 tree-shake。

## 下载量统计

npm 官方与 npmmirror 的下载数据由 GitHub Actions 每天自动抓取（[`downloads.yml`](.github/workflows/downloads.yml)），合并保存到 [`metrics/downloads.json`](metrics/downloads.json)，包含两个源的最近一日 / 一周 / 一月、累计下载量与每日明细。工作流每天 UTC 03:17 运行一次，也可以在 Actions 页面手动触发；本地刷新用 `npm run downloads`。

## 已知限制

- 只支持现代浏览器，不支持 IE
- 暂无 spinner 选项
- 容器模式会在必要时把容器改成 `position: relative`
- 同一个实例不适合同时跟踪多个并发 Promise（最后一个 `done()` 会先收尾）

## 目录结构

```
src/
  stride.js      # 实例、单例门面、DOM 生命周期
  model.js       # 纯函数：trickle 曲线、inc 步长
  options.js     # 默认值与归一化
  styles.js      # 由同一模板生成 Shadow / light 两套 CSS
  stride.d.ts    # 类型声明
demo/index.html  # 演示页
scripts/         # 零依赖构建、静态服务与下载统计
test/            # node:test 单元测试
dist/            # 构建产物
metrics/         # GitHub Actions 自动更新的下载量数据
```

## License

MIT
