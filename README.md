# WLDOS 云应用支撑平台

<div align="center">
  <img alt="WLDOS" src="http://gitee.com/wldos/wldos/raw/master/modules/wldos-platform/src/main/resources/resources/store/logo.png" width="100" height="100">
  <h1>WLDOS 云应用支撑平台</h1>
  <p><strong>5分钟构建企业级多租户 SaaS 应用</strong></p>
  <p>
    <a href="http://www.wldos.com">🎬 在线演示</a> •
    <a href="#-快速开始">🚀 快速开始</a> •
    <a href="#-技术交流">💬 加入社区</a> •
    <a href="README.EN.md">English</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/WLDOS-V3.0.3.0-deepskyblue.svg" alt="version">
    <img src="https://img.shields.io/badge/SpringBoot-2.7-green.svg" alt="springboot">
    <img src="https://img.shields.io/badge/React-17-blue.svg" alt="react">
    <a href="https://gitee.com/wldos/wldos/stargazers"><img src="https://gitee.com/wldos/wldos/badge/star.svg?theme=dark" alt="star"></a>
  </p>
</div>

---

## 🌍 愿景与价值

WLDOS 的核心目标是让"能力按需装卸、协作按协议自洽"，从而支撑分布式一体化系统的长期运行。

- **单实例**：动态单体架构 + 模块插件热插拔，让系统在运行期持续获得新能力
- **多实例**：通过服务网格/sidecar 方向的协同机制，让多个副本实例进行自洽协商与能力分工
- **结果导向**：用工程化的方式把系统编排变成可持续受益的能力网络

## ✨ 核心能力

| 能力 | 说明 |
|------|------|
| 🏢 **多租户** | 一套代码服务多个客户，数据完全隔离 |
| 🌐 **多域名** | 不同域名展示不同内容，独立品牌运营 |
| 🔌 **插件热插拔** | 业务模块即插即用，无需重启 |
| 🔗 **联邦协作（多实例）** | 支持多实例分布式协同（服务网格/sidecar 方向），能力分工协同后覆盖同类需求 |
| 🔐 **完整权限** | RBAC + 数据权限 + 多级组织 |
| 📱 **前后端融合** | Spring Boot + React，动态单体架构 |
| 💰 **内容付费** | 内置付费系统，开箱即用 |

## 🚀 快速开始

### 方式一：Maven 启动（推荐）

```bash
# 1. 克隆项目
git clone https://gitee.com/wldos/wldos.git
cd wldos

# 2. 初始化数据库（MySQL 5.7+）
# 执行 wldos-web/db/init.sql

# 3. 修改数据库配置
# 编辑 wldos-web/src/main/resources/application-dev.properties

# 4. 启动后端
mvn clean install -pl com.wldos:wldos-web -am -DskipTests "-Dspring.profiles.active=dev"
mvn -pl com.wldos:wldos-web spring-boot:run "-Dspring.profiles.active=dev"

# 5. 启动前端（与 wldos-ui/pom.xml 一致：frontend-maven-plugin 使用 Yarn，锁文件为 yarn.lock）
cd wldos-ui
yarn install && yarn start

# 6. 访问 http://localhost:8000  账号：admin / admin
```

### 方式二：桌面版安装（Windows）

下载桌面安装包，双击运行，开箱即用。

## 📸 功能截图

<details>
<summary>点击展开截图</summary>

![系统管理](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/wldos.jpeg)
![内容付费](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/KPayCMS.jpeg)
![动态单体架构](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/wldos2.0.jpeg)

</details>

## 💬 技术交流

