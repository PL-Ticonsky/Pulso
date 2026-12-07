# Pulso · Android 时间记录

[Español](README.md) · [English](README.en.md) · **简体中文**

记录每项活动所用的时间。启动计时后可继续使用手机，计时在后台持续。回顾历史记录和统计、设定目标，数据保存在设备上。

## 功能与设计

- 创建活动，并开始、暂停或继续计时。可从 Android 通知或小组件查看当前计时。
- 查看统计和目标，导出 CSV 历史记录，并使用 JSON 备份或恢复数据。
- SQLite 保存每个时间片段的开始和结束时间。即使 Android 关闭界面，Pulso 也能根据已结束的片段和正在计时的片段恢复用时。
- Expo Router 管理 `app/` 下的页面与导航。SQLite 代码位于 `src/database/`，Android 原生集成位于 `modules/pulso-native/`。

## 本地构建

准备与 Expo SDK 55 兼容的 Node.js、npm、Android SDK，以及模拟器或开启 USB 调试的手机。

```sh
npm ci
npm run prebuild
npm run android
```

使用开发构建测试通知操作和小组件。安装开发构建后，可用 `npx expo start --dev-client` 重启 Metro。

## 验证与参考资料

运行类型检查与测试套件。验收报告记录了调试版、本地发布版 APK 和 Pixel 7 模拟器测试。实体设备验证与 Google Play 签名分发另行跟踪。

```sh
npm run typecheck
npm test
```

[用户指南](docs/MANUAL_DE_USUARIO.md) · [技术架构](docs/ARQUITECTURA_TECNICA.md) · [Android 小组件](docs/ANDROID_WIDGET.md) · [版本验收](docs/PULSO_1_2_ACCEPTANCE.md)
