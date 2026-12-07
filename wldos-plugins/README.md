本仓库为 **WLDOS 官方插件** 与 **plugin-demo 演示工程**。第三方请在自有 Maven 工程中复制 demo 结构开发，交付物为 **`mvn clean package` 产出的插件 zip**，在已部署 WLDOS 的 **插件管理** 中上传安装。

## 快速导航

- [plugin-demo](./plugin-demo/) — 首选模板与端到端示例
- [plugin-config-template.yml](./plugin-config-template.yml) — `plugin.yml` 字段模板（可复制改名）
- [UI 目录约定](#ui目录约定)
- [安装包构建命令（全部插件）](#安装包构建命令全部插件)
- [构建说明](#构建说明)
- [插件 API 写法](#插件-api开发者怎么写)
- [插件配置约定](#插件配置文件)
- [数据库脚本](#数据库脚本管理)
- [pluginConfig](#前端插件配置-pluginconfig---2025-10-28-更新-)


插件结构：

```plaintext
# 构建前的插件模块结构（开发时）
demo-plugin/
├── plugin.yml                       # 插件配置文件（与pom.xml平行）
├── pom.xml                          # Maven配置
├── build-ui.sh（或者build-ui.bat）   # 构建脚本
├── README.md                        # 说明文档
└── src/
    ├── main/
    │   ├── java/                    # Java源代码
    │   ├── resources/               # 资源文件目录
    │   │   ├── application.yml      # 应用配置（可选）
    │   │   ├── i18n/                # 国际化资源（可选）
    │   │   │   ├── messages_zh_CN.properties
    │   │   │   └── messages_en_US.properties
    │   │   ├── icons/             # 图标文件（可选）
    │   │   │   ├── images/          # 展示图片（可选）
    │   │   │   └── docs/            # 文档文件（可选）
    │   ├── database/                # 数据库脚本目录
    │   │   ├── create-tables.sql    # 创建表脚本
    │   │   ├── drop-tables.sql      # 删除表脚本
    │   │   └── upgrade-*.sql        # 升级脚本（可选）
    │   └── ui/                      # UI源码目录
    │       ├── config/              # UmiJS 配置文件
    │       │   ├── routes.js        # 路由配置（必需）
    │       │   ├── config.js        # UmiJS 主配置
    │       │   └── defaultSettings.js
    │       ├── src/                 # 前端源码
    │       │   ├── components/      # 组件目录（首字母大写）
    │       │   ├── pages/          # 页面目录（小写）
    │       │   └── utils/          # 工具函数
    │       ├── package.json         # 依赖管理
    │       ├── rollup.config.js    # Rollup 构建配置（实际使用）
    │       ├── README.md           # UI说明文档
    │       └── dist/               # 构建输出目录
    │           └── esm/            # ESM 格式输出
    │               └── *.js        # 各页面的 ESM 模块文件
    └── assembly/
        └── package.xml              # 打包配置

# 构建后的插件包结构（安装时）
demo-plugin.zip
├── plugin.yml                       # 插件配置文件
├── demo-plugin.jar                  # 插件主程序包
├── ui/                              # 插件UI目录（构建后的UMD文件）
│   └── index.js                     # UMD格式的UI模块文件
├── icons/                          # 图标目录
│   ├── demo-16x16.png             # 小图标
│   ├── demo-32x32.png             # 中图标
│   └── demo-64x64.png             # 大图标
├── images/                         # 展示图片目录
│   ├── screenshot1.png            # 功能截图1
│   ├── screenshot2.png            # 功能截图2
│   └── banner.png                 # 横幅图片
├── database/                      # 数据库脚本目录
│   ├── create-tables.sql         # 创建表脚本
│   ├── drop-tables.sql           # 删除表脚本
│   └── upgrade-*.sql             # 升级脚本（可选）
└── docs/                          # 文档目录
    ├── index.md                   # 主文档
    └── CHANGELOG.md               # 变更日志
```

docs/index.md:
```markdown
# WLDOS演示插件

## 简介
这是一个WLDOS框架的演示插件，用于展示插件的基本功能和使用方法。

## 功能特性
- 功能1：XXX
- 功能2：XXX
- 功能3：XXX

## 使用说明
1. 安装插件
2. 配置参数
3. 启用插件

## API文档
...
```

docs/CHANGELOG.md:
```markdown
# 更新日志

## [1.0.0] - 2024-03-21
### 新增
- 初始版本发布
- 基础功能实现
- 完整文档支持

### 修复
- 无

### 变更
- 无
```

图片资源建议：
1. icons/
   - demo-16x16.png: 浅色系简洁图标，适合菜单显示
   - demo-32x32.png: 中等大小，用于工具栏
   - demo-64x64.png: 大图标，用于插件市场展示

2. images/
   - screenshot1.png: 主要功能界面截图 (建议 1280x720)
   - screenshot2.png: 配置界面截图 (建议 1280x720)
   - banner.png: 市场展示横幅 (建议 1920x320)

## UI目录约定

### 目录结构说明

#### 构建前的UI源码目录（开发时）
插件的UI源码位于 `src/main/ui/` 目录下，包含所有开发相关的文件：

#### 必需文件
- `config/routes.js`: 路由配置文件，定义页面路由（必需）
- `package.json`: 依赖管理文件（必需）
- `rollup.config.js`: Rollup 构建配置文件（实际使用）
- `src/pages/`: 页面组件目录（必需）

#### 构建后的UI目录（安装时）
构建完成后，UI文件会被打包到插件的 `ui/` 目录下，包含 ESM 格式的模块文件。

### UI构建方式

实际插件使用 Rollup 构建 ESM 格式的模块文件：

#### ESM模块构建（实际使用）
- **构建输出**: 多个ESM模块文件（`dist/esm/*.js`），每个页面一个文件
- **文件格式**: ESM (ES Module)
- **依赖管理**: 外部依赖注入（React、ReactDOM、Ant Design）
- **优势**: 
  - 按需加载，只加载当前页面需要的模块
  - 文件小、加载快
  - 依赖统一管理
  - 支持代码分割和懒加载

### Rollup配置示例

#### ESM模块构建配置（实际使用）
实际插件使用 Rollup 构建 ESM 格式的模块文件，支持多入口构建：

```javascript
// rollup.config.js
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import babel from '@rollup/plugin-babel';
import globals from './rollup-plugin-globals.js';
import routesConfig from './config/routes.js';

// 从路由配置生成多入口
const inputs = {};
routesConfig.forEach(route => {
  if (route.component) {
    const componentPath = route.component.replace(/^\.\//, '');
    inputs[componentPath] = `src/pages/${componentPath}/index.jsx`;
  }
});

export default {
  input: inputs,
  output: {
    dir: 'dist/esm',
    format: 'es',
    entryFileNames: '[name].js',
    globals: {
      'react': 'React',
      'react-dom': 'ReactDOM',
      'antd': 'antd'
    }
  },
  external: ['react', 'react-dom', 'antd'],
  plugins: [
    resolve(),
    commonjs(),
    babel({ babelHelpers: 'bundled' }),
    globals()
  ]
};
```

**配置说明**：
- 使用 Rollup 构建 ESM 格式的模块文件
- 支持多入口构建，为每个页面生成独立的 ESM 文件
- 输出到 `dist/esm/` 目录，文件名为 `[name].js`（如 `scheduler.js`、`tasks.js`）
- 外部依赖（React、ReactDOM、antd）由主应用提供
- 路由配置在 `config/routes.js` 中定义

### 路由配置格式
`config/routes.js` 文件定义插件的页面路由，与 `plugin.yml` 中的 `menus` 配置对应：

```javascript
// config/routes.js
const routes = [
  {
    path: '/admin/your/home',      // 对应 plugin.yml 中的 menus[].path
    component: './home',            // 对应 src/pages/home/index.jsx
  },
  {
    path: '/admin/your/list',
    component: './list',            // 对应 src/pages/list/index.jsx
  },
];

export default routes;
```

**说明**：
- `path` 必须与 `plugin.yml` 中 `menus[].path` 一致
- `component` 使用相对路径 `./` 表示 `src/pages/` 目录
- Rollup 会根据路由配置生成对应的 ESM 文件

### 构建输出

#### 开发时的构建输出
- **ESM模块构建**: 构建后的文件输出到 `src/main/ui/dist/esm/` 目录下，每个页面生成独立的 ESM 文件（如 `scheduler.js`、`tasks.js`）

#### 安装时的UI目录
构建完成后，Maven会将 `dist/esm/` 目录下的文件复制到插件的 `ui/esm/` 目录中：
- 插件包中的 `ui/esm/` 目录包含所有页面的 ESM 模块文件
须保证 `config/routes.js` 与 `plugin.yml` 菜单 path 一致，页面入口在 `src/pages/`。

### 权限配置

页面与操作在 **`plugin.yml` 的 `menus`** 中声明；与后端接口、前端请求路径对齐即可。

### 开发建议

#### Rollup ESM 构建的优势
1. **按需加载**: 只加载当前页面需要的模块，提升性能
2. **统一依赖管理**: 外部依赖由主应用提供，避免版本冲突
3. **更好的缓存策略**: 每个页面独立文件，便于缓存管理
4. **代码分割**: 自动代码分割，减少初始加载时间
5. **开发体验**: 与主应用使用相同的 UmiJS 框架，开发体验一致

#### 构建脚本示例
```bash
#!/bin/bash
# build-ui.sh

cd src/main/ui
yarn install
yarn build

echo "UI构建完成！"
echo "构建输出: src/main/ui/dist/esm/*.js"
```

#### 插件打包配置
```xml
<!-- src/assembly/package.xml -->
<fileSet>
    <directory>${basedir}/src/main/ui/dist</directory>
    <outputDirectory>ui</outputDirectory>
    <includes>
        <include>**/*</include>
    </includes>
    <useDefaultExcludes>false</useDefaultExcludes>
    <fileMode>0644</fileMode>
    <directoryMode>0755</directoryMode>
</fileSet>
```

## 安装包构建命令（全部插件）

交付物均为 **插件安装 zip**（根目录 `plugin.yml` + 插件 jar + 构建后的 `ui/` 等）。构建**不会**自动写入数据库，需在管理端 **插件管理** 上传安装，或由安装包/发版流程携带 zip 后手工或脚本安装。

以下命令均在**仓库根目录**执行（`wldos`），Windows / macOS / Linux 相同；`-DskipTests` 可按需去掉。

### 单个开源插件（本目录子模块）

```bash
# 示例：全栈演示 plugin-demo（含 UI 的 yarn install + build:esm + assembly）
mvn clean package -pl com.wldos:plugin-demo -am -DskipTests
```

仅打 **Hook 示例**（`wldos-plugin-demo`，无 UI 或 UI 极轻）：

```bash
mvn clean package -pl com.wldos:wldos-plugin-demo -am -DskipTests
```

仅改前端、不打 jar/zip 时，可在子模块内执行 `build-ui.bat` / `build-ui.sh`（见各插件目录），再 `mvn package` 打 zip。

**开源插件 zip 默认输出目录**（各子模块 `pom.xml` 中 `assembly` 配置）：

`wldos-web/plugin-packages/`

例如：`plugin-demo.zip`、`wldos-plugin-demo.zip`（文件名 = Maven `artifactId`，与 `plugin.yml` 的 `code` 可以不同）。

### 本目录全部开源插件（`wldos-plugins` 聚合）

当前聚合子模块见 [pom.xml](./pom.xml) 的 `<modules>`（含 `plugin-demo`、`wldos-plugin-demo` 等）：

```bash
mvn clean package -pl com.wldos:wldos-plugins -amd -DskipTests
```

或进入聚合目录：

```bash
cd wldos-plugins
mvn clean package -DskipTests
```


### 构建前提（常见）

| 项 | 说明 |
| --- | --- |
| JDK | 8（与父 POM 一致） |
| Maven | 仓库根构建或 `-pl … -am` 拉齐 `wldos-framework` 等依赖 |
| Node / Yarn | 带 UI 的插件由 `frontend-maven-plugin` 使用 **`wldos-ui` 目录下**安装的 Node（`v20.19.4` / Yarn `1.22.x`），首次构建会下载 |
| 安装验证 | 管理端上传 zip → 启用 → 多站时挂载站点应用/资源 → 刷新鉴权缓存 |

更细的单模块步骤见 [plugin-demo/README.md](./plugin-demo/README.md)。

## 构建说明

- **构建工具**: Rollup（实际使用）
- **输出格式**: ESM (ES Module)
- **多入口构建**: 为每个页面生成独立的 ESM 文件
- **路由配置**: 在 `config/routes.js` 中定义，与 `plugin.yml` 中的菜单路径对应
- **页面组件**: 位于 `src/pages/{pageName}/index.jsx`
- **构建输出**: `dist/esm/{pageName}.js`

### 最佳实践

#### 1. 项目结构
```
demo_plugin
├── plugin.yml          # 插件配置（包含 menus 和 hooks）
├── pom.xml             # Maven配置
├── build-ui.sh（或build-ui.bat）   # 构建脚本
└── src/main/
    ├── java/           # Java源代码
    ├── resources/      # 资源文件
    │   ├── application.yml
    │   └── i18n/       # 国际化资源（可选）
    ├── database/       # 数据库脚本目录
    │   ├── create-tables.sql
    │   ├── drop-tables.sql
    │   └── upgrade-*.sql
    └── ui/             # UI源码目录
        ├── config/     # UmiJS 配置
        │   └── routes.js  # 路由配置（必需）
        ├── src/        # 前端源码
        │   ├── components/  # 组件目录（首字母大写）
        │   ├── pages/      # 页面目录（小写）
        │   └── utils/      # 工具函数
        ├── package.json    # 依赖配置
        ├── rollup.config.js # Rollup 构建配置
        └── dist/       # 构建输出目录
            └── esm/    # ESM 格式输出
                └── *.js  # 各页面的 ESM 模块文件
```

#### 2. 页面组件导出
每个页面组件在 `src/pages/{pageName}/index.jsx` 中定义：

```javascript
// src/pages/home/index.jsx
import React from 'react';
import { Card, Button } from 'antd';

export const HomePage = () => {
  return (
    <Card>
      <h1>首页</h1>
      <Button type="primary">操作</Button>
    </Card>
  );
};

// 默认导出（Rollup 会将其构建为 ESM 模块）
export default HomePage;
```

**说明**：
- 每个页面组件独立文件，位于 `src/pages/{pageName}/index.jsx`
- 使用 `export default` 导出组件
- Rollup 会为每个页面生成独立的 ESM 文件（`dist/esm/{pageName}.js`）
须保证 `config/routes.js` 与 `plugin.yml` 菜单 path 一致，页面入口在 `src/pages/`。

#### 3. 路由配置
路由配置在 `config/routes.js` 中定义，与 `plugin.yml` 中的 `menus` 配置对应：

```javascript
// config/routes.js
const routes = [
  {
    path: '/admin/demo/home',      // 对应 plugin.yml 中的 menus[].path
    component: './home',            // 对应 src/pages/home/index.jsx
  },
  {
    path: '/admin/demo/list',
    component: './list',            // 对应 src/pages/list/index.jsx
  },
];

export default routes;
```

#### 4. 开发流程和本地前后端分别打包
1. 在 `plugin.yml` 中配置菜单（`menus`）和钩子（`hooks`）
2. 在 `config/routes.js` 中配置路由，对应 `plugin.yml` 中的菜单路径
3. 在 `src/pages/` 中开发页面组件
4. 运行 `build-ui.sh` 或 `build-ui.bat` 构建UI
5. 运行 `mvn package` 打包插件
6. 安装测试

### 故障排除

#### 常见问题
1. **模块加载失败**: 检查 ESM 格式和路由配置
2. **页面未找到**: 确保路由配置与 `plugin.yml` 中的菜单路径一致
3. **依赖冲突**: 使用外部依赖配置，避免打包核心库
4. **构建失败**: 检查Node.js版本和依赖安装
5. **路由不匹配**: 确保 `config/routes.js` 中的 `path` 与 `plugin.yml` 中的 `menus[].path` 完全一致

#### 调试技巧
- 使用浏览器开发者工具检查网络请求
- 查看控制台错误信息
- 验证构建输出文件格式（ESM 模块）
- 检查路由配置是否与菜单配置一致
- 测试 ESM 模块加载和页面渲染

## 插件 API（开发者怎么写）

插件业务接口与前端请求的**写法**以 [plugin-demo](./plugin-demo/) 为准（Controller 相对路径、`utils/api.js` / `utils/request.js`）。

### 插件配置文件

安装包根目录须有 **`plugin.yml`**（或 `plugin.properties`，推荐 YAML）。字段须通过平台安装校验，否则上传失败。

| 用途 | 文件 |
|------|------|
| 复制改名、字段与常见错误 | [plugin-config-template.yml](./plugin-config-template.yml) |
| 可安装运行的完整示例 | [plugin-demo/plugin.yml](./plugin-demo/plugin.yml) |

**必填根字段**：`code`、`name`、`version`、`description`、`author`、`mainClass`（与 `main` 二选一即可，不需同时写两行）。

**常用节**：

- **`menus`**：管理端/用户端菜单与按钮；`resourceType` 仅用 `admin_plugin_menu`、`admin_plugin_button`、`plugin_menu`、`plugin_button`；按钮项须写 `method`；页面菜单须写 `component`，与 `src/main/ui/config/routes.js`、`src/pages/` 一致。
- **`hooks`**（可选）：扩展点注册，见 [plugin-demo](./plugin-demo/)。

**废弃写法**（会导致校验失败或无效）：根字段用 `pluginCode` / `id`；独立节 `permissions`、`database`（库脚本只放 `src/main/database/`，见 [数据库脚本管理](#数据库脚本管理)）。

更多展示类可选字段（`category`、`icon`、`autoStart` 等）见模板文件。

### Maven 配置模板

#### pom.xml 配置模板
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 
         http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <groupId>com.wldos.plugin</groupId>
    <artifactId>demo-plugin</artifactId>
    <version>1.0.0</version>
    <packaging>jar</packaging>

    <name>WLDOS演示插件</name>
    <description>WLDOS平台演示插件</description>

    <properties>
        <maven.compiler.source>8</maven.compiler.source>
        <maven.compiler.target>8</maven.compiler.target>
        <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
        <wldos.version>1.0.0</wldos.version>
    </properties>

    <dependencies>
        <!-- WLDOS框架依赖 -->
        <dependency>
            <groupId>com.wldos</groupId>
            <artifactId>wldos-framework</artifactId>
            <version>${wldos.version}</version>
            <scope>provided</scope>
        </dependency>

        <!-- WLDOS平台依赖 -->
        <dependency>
            <groupId>com.wldos</groupId>
            <artifactId>wldos-platform</artifactId>
            <version>${wldos.version}</version>
            <scope>provided</scope>
        </dependency>

        <!-- Spring Boot Starter -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter</artifactId>
            <scope>provided</scope>
        </dependency>

        <!-- 数据库相关 -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jdbc</artifactId>
            <scope>provided</scope>
        </dependency>

        <!-- 工具类 -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <scope>provided</scope>
        </dependency>

        <!-- 测试依赖 -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <!-- 编译插件 -->
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-compiler-plugin</artifactId>
                <version>3.8.1</version>
                <configuration>
                    <source>8</source>
                    <target>8</target>
                    <encoding>UTF-8</encoding>
                </configuration>
            </plugin>

            <!-- 资源文件处理 -->
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-resources-plugin</artifactId>
                <version>3.2.0</version>
                <configuration>
                    <encoding>UTF-8</encoding>
                </configuration>
            </plugin>

            <!-- 打包插件 -->
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-assembly-plugin</artifactId>
                <version>3.3.0</version>
                <configuration>
                    <descriptors>
                        <descriptor>src/assembly/package.xml</descriptor>
                    </descriptors>
                    <finalName>${project.artifactId}-${project.version}</finalName>
                    <appendAssemblyId>false</appendAssemblyId>
                </configuration>
                <executions>
                    <execution>
                        <id>make-assembly</id>
                        <phase>package</phase>
                        <goals>
                            <goal>single</goal>
                        </goals>
                    </execution>
                </executions>
            </plugin>
        </plugins>
    </build>
</project>
```

### Assembly 打包配置模板

#### src/assembly/package.xml 配置模板
```xml
<assembly xmlns="http://maven.apache.org/ASSEMBLY/2.1.0"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://maven.apache.org/ASSEMBLY/2.1.0 
          http://maven.apache.org/xsd/assembly-2.1.0.xsd">
    
    <id>plugin</id>
    <formats>
        <format>zip</format>
    </formats>
    <includeBaseDirectory>false</includeBaseDirectory>

    <fileSets>
                 <!-- 插件配置文件 -->
         <fileSet>
             <directory>${basedir}</directory>
             <outputDirectory>/</outputDirectory>
             <includes>
                 <include>plugin.yml</include>
                 <include>plugin.properties</include>
             </includes>
             <useDefaultExcludes>false</useDefaultExcludes>
             <fileMode>0644</fileMode>
         </fileSet>
         
         <!-- 注意：Hook配置在 plugin.yml 的 hooks 节中，不需要单独的 hooks.json 文件 -->

        <!-- 插件JAR包 -->
        <fileSet>
            <directory>${project.build.directory}</directory>
            <outputDirectory>/</outputDirectory>
            <includes>
                <include>${project.artifactId}-${project.version}.jar</include>
            </includes>
            <useDefaultExcludes>false</useDefaultExcludes>
            <fileMode>0644</fileMode>
        </fileSet>

        <!-- UI构建文件 -->
        <fileSet>
            <directory>${basedir}/src/main/ui/dist</directory>
            <outputDirectory>ui</outputDirectory>
            <includes>
                <include>**/*</include>
            </includes>
            <useDefaultExcludes>false</useDefaultExcludes>
            <fileMode>0644</fileMode>
            <directoryMode>0755</directoryMode>
        </fileSet>
        <!-- 注意：实际构建输出为 dist/esm/*.js，会被复制到 ui/esm/ 目录 -->

        <!-- 图标文件 -->
        <fileSet>
            <directory>${basedir}/src/main/resources/icons</directory>
            <outputDirectory>icons</outputDirectory>
            <includes>
                <include>**/*</include>
            </includes>
            <useDefaultExcludes>false</useDefaultExcludes>
            <fileMode>0644</fileMode>
            <directoryMode>0755</directoryMode>
        </fileSet>

        <!-- 展示图片 -->
        <fileSet>
            <directory>${basedir}/src/main/resources/images</directory>
            <outputDirectory>images</outputDirectory>
            <includes>
                <include>**/*</include>
            </includes>
            <useDefaultExcludes>false</useDefaultExcludes>
            <fileMode>0644</fileMode>
            <directoryMode>0755</directoryMode>
        </fileSet>

        <!-- 文档文件 -->
        <fileSet>
            <directory>${basedir}/src/main/resources/docs</directory>
            <outputDirectory>docs</outputDirectory>
            <includes>
                <include>**/*</include>
            </includes>
            <useDefaultExcludes>false</useDefaultExcludes>
            <fileMode>0644</fileMode>
            <directoryMode>0755</directoryMode>
        </fileSet>

                 <!-- 数据库脚本 -->
         <fileSet>
             <directory>${basedir}/src/main/database</directory>
             <outputDirectory>database</outputDirectory>
             <includes>
                 <include>**/*.sql</include>
             </includes>
             <useDefaultExcludes>false</useDefaultExcludes>
             <fileMode>0644</fileMode>
             <directoryMode>0755</directoryMode>
         </fileSet>
    </fileSets>
</assembly>
```

# 数据库脚本管理

## 脚本目录约定

数据库脚本放在 `src/main/database/`，随 zip 打包；命名与写法见下文。

### 脚本文件命名约定

- **`create-tables.sql`** - 创建表脚本（必需，如果插件需要数据库）
- **`drop-tables.sql`** - 删除表脚本（必需，如果插件需要数据库）
- **`init-data.sql`** - 初始化数据脚本（可选）
- **`upgrade-{version}.sql`** - 升级脚本（可选，如 `upgrade-1.1.0.sql`）
- **`uninstall.sql`** - 卸载脚本（可选）

### 脚本编写规范

- 使用 `CREATE TABLE IF NOT EXISTS` 和 `DROP TABLE IF EXISTS`
- SQL 中表名须带 `plugin_{pluginCode}_` 前缀（与示例脚本一致）
- 表名前缀与插件 `code` 对齐；具体写法照抄 [plugin-demo](./plugin-demo/) 脚本
- 使用 `/* */` 注释格式，避免 `--` 单行注释

### 示例脚本

#### create-tables.sql
```sql
/* 插件演示表创建脚本 */
/* 物理表名请与 demo 脚本一致（带插件前缀），见 plugin-demo 的 create-tables.sql */

CREATE TABLE IF NOT EXISTS plugin_demo_plugin_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
    username VARCHAR(50) NOT NULL COMMENT '用户名',
    email VARCHAR(100) COMMENT '邮箱',
    status TINYINT DEFAULT 1 COMMENT '状态',
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    INDEX idx_username (username),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='演示用户表';
```

#### drop-tables.sql
```sql
/* 插件演示表删除脚本 */
/* 按照依赖关系顺序删除表 */

DROP TABLE IF EXISTS plugin_demo_plugin_config;
DROP TABLE IF EXISTS plugin_demo_plugin_user;
```

#### upgrade-1.1.0.sql
```sql
/* 插件演示升级脚本 v1.0.0 -> v1.1.0 */

/* 为用户表添加新字段 */
ALTER TABLE plugin_demo_plugin_user 
ADD COLUMN phone VARCHAR(20) COMMENT '手机号' AFTER email,
ADD COLUMN avatar VARCHAR(255) COMMENT '头像URL' AFTER phone;

/* 添加索引 */
ALTER TABLE plugin_demo_plugin_user 
ADD INDEX idx_phone (phone);
```

### 配置约定说明

与 `plugin.yml` 相关的路径、层级、`component` 规则已收入 [plugin-config-template.yml](./plugin-config-template.yml)；以下为开发时最常用的约定。

#### 菜单 path

- 路径中的插件段与根字段 `code` 一致。
- 管理端：`/admin/{code}/...`
- 用户端：`/{code}/...`（不使用 `/admin` 前缀）
- 同级 `path` 不重复；子路径建议在顶级 `path` 下延展。

#### menus 与前端

- `component` 写法如 `/home`，对应 `src/pages/home/index.jsx`，且 `config/routes.js` 中存在同样的页面 `path`。
- 按钮资源写在对应页面的 `children` 下，只写 `code`、`name`、`path`、`resourceType`、`method`。

完整示例：[plugin-demo/plugin.yml](./plugin-demo/plugin.yml)。

#### 打包配置
- **文件组织**: 按功能模块组织文件结构
- **权限设置**: 设置合适的文件权限
- **依赖管理**: 确保所有必要文件都包含在插件包中

### 最佳实践

#### 1. 配置管理
- 使用版本控制管理配置文件
- 提供配置模板和示例
- 添加详细的配置说明文档

#### 2. 依赖管理
- 最小化依赖，只包含必要的库
- 使用 `provided` 作用域避免重复打包
- 定期更新依赖版本

#### 3. 打包优化
- 只打包必要的文件
- 优化文件大小
- 确保文件结构清晰

#### 4. 数据库脚本最佳实践
- **目录结构**: 将 `database/` 目录放在 `src/main/` 下，避免打包到JAR中
- **脚本编写**: 使用 `CREATE TABLE IF NOT EXISTS` 和 `DROP TABLE IF EXISTS`
- **版本管理**: 每个版本升级都要提供对应的升级脚本
- **回滚支持**: 升级脚本要考虑回滚的可能性
- **数据迁移**: 升级时注意数据迁移和兼容性
- **测试验证**: 在测试环境验证脚本执行效果

#### 5. 前后端 API

- 后端与前端 **相对路径**、请求封装：照 **[plugin-demo](./plugin-demo/)** 的 `DemoController`、`utils/api.js`、`utils/request.js`。
- 菜单与按钮权限在 **`plugin.yml` 的 `menus`** 中声明，并与页面功能对应。
## 前端插件配置 (pluginConfig) - 2025-10-28 更新 ⭐

> **重要更新**: 本文档于 2025-10-28 新增了 `pluginConfig.providedDependencies` 的详细说明，用于处理插件自身提供的依赖。

### pluginConfig 基本结构

`pluginConfig` 是插件的元数据配置对象，包含插件的基本信息、组件声明和依赖声明。

```javascript
const pluginConfig = {
  // 基础信息
  name: '插件名称',
  version: '1.0.0',
  description: '插件描述',
  author: '作者名称',
  
  // 组件声明
  components: {
    Layout: LayoutComponent,
    Page: PageComponent,
  },
  
  // 插件提供的依赖声明（2025-10-28 新增）
  providedDependencies: {
    'lodash': {
      value: _,
      version: '4.17.21'  // 推荐：提供版本信息用于冲突检测
    }
  }
};
```

### providedDependencies 用法 ⭐ 2025-10-28 新增

#### 使用场景

当插件打包了自己的依赖（**未通过 webpack externals 排除**）时，需要在 `pluginConfig.providedDependencies` 中声明。

**适用场景**：
- 插件打包了第三方库（如 lodash、moment、echarts）
- 插件打包了特定版本的依赖
- 插件希望向其他插件或主应用提供共享的依赖

#### 声明格式

支持两种格式：

**格式 1：详细格式（推荐）**

```javascript
import _ from 'lodash';
import moment from 'moment';

const pluginConfig = {
  name: 'MyPlugin',
  version: '1.0.0',
  providedDependencies: {
    'lodash': {
      value: _,
      version: '4.17.21'  // 提供版本信息，用于冲突检测
    },
    'moment': {
      value: moment,
      version: '2.29.4'
    }
  },
  Components: { /* ... */ }
};
```

**格式 2：简单格式（如果不需要版本信息）**

```javascript
import _ from 'lodash';
import moment from 'moment';

const pluginConfig = {
  name: 'MyPlugin',
  version: '1.0.0',
  providedDependencies: {
    'lodash': _,      // 简单格式，不提供版本信息
    'moment': moment
  },
  Components: { /* ... */ }
};
```


#### 完整示例

```javascript
// src/pages/home/index.jsx
import React, { useState, useEffect } from 'react';
import { Card, Table, Button, message } from 'antd';
import { homeAPI } from '../../utils/api';

// 页面组件
const HomePage = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await homeAPI.getData();
      setData(res?.data || []);
    } catch (error) {
      message.error('加载数据失败: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <Card>
      <h1>首页</h1>
      <Table 
        dataSource={data} 
        loading={loading}
        rowKey="id"
      />
    </Card>
  );
};

// 默认导出（Rollup 会将其构建为 ESM 模块）
export default HomePage;
```

**说明**：
- 每个页面组件独立文件，位于 `src/pages/{pageName}/index.jsx`
- 使用 `export default` 导出组件
- Rollup 会为每个页面生成独立的 ESM 文件（`dist/esm/{pageName}.js`）
须保证 `config/routes.js` 与 `plugin.yml` 菜单 path 一致，页面入口在 `src/pages/`。
- 路由配置在 `config/routes.js` 中，必须与 `plugin.yml` 中的菜单路径对应


### pluginConfig 最佳实践 ⭐ 2025-10-28 新增

1. **推荐使用详细格式**：提供版本信息，便于冲突检测
   ```javascript
   providedDependencies: {
     'lodash': { value: _, version: '4.17.21' }
   }
   ```

在 `pluginConfig` 中声明 `providedDependencies` 即可，勿另写注册逻辑。

3. **保持依赖版本一致**：如果多个插件需要同一依赖，尽量使用相同版本，避免冲突

4. **通过 externals 排除常用依赖**：对于 React、antd 等主应用提供的依赖，通过 webpack externals 排除，不要打包到插件中

**rollup.config.js 示例**：
```javascript
export default {
  // ... 其他配置
  external: ['react', 'react-dom', 'antd'],
  // 使用主应用的React和antd，避免版本冲突和Context问题
};
```

#### 7. 测试验证
- 验证配置文件格式
- 测试数据库脚本
- 验证权限和菜单配置
- 在目标环境安装 zip，走通主要菜单与接口
- 验证前后端API交互
