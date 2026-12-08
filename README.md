# 提示词档案室

电商视频提示词库。团队共用一个仓库，网页上填、网页上用，一键复制。零后端、零费用、部署在 GitHub Pages。

## 仓库文件

```
index.html          页面结构
assets/app.css      设计系统 + 样式
assets/app.js       全部交互逻辑 + GitHub API
data/prompts.json   共享数据（团队所有提示词都在这）
```

## 部署（一次性，约 3 分钟）

1. 在 GitHub 新建一个 **Public** 仓库，例如 `video-prompt-library`。填这个仓库名时不要勾选 README / .gitignore 初始化。
2. 把本目录所有文件上传到仓库根目录（保持 `assets/`、`data/` 目录结构）。
3. 仓库 `Settings → Pages → Build and deployment`：Source 选 **Deploy from a branch**，Branch 选 `main`、目录 `/ (root)`，保存。
4. 打开 `https://你的用户名.github.io/仓库名/` 即可访问。

## 团队每人配置（一次性）

1. 打开 https://github.com/settings/tokens/new
2. 选 **Fine-grained token** → 授权给上面那个仓库 → 权限只勾选 **Contents: Read and write** → 生成并复制 token（`github_pat_` 开头）。
3. 在网站右上角点齿轮 → 填 owner（你的 GitHub 用户名）、repo（仓库名）、branch（`main`）、token → 点「测试连接」→「保存并同步」。

token 只存在各自浏览器的 localStorage，不会上传到任何服务器。团队成员要做管理员才能给仓库写权限：仓库 `Settings → Collaborators` 添加成员并给 Write 权限。

## 日常使用

- **存**：右上角「新增提示词」→ 填标题和正文 → 选平台/类型/工具/标签 → 保存。自动提交到仓库，带作者和时间。
- **找**：顶部搜索框（按 `/` 快速聚焦）；左侧按平台、类型、工具、标签筛选；可只看收藏。
- **用**：点卡片看详情；正文里 `{{变量}}` 会高亮，点「填变量并复制」填入本次参数，一键生成最终提示词。卡片上的复制图标可跳过变量直接复制原文。
- **收藏 / 使用次数**：只记在你自己浏览器，不写进仓库。

## 提示词写法建议

用 `{{变量名}}` 标记每次要替换的部分，例如：

```
竖屏 9:16，{{性别}}模特身穿{{服装款式}}，站在{{场景}}中，
光线{{光线}}，色调{{色调}}，整体呈现{{风格}}氛围。
```

变量名保持简短一致（如都用 `{{场景}}` 而不是 `{{场景1}}` `{{地点}}`），全库可复用。

## 本地预览

```bash
cd 本目录
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

本地预览处于「本地模式」：数据存浏览器 localStorage。连接 GitHub 后自动切换为团队共享模式。
