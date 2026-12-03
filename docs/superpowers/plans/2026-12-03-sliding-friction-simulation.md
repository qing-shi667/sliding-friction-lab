# 滑动摩擦力仿真平台实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 构建可在浏览器直接运行、可部署到 GitHub Pages 的中文滑动摩擦力虚拟实验平台。

**Architecture:** 使用原生 HTML、CSS、JavaScript 单页实现，无运行时依赖和构建步骤。`app.js` 负责实验状态、物理模型、交互动画、采样和 SVG 图表；GitHub Actions 将静态目录发布到 Pages。

**Tech Stack:** HTML5、CSS3、原生 JavaScript、SVG、GitHub Actions Pages。

**Spec:** `docs/superpowers/specs/2026-12-03-sliding-friction-simulation-design.md`

## Global Constraints

- 不使用外部运行时依赖；图表使用原生 SVG 或 Canvas 绘制。
- 重力加速度使用 `g = 9.8 m/s²`；水平面法向力 `N = mg`，滑动摩擦力 `f = μN`。
- 采用理想水平面、恒定滑动摩擦系数、忽略空气阻力模型，并向用户说明不含静摩擦和速度依赖效应。
- 页面使用中文，读数使用 SI 单位，并适配桌面和手机。

---

## 文件结构

- `index.html`：语义化页面结构、仿真舞台、参数控件、读数、实验指导、数据记录表。
- `styles.css`：视觉样式、仿真舞台绘制、响应式布局、焦点与高对比状态。
- `app.js`：状态与物理计算、交互、动画循环、采样记录、SVG 图表、CSV 导出。
- `README.md`：本地预览、模型公式与假设、GitHub Pages 使用说明。
- `.github/workflows/pages.yml`：Pages 构建与部署工作流。

## Tasks

### Task 1: 页面骨架与实验控制

**Files:** Create `index.html`, `styles.css`。

**Interfaces:** 提供固定 DOM 钩子：`#mass`, `#surface`, `#pull-force`, `#run`, `#reset`, `#sample`, `#export`, `#clear-records`, `#simulation`, `#records-body`, `#force-chart`；样式按这些语义结构布置。

- [ ] 建立中文页面，包含标题与步骤说明、仿真舞台、质量/材质/拉力/速度控制、读数卡、图表、实验表格和模型边界说明。
- [ ] 用 HTML/CSS 绘制桌面上的水平面、物块、方向箭头及弹簧测力计外观；保持装饰不承载唯一的信息。
- [ ] 添加窄屏布局和键盘焦点样式，检查控件标签、按钮可访问名称和表格标题。
- [ ] 手动打开页面检查布局、控件名称和窄屏堆叠；完成后提交页面骨架。

### Task 2: 物理模型与仿真交互

**Files:** Modify `app.js`, `index.html`, `styles.css`。

**Interfaces:** 在 `app.js` 定义 `calculatePhysics({ massKg, mu, pullN, velocity })`，返回 `{ normalN, frictionN, netForceN, accelerationMps2, velocityMps }`；定义 `render(state)`、`startSimulation()`、`pauseSimulation()`、`resetSimulation()`。使用 `#mass`, `#surface`, `#pull-force`, `#run`, `#reset` DOM 钩子。

- [ ] 添加材料参数表：木板 μ=0.30、橡胶 μ=0.80、冰面 μ=0.05；质量范围 0.5–10 kg，拉力范围 0–100 N，实验速度范围 0.25–2×。
- [ ] 实现 `calculatePhysics`：`normalN = massKg * 9.8`，`frictionN = mu * normalN`；当速度非零时，摩擦力方向与速度相反，净力按拉力和摩擦方向合成；物块停止时不允许速度穿过零点反向漂移。
- [ ] 将滑块输入同步显示，更新法向力、摩擦力、拉力、速度、加速度和模型中的物块位置；按钮切换开始/暂停状态，重置恢复默认值。
- [ ] 用 `requestAnimationFrame` 和时间步长推进模拟，避免标签页暂停后产生巨大跳跃；动画结束/暂停时同步按钮状态。
- [ ] 手动改变质量、材质和拉力，核对 `N=mg` 与 `f=μN` 的读数；检查开始、暂停、重置及低拉力停止情形。

### Task 3: 实验采样、图表与 CSV

**Files:** Modify `index.html`, `app.js`, `styles.css`。

**Interfaces:** 使用 `#sample`, `#clear-records`, `#export`, `#records-body`, `#force-chart`；采样对象字段为 `{ index, massKg, surfaceName, mu, pullN, normalN, frictionN, velocityMps }`。定义 `addSample()`、`renderRecords()`、`renderChart()`、`exportCsv()`。

- [ ] 实现采样按钮，将当前参数和结果追加到会话记录，并在表格中格式化显示单位。
- [ ] 用 SVG 显示按样本的滑动摩擦力柱形图；重绘图表时清理旧元素，坐标轴、刻度和数据标签可读。
- [ ] 实现清空记录并同步更新表格及图表；空记录状态显示清楚。
- [ ] 实现 UTF-8 BOM、带表头并正确转义逗号/引号/换行的 CSV 下载。
- [ ] 手动采集多条不同质量或材质数据，检查图表变化、清空效果和导出文件中的中文及数值。

### Task 4: 发布配置、文档与上线

**Files:** Create `README.md`, `.github/workflows/pages.yml`。

**Interfaces:** 工作流在默认分支触发，使用 `actions/checkout`、`actions/configure-pages`、`actions/upload-pages-artifact`、`actions/deploy-pages`；发布根目录为仓库根目录静态内容。

- [ ] 编写 README，列出本地打开方式、参数范围、计算公式、简化模型条件和 Pages 部署路径。
- [ ] 配置 GitHub Actions：对默认分支 push 执行 Pages artifact 上传与部署，并设置必要的 `pages: write` 和 `id-token: write` 权限及 `github-pages` environment。
- [ ] 手动核对文件路径、链接和工作流 YAML 结构，检查 `index.html` 引用的资源均为相对路径。
- [ ] 确认用户 GitHub 账号身份，创建或选定仓库并推送；检查 Actions 部署结果后提供仓库与 Pages 地址。

## 自查

- 页面、控件与模型范围对应设计说明“页面结构与交互”。
- `calculatePhysics` 和 Task 2 覆盖物理公式、方向和状态要求。
- Task 3 覆盖采样、表格、图表、清空和 CSV 验收项。
- Task 1 与 README 覆盖响应式、键盘焦点、说明和 SI 单位要求。
- Task 4 覆盖 GitHub Pages 发布与链接检查。
- 本计划不引入用户账户、后端或外部图表依赖。
