# WHV & H-1B 抽签模拟器

一个纯前端、无账号、无广告、无追踪的签证概率转盘模拟器，同时支持 GitHub Pages 和 Android。

## 概率口径

- WHV：2024–25 使用 14.64% 已核实最终获签概率；2025–26 使用 11.86% 满额估算；2026–27 至 2028–29 提供中性、人数不增长、持续高增长三种预测情景。
- H-1B 学位拆分模型：非美国硕士专项资格为 12.4% / 23.3% / 32.9% / 41.2%；符合美国硕士专项资格为 25.7% / 44.8% / 59.0% / 69.5%。
- H-1B DHS 合并模型：15.29% / 30.58% / 45.87% / 61.16%。

所有单次和批量模拟都使用浏览器或 Android WebView 提供的安全随机数。模拟结果不代表真实签证结果。

## 本地运行

```bash
npm install
npm run dev
```

## 构建网页

```bash
npm run build
```

## 构建 Android APK

```bash
npm run android:apk
```

调试 APK 输出在 `android/app/build/outputs/apk/debug/`。

## 发布到 GitHub Pages

1. 登录 GitHub，新建一个公开仓库，不要勾选自动创建 README。
2. 把仓库地址发给 Codex，由 Codex 初始化、提交并推送本目录。
3. 仓库首次推送后，打开 **Settings → Pages**，将 Source 选择为 **GitHub Actions**。
4. 等待仓库里的 `Deploy GitHub Pages` 工作流完成，即可获得免费网页地址。

项目已经包含 `.github/workflows/deploy-pages.yml`，不需要购买服务器或域名。

## 许可证

本项目采用 [MIT License](LICENSE)。