| 渠道 | 信息 |
|------|------|
| QQ群 | 830355512（群一已满） |
| 公众号 | 元悉世界（id: yuanxiyuzhou） |
| 开源站 | [www.wldos.org](http://www.wldos.org) |

![元悉世界公众号](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/元悉世界公众号.jpg)

---

## 📖 详细文档

<details>
<summary>功能说明</summary>

### 功能说明

WLDOS是个软件家族，目前由开发框架、支撑平台和内容付费三大板块构成，其中框架和支撑平台是通用支撑，内容付费是基于通用支撑展开的最佳实践。  
输出两个项目：WLDOS云应用支撑平台（管理端）和WLDOS内容付费系统（业务端），2.0版本推出动态单体架构融合了前后端分离架构和微服务架构。应用功能结构如下：

#### 1.0 前后端分离架构
![WLDOS支撑平台](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/wldos.jpeg)
![WLDOS内容付费](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/KPayCMS.jpeg)

#### 2.0 动态单体架构
![WLDOS2.0动态单体](https://gitee.com/wldos/wldos/raw/master/wldos-web/store/dev/wldos2.0.jpeg)

### 技术说明

- **语言**：Java8、ReactJs17
- **框架**：Spring Boot 2.7.18（支持 Java17，后期版本支持 Java25）
- **ORM**：Spring Data JDBC 2.4.17，spring-data 是介于 spring-data-jpa 与 jdbc 之间的一个友好框架，兼有二者优点，连接池采用 Boot 自带 Hikari
- **前端**：ReactJs17，AntD Pro V4.5（后期版本支持 React18，antd pro v5）
- **中间件**：Tomcat9（支持换成其他），Apache2 或 Nginx
- **辅助**：自带 Cache、自带 JWT、自带文件服务
- **兼容性**：后端 JDK1.8，前端 IE11+、Google Chrome、Edge 等

**应用架构**：前后端分离，前端 ReactJs，后端 Spring MVC (2.0 推出 WebFlux 架构版)，JWT 认证，无状态，原生兼容 SpringCloud，支持融入 ServiceMesh。

**1.0 核心功能**：系统管理（应用、资源、权限、用户、组织、租户、多域、分类），内容管理，信息发布，内容创作、内容付费（在线付费、在线交付）。

**2.0 规划功能**：服务集成与开放能力、插件扩展管理能力、类 ServiceMesh Ad-hoc 架构支撑能力。

**3.0 规划功能**：软件工厂、云物互联支撑能力、智能建模与机器人系统。

</details>

<details>
<summary>模块介绍</summary>

### 模块介绍

- **wldos-sdk-api**：SDK 契约模块
- **wldos-framework**：WLDOS 开发框架，已经连同 common 包发布到 Maven 中央仓库，建议在项目中直接依赖，防止与官方版本产生分歧
- **wldos-platform**：WLDOS 支撑平台，整个系统管理功能全在这一模块实现
- **wldos-cms**：为支撑平台基础上开发的内容付费管理系统，如果只需要支撑平台，可以仅运行 wldos-platform 模块，启动后在系统管理后台-资源管理清除 cms 的菜单
- **wldos-web**：项目入口模块，资源配置，打 WAR 包或可执行 JAR 从这里开始

</details>

<details>
<summary>安装教程</summary>

### 安装教程

#### 启动后端

1. 后端工程下载到本地，用 IDEA 打开项目
2. 安装 MySQL 数据库脚本，生成数据库  
   数据库脚本在 wldos-web/db 下，MySQL 5.7+（建议 8.0+），数据库用户名、密码见 wldos-web/resources/application-dev.properties
3. 设置文件存储位置  
   默认：`${project-root}\wldos-web\Temp`，如要修改，在 wldos-platform 下找 properties 中相应选项配置
4. 项目更新 Maven 库，服务器端口号默认 8080
5. 安装项目：  
   `mvn clean install -pl com.wldos:wldos-web -am -DskipTests "-Dspring.profiles.active=dev" -P dev`  
   启动项目：  
   `mvn -pl com.wldos:wldos-web spring-boot:run "-Dspring.profiles.active=dev" -P dev`
6. 项目打包：  
   `mvn clean package -pl com.wldos:wldos-web -am -DskipTests "-Dspring.profiles.active=prod" -P prod`

#### 启动前端

1. 下载前端代码到本地，进入 `wldos-ui`，执行 `yarn install`（与 `wldos-ui/pom.xml` 一致）。本地 Node 若为 21+，项目内 `.yarnrc` 已设 `ignore-engines`
2. 执行 `yarn start`，访问地址与端口以终端输出为准（常见为 http://localhost:8000）
3. 登录：超级管理员 admin，密码与用户名相同

#### 部署到服务器

1. 在服务器上安装好 MySQL 5.7、Tomcat 9、Apache 2.4，数据库配置好 DBA 权限的用户，更新配置到 platform/application*.properties 中
2. 把上面第5步安装生成的 WAR 包部署到 Tomcat
3. 启动 Tomcat，系统自动完成数据库的创建和初始化
4. 部署前端 dist 到服务器，配置好静态资源服务器 Apache 或 Nginx 的虚拟主机和对 Tomcat 的反向代理
5. 浏览器访问服务器解析的域名打开首页表示安装成功

</details>

<details>
<summary>开源协议与商用许可</summary>

### 开源协议与商用许可

本项目采用**双许可证模式**：

#### 开源部分（Apache 2.0）

- ✅ 源代码已开放，可商用（无需魔改）
- ✅ 基础框架和 SDK 与商业版一致
- ✅ 功能不受限

**许可证**：Apache License 2.0

#### 非开源部分

- ⚠️ wldos-platform 模块中的非开源部分
- **许可**：WLDOS®商业授权协议
- **说明**：不论主体，可免费用，分发需授权

#### 版本说明

**社区开源版**：
- ✅ 功能完整
- ✅ 契约一致的扩展能力
- ✅ 提供社区技术支持

**商业版**：
- ✅ 功能完整
- ✅ 包含商业能力
- ✅ 提供线上技术支持

#### 如何选择许可证

**使用开源许可证（Apache 2.0）**：
- ✅ 个人学习和研究
- ✅ 开源项目使用
- ✅ 使用社区开源版

**使用商业许可证**：
- ✅ 商业项目使用
- ✅ 需要商业支持

#### 联系方式

- 商业联系：306991142@qq.com
- 开源社区：GitHub/Gitee
- 开源官网：http://wldos.org

</details>

---

## 📦 项目结构

```
wldos根目录
├── modules───────────────────────────────────────────────────────功能模块目录
│   ├── wldos-cms───────────────────────────────────────────────WLDOS内容付费管理系统
│   │   ├── src/main/java/com/wldos/cms
│   │   │   ├── audit──────────────────────────────────────────审计模块
│   │   │   ├── controller─────────────────────────────────────控制器
│   │   │   ├── dao────────────────────────────────────────────数据访问层
│   │   │   ├── entity─────────────────────────────────────────实体类
│   │   │   ├── enums──────────────────────────────────────────枚举定义
│   │   │   ├── policy─────────────────────────────────────────策略模块
│   │   │   ├── query──────────────────────────────────────────查询模块
│   │   │   ├── schedule────────────────────────────────────────定时任务
│   │   │   ├── search─────────────────────────────────────────搜索服务
│   │   │   ├── service─────────────────────────────────────────业务服务
│   │   │   ├── support─────────────────────────────────────────支持模块
│   │   │   └── vo─────────────────────────────────────────────视图对象
│   │   └── pom.xml
│   └── wldos-platform──────────────────────────────────────────WLDOS云应用支撑平台
│       ├── src/main/java/com/wldos
│       │   ├── gateway─────────────────────────────────────────网关模块
│       │   └── platform
│       │       ├── audit──────────────────────────────────────审计模块
│       │       ├── auth────────────────────────────────────────认证授权
│       │       ├── calendar────────────────────────────────────日历模块
│       │       ├── config──────────────────────────────────────配置模块
│       │       ├── core────────────────────────────────────────核心模块
│       │       └── ...
│       └── pom.xml
├── wldos-framework────────────────────────────────────────────WLDOS开发框架
├── wldos-web──────────────────────────────────────────────────项目web入口模块
└── wldos-ui───────────────────────────────────────────────────前端项目
```

---

## 🛠 技术栈

| 层级 | 技术 |
|------|------|
| 后端框架 | Spring Boot 2.7.x, Spring MVC / WebFlux |
| ORM | Spring Data JDBC |
| 安全框架 | JWT, 自带认证授权 |
| 前端框架 | React 17, Ant Design Pro V4.5 |
| 数据库 | MySQL 5.7+ / 8.0+ |
| 缓存 | 自带 Cache |
| 文件存储 | 本地存储服务 |

---

**如果觉得有帮助，请给个 ⭐ Star 支持！**