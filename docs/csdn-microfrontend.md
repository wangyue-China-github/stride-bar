# CSDN 稿件：微前端切入版（短稿）

## 标题（三选一）

- 微前端里最容易被忽略的样式冲突：从一条进度条说起
- 微前端下的进度条怎么做？我用 Stride 替代了 NProgress
- 子应用各加载各的：Stride，一个支持 Shadow DOM 隔离与多实例的进度条库

## 摘要

微前端里多个子应用并行加载时，NProgress 的全局单例和全局选择器覆写会带来两个问题：进度条只能有一条，样式还可能互相污染。本文从微前端场景切入，介绍零依赖进度条库 Stride 的实例化挂载、Shadow DOM 隔离、`aria-busy` 引用计数和基于时间的 trickle，并附上示例代码与实测数据。

## 标签

`微前端` `前端` `JavaScript` `进度条` `Shadow DOM` `NProgress` `开源`

---

## 正文

在微前端项目里接入 NProgress，你大概率会遇到两个问题：

1. **进度条只有一条**。子应用 A 在拉资源，子应用 B 在上传文件，两个都在调 `NProgress.start()`——结果是全局那一条进度条忽上忽下，谁先 `done()` 谁就把别人的进度也收尾了；
2. **样式互相污染**。想改个颜色就得覆写 `#nprogress .bar` 全局选择器，A 子应用改了主题，B 子应用跟着变；再加上各子应用技术栈不同、样式方案不同，冲突几乎不可避免。

于是我写了一个新库 **Stride**（npm 包名 `stride-bar`），把「全局单例」改成了「可创建的实例」，并用 Shadow DOM 和 CSS 变量解决隔离问题。

- GitHub：<https://github.com/wangyue-China-github/stride-bar>
- npm：<https://www.npmjs.com/package/stride-bar>
- 在线演示：<https://wangyue-China-github.github.io/stride-bar/demo/>

![多实例与局部挂载](https://wangyue-China-github.github.io/stride-bar/docs/preview-instances.png)

## 为什么适合微前端

### 1. 实例挂载到任意容器

```js
import { createBar } from 'stride-bar';

const bar = createBar({
  container: '#sub-app-panel',
  height: 3,
  ariaBusy: true,
});
bar.start();
bar.done();
```

每个子应用、每个加载区域都可以有自己的实例，进度互不干扰，也不占用整页顶部。容器如果是 `position: static`，Stride 会自动把它改成 `relative`——这是唯一的 DOM 副作用。

### 2. 默认 Shadow DOM，样式天然隔离

默认开启 Shadow DOM：页面样式进不来，组件样式出不去。子应用 A 改主题不会影响 B，宿主页面也不会因为全局 CSS reset 把进度条弄坏。

```js
// 子应用 A：紫色主题
createBar({
  container: '#app-a',
  theme: {
    '--stride-gradient': 'linear-gradient(90deg, #7c3aed, #e879f9)',
  },
});

// 子应用 B：青色主题，互不影响
createBar({
  container: '#app-b',
  theme: {
    '--stride-gradient': 'linear-gradient(90deg, #22d3ee, #a5f3fc)',
    '--stride-glow-color': 'rgba(103, 232, 249, 0.5)',
  },
});
```

需要兼容老样式方案时也可以 `shadow: false`，并选择是否自动注入 light DOM 样式。

### 3. `aria-busy` 引用计数，共享容器不会互相踩

多个子应用进度条如果共享同一个容器，开启 `ariaBusy: true` 后 Stride 内部用**引用计数**管理 `aria-busy`：所有实例都结束了才移除，并恢复容器原来的值——不会出现 A 结束就把 B 的 busy 状态清掉的情况。

### 4. Promise 集成，异步请求不用记着收尾

```js
try {
  const data = await bar.promise(fetch('/api/list').then((r) => r.json()));
} catch (e) {
  // 失败也会收尾，异常照常抛出
}
```

### 5. 基于真实耗时的 trickle

不是 NProgress 那种固定阶梯增量，而是按真实耗时做渐近缓动：后台标签页被节流后恢复会自动补偿，进度只增不减，最多到 99.4%，留出 `done()` 的收尾空间。

### 6. 其他工程细节

- **零运行时依赖**，自带 `.d.ts`，ESM 优先，同时提供 UMD / CommonJS 构建；
- **无障碍**：`role="progressbar"`、实时 `aria-valuenow`、`aria-label`，遵循 `prefers-reduced-motion`；
- **SSR 安全**：没有 DOM 时调用不报错，退化为逻辑状态机；
- **事件**：实例级 `on/off`，以及宿主元素上的 `stride:start` / `stride:progress` / `stride:done` / `stride:remove` 自定义事件，方便子应用间解耦通信。

## 三分钟上手

```bash
npm install stride-bar
```

```js
import Stride, { createBar } from 'stride-bar';

// 1) 全局顶部：保留 NProgress 手感
Stride.configure({ height: 4, ariaLabel: '页面加载' });
Stride.start();
Stride.inc();
Stride.done();

// 2) 局部实例：挂到自己的容器
const bar = createBar({ container: '#card-rail', ariaBusy: true });
bar.start();
bar.set(0.4);
bar.done();
```

UMD 方式：

```html
<script src="dist/stride.umd.js"></script>
<script>Stride.start(); Stride.done();</script>
```

## 实测数据与对比

| 项目 | Stride 0.1.0 | NProgress 0.2.0（官方 min） |
| --- | --- | --- |
| 运行模型 | 多实例 + 单例门面，可挂任意容器 | 全局单例，固定窗口顶部 |
| 样式隔离 | 默认 Shadow DOM；CSS 变量主题 | 手动引 CSS，全局选择器覆写 |
| 可访问性 | progressbar 角色、实时 `aria-valuenow`、`aria-busy`、reduced motion | 无内建 ARIA |
| Promise | `bar.promise(p)` 自动收尾 | 无 |
| 体积（gzip） | 4.72 KB JS + 0.71 KB CSS（未压缩产物） | 1.67 KB JS + 0.54 KB CSS |
| 浏览器 | 现代浏览器（ES2020、Shadow DOM） | 含很老的项目与 jQuery 集成 |

单元测试 20 项（`node:test`）全部通过；顶部/底部、容器模式、Shadow/light 双模式、`aria-busy` 引用计数均已用 Edge headless 实测。

客观地说，NProgress 有十年以上的实战验证和丰富主题，Stride 还是新库；但如果你在做微前端、组件库或现代框架项目，需要**多条进度条并行 + 样式隔离 + 可访问性**，Stride 会更顺手。另外 Stride 目前没有 spinner，也不支持 IE。

## 链接汇总

- GitHub：<https://github.com/wangyue-China-github/stride-bar>
- npm：<https://www.npmjs.com/package/stride-bar>
- 在线演示：<https://wangyue-China-github.github.io/stride-bar/demo/>（可交互切换高度、位置、主题，查看事件流）
- MIT 协议，欢迎 Issue / PR / Star
