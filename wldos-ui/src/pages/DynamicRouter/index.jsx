import React, { Suspense, useMemo, useEffect, useState, useRef } from 'react';
import { connect, getLocale } from 'umi';
import { getAntdLocaleForUmiLocale } from '@/utils/runtimeLocale';
import { GridContent } from '@ant-design/pro-layout';
import { Card, Spin, Alert, ConfigProvider } from 'antd';
import NoFoundPage from "@/pages/404";
import { injectPluginStyles, resolvePluginEsmUrl } from '@/utils/pluginCoLocatedLoader';
import { getComponentPath } from '@/utils/getComponentPath';

class RouteComponentErrorBoundary extends React.Component {
	constructor(props) {
		super(props);
		this.state = { hasError: false, error: null };
	}

	static getDerivedStateFromError(error) {
		return { hasError: true, error };
	}

	componentDidCatch(error) {
		if (process.env.NODE_ENV === 'development') {
			console.warn('[DynamicRouter] 动态组件加载失败，降级为路由级错误页面:', error);
		}
	}

	render() {
		if (!this.state.hasError) {
			return this.props.children;
		}
		const msg = this.state.error?.message || '';
		const isModuleNotFound =
			msg.includes('Cannot find module') ||
			msg.includes("can't resolve") ||
			msg.includes('Loading chunk') ||
			msg.includes('ChunkLoadError');
		if (isModuleNotFound) {
			return <NoFoundPage key={window?.location?.pathname} />;
		}
		return (
			<GridContent>
				<Card>
					<Alert
						type="error"
						message="页面加载失败"
						description="当前菜单配置的组件不存在或无法加载，请检查菜单 component 配置。"
						showIcon
					/>
				</Card>
			</GridContent>
		);
	}
}

// Normalize component path: './ext/Page1' -> 'ext/Page1'
const normalizeComponentPath = (component) => {
	if (!component) return '';
	return component.replace(/^\.\//, '').replace(/^\//, '');
};

// 插件组件加载器
const PluginComponentLoader = ({ pluginCode, component, menu, pluginManifest, ...props }) => {
	const [lazyComponent, setLazyComponent] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	useEffect(() => {
		loadPluginComponent(pluginCode, component, pluginManifest);
	}, [pluginCode, component, pluginManifest]);

	const loadPluginComponent = async (code, compName, manifest) => {
		try {
			setLoading(true);

			// 控制台去噪：仅在开发环境打印详细日志
			if (process.env.NODE_ENV === 'development') {
				console.log(`[DynamicRouter] 开始加载插件组件: ${code}, 组件名: ${compName}`);
			}

			// 创建并注入插件专用的 request（自动添加前缀）
			try {
				const { createPluginRequest } = await import('@/utils/pluginRequest');
				const pluginRequest = createPluginRequest(code);

				// 注入到全局，供插件使用
				if (typeof window !== 'undefined') {
					if (!window.__PLUGIN_REQUESTS__) {
						window.__PLUGIN_REQUESTS__ = {};
					}
					window.__PLUGIN_REQUESTS__[code] = pluginRequest;

					if (process.env.NODE_ENV === 'development') {
						console.log(`[DynamicRouter] 插件 request 已注入: ${code}`);
					}
				}
			} catch (requestError) {
				// request 注入失败不影响组件加载，只记录警告
				if (process.env.NODE_ENV === 'development') {
					console.warn(`[DynamicRouter] 插件 request 注入失败: ${code}`, requestError);
				}
			}

			// 开发模式：直接从源码加载插件（用于快速预览，生产环境完全规避）
			if (process.env.NODE_ENV === 'development') {
				try {
					// 动态导入开发模式加载器（生产环境 webpack 会完全移除这段代码）
					const {
						loadDevPluginComponent,
						isPluginInDevMode
					} = await import(/* webpackMode: "weak" */ '@/utils/pluginDevLoader');

					if (isPluginInDevMode(code)) {
						// 从源码直接加载（绕过同部署方案，用于快速开发预览）
						const devComponent = await loadDevPluginComponent(code, compName);
						console.log(`[DynamicRouter] 开发模式加载成功: ${code}`, { component: compName });

						setPluginComponent(() => devComponent);
						setLoading(false);
						return;
					}
				} catch (devError) {
					// 开发模式加载失败（可能是模块不存在），继续使用正常加载流程
					if (process.env.NODE_ENV === 'development') {
						console.warn(`[DynamicRouter] 开发模式加载失败，回退到正常加载: ${code}`, devError);
					}
				}
			}

			// 从manifest中获取插件信息（同部署方案，统一使用ESM）
			const pluginInfo = manifest?.plugins?.[code];
			if (!pluginInfo || !pluginInfo.version) {
				throw new Error(`插件 ${code} 未在 manifest 中找到或版本信息缺失`);
			}

			const cssFiles = pluginInfo.assets?.css || [];

			// 先注入CSS样式
			if (cssFiles && cssFiles.length > 0) {
				injectPluginStyles(code, pluginInfo.version, cssFiles, pluginInfo);
			}

			// 优先尝试加载 ESM 格式，失败则回退到 JSONP 格式（支持 manifest.assetBase / esmEntry）
			const esmUrl = resolvePluginEsmUrl(code, pluginInfo);

			// 尝试加载 ESM 格式
			try {
				const esmModule = await import(/* webpackIgnore: true */ esmUrl);
				const comp = esmModule[compName] || esmModule.default?.Components?.[compName] || esmModule.default?.[compName] || esmModule.default;

				if (comp) {
					const WrappedLazyComponent = React.lazy(() => Promise.resolve({ default: comp }));
					setLazyComponent(() => WrappedLazyComponent);
					setLoading(false);

					if (process.env.NODE_ENV === 'development') {
						console.log(`[dynamicrouter] ESM插件加载成功: ${code}`, {
							version: pluginInfo.version,
							esmUrl: esmUrl,
							component: compName
						});
					}
					return;
				} else {
					// ESM 模块加载成功，但找不到对应的组件
					if (process.env.NODE_ENV === 'development') {
						console.warn(`[dynamicrouter] ESM模块加载成功，但找不到组件 ${compName}，尝试JSONP回退`);
					}
				}
			} catch (esmError) {
				// ESM 加载失败，回退到 JSONP 格式
				if (process.env.NODE_ENV === 'development') {
					console.warn(`[dynamicrouter] ESM格式加载失败，回退到JSONP: ${code}`, esmError);
				}
			}

			setLoading(false);
			setError(null); // 清除错误，让下面的 JSONP 加载逻辑处理


		} catch (err) {
			// 控制台去噪：仅在开发环境打印详细错误
			if (process.env.NODE_ENV === 'development') {
				console.error(`[DynamicRouter] 插件加载失败: ${code}`, err);
			}
			setError(err.message || '插件加载失败');
			setLoading(false);
		}
	};

	if (loading) {
		return (
			<div style={{
				display: 'flex',
				justifyContent: 'center',
				alignItems: 'center',
				height: '300px'
			}}>
				<Spin size="large" tip="加载插件组件中..." />
			</div>
		);
	}

	if (error) {
		return (
			<GridContent>
				<Card>
					<Alert type="error" message="插件加载失败" description={error} />
				</Card>
			</GridContent>
		);
	}

	// ESM 插件使用 React.lazy
	if (lazyComponent) {
		const LazyComp = lazyComponent;
		return (
			<ConfigProvider locale={getAntdLocaleForUmiLocale(getLocale())}>
				<Suspense fallback={
					<div style={{
						display: 'flex',
						justifyContent: 'center',
						alignItems: 'center',
						height: '300px'
					}}>
						<Spin size="large" />
					</div>
				}>
					<LazyComp menu={menu} {...props} />
				</Suspense>
			</ConfigProvider>
		);
	}

	if (error) {
		return (
			<GridContent>
				<Card>
					<Alert type="error" message="插件加载失败" description={error} />
				</Card>
			</GridContent>
		);
	}

	return null;
};

// Flatten routes tree to an array of { path, component, type }
const flattenRoutes = (routes) => {
	if (!routes) return [];
	const arr = Array.isArray(routes) ? routes : (routes.routes || routes.children || []);
	const out = [];
	const walk = (list) => {
		(list || []).forEach((item) => {
			if (item.path) {
				out.push({
					path: item.path,
					component: item.component,
					name: item.name,
					type: item.type,
					icon: item.icon,
					target: item.target,
					displayOrder: item.displayOrder,
					id: item.id,
					parentId: item.parentId
				});
			}
			if (item.routes || item.children) {
				walk(item.routes || item.children);
			}
		});
	};
	walk(arr);
	return out;
};

const DynamicRouter = (props) => {
  const { dynamicRoutes, pluginManifest, dispatch } = props;
	const location = window.location;

	// 扁平化后端动态路由
	const flat = useMemo(() => flattenRoutes(dynamicRoutes), [dynamicRoutes]);

	const _match = useMemo(() => {
		// 规范化路径（移除末尾斜杠）
		const normalizedPath = location.pathname.replace(/\/$/, '');

		// 在动态路由中查找
		const dynamicMatch = flat.find((r) => {
			const routePath = r.path?.replace(/\/$/, '');
			return routePath === normalizedPath;
		});

		// 调试日志：如果找到了路由但没有组件，记录详细信息
		if (dynamicMatch && !dynamicMatch.component) {
			return null;
		}

		return dynamicMatch;
	}, [flat, location.pathname, dynamicRoutes]);

	// 设置tdk信息，确保footer能正确显示
	useEffect(() => {
		if (_match && dispatch) {
			dispatch({
				type: 'user/saveTdk',
				payload: {
					pubType: 'page',
					title: _match.name || '动态页面',
					keywords: '',
					description: ''
				}
			});
		}
	}, [_match, dispatch]);

	// 如果dynamicRoutes还没加载完成，显示加载状态
	if (!dynamicRoutes || dynamicRoutes.length === 0) {
		return (
			<GridContent>
				<Card>
					<div style={{
						display: 'flex',
						justifyContent: 'center',
						alignItems: 'center',
						height: '300px'
					}}>
						<Spin size="large" />
					</div>
				</Card>
			</GridContent>
		);
	}

	if (!_match || !_match.component) {
		// 返回404页面
		return (<NoFoundPage key={location.pathname}/>);
	}

	// 组件渲染：统一处理本地组件和插件组件，使用完全相同的加载逻辑
	if (_match.component) {
		// 获取组件路径（统一处理本地组件和插件组件）
		const componentPath = getComponentPath(_match, pluginManifest);

		if (!componentPath) {
			return (
				<GridContent>
					<Card>
						<Alert type="error" message="组件路径无效" />
					</Card>
				</GridContent>
			);
		}

		let LazyComp;
		const isPluginRoute = _match.type === 'plugin_menu';

		if (isPluginRoute) {

			const pathParts = _match.path.split('/').filter(part => part.length > 0);
			let pluginCode = null;
			// 管理侧：/admin/pluginCode/xxx
			pluginCode = pathParts.length > 1 && pathParts[0] === 'admin' ? pathParts[1] : null;

			if (!pluginCode) {
				return (
					<GridContent>
						<Card>
							<Alert type="error" message="无法识别插件代码" />
						</Card>
					</GridContent>
				);
			}

			const pluginInfo = pluginManifest?.plugins?.[pluginCode];
			if (!pluginInfo || !pluginInfo.version) {
				if (pluginManifest == null) {
					return (
						<GridContent>
							<Card>
								<div style={{
									display: 'flex',
									justifyContent: 'center',
									alignItems: 'center',
									height: '300px'
								}}>
									<Spin size="large" tip="thinking..." />
								</div>
							</Card>
						</GridContent>
					);
				}
				return (
					<GridContent>
						<Card>
							<Alert type="error" message={`插件 ${pluginCode} 未找到或版本信息缺失`} />
						</Card>
					</GridContent>
				);
			}

			// 注入 CSS 样式
			if (pluginInfo?.assets?.css) {
				pluginInfo.assets.css.forEach(cssFile => {
					injectPluginStyles(pluginCode, pluginInfo.version, [cssFile], pluginInfo);
				});
			}

			const pluginPublicPath = pluginInfo.assetBase
				? (pluginInfo.assetBase.endsWith('/') ? pluginInfo.assetBase : `${pluginInfo.assetBase}/`)
				: `/plugin-assets/${pluginCode}/${pluginInfo.version}/`;

			function loadPluginChunkWithPluginRuntime(chunkUrl, pluginPublicPath) {
				return new Promise(async (resolve, reject) => {
					// 先加载插件的 umi.js（包含插件的 webpack runtime）
					const umiPath = `${pluginPublicPath}umi.js`;
					const umiGlobalKey = `__PLUGIN_UMI_LOADED_${pluginCode}_${pluginInfo.version}`;

					if (!window[umiGlobalKey]) {
						try {
							await new Promise((resolveUmi, rejectUmi) => {
								const script = document.createElement('script');
								script.src = umiPath;
								script.onload = () => {
									window[umiGlobalKey] = true;
									resolveUmi();
								};
								script.onerror = rejectUmi;
								document.head.appendChild(script);
							});
						} catch (e) {
							reject(new Error(`加载插件 umi.js 失败: ${umiPath}`));
							return;
						}
					}

					let moduleResolved = false;

					if (!window.webpackJsonp) {
						window.webpackJsonp = [];
					}

					const originalPushMethod = window.webpackJsonp.push;

					window.webpackJsonp.push = function(...args) {

						if (originalPushMethod) {
							originalPushMethod.apply(this, args);
						}

						if (args.length >= 1 && Array.isArray(args[0]) && args[0].length >= 2) {
							const firstArg = args[0];
							if (Array.isArray(firstArg[0]) && typeof firstArg[1] === 'object') {
								const chunkData = firstArg[1];

								setTimeout(() => {
									if (!moduleResolved) {
										try {
											const pluginRequire = window.__PLUGIN_REQUIRE__
												&& window.__PLUGIN_REQUIRE__[pluginCode]
												&& window.__PLUGIN_REQUIRE__[pluginCode][pluginInfo.version];

											if (!pluginRequire) {
												console.warn(`[DynamicRouter] 无法获取插件的 webpack runtime require 函数`);
												return;
											}

											for (const moduleId in chunkData) {
												if (typeof chunkData[moduleId] === 'function') {
													// 直接执行模块函数，使用插件的 webpack runtime 的 require 函数
													const module = { exports: {} };
													const exports = module.exports;

													chunkData[moduleId](module, exports, pluginRequire);

													if (exports && exports.default) {
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														console.log(`[DynamicRouter] 通过插件 webpack runtime 成功加载插件模块（共享机制）`);
														resolve({ default: exports.default });
														return;
													} else if (exports && typeof exports === 'object' && Object.keys(exports).length > 0) {

														const firstKey = Object.keys(exports)[0];
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														console.log(`[DynamicRouter] 通过插件 webpack runtime 成功加载插件模块（使用第一个导出）`);
														resolve({ default: exports[firstKey] });
														return;
													}
												}
											}
										} catch (e) {
											console.error(`[DynamicRouter] 执行模块函数失败:`, e);
										}
									}
								}, 100);
							}
						}
					};

					// 创建 script 标签加载 chunk
					const script = document.createElement('script');
					script.src = chunkUrl;
					script.onload = () => {
						// 等待模块解析
						let attempts = 0;
						const checkInterval = setInterval(() => {
							attempts++;
							if (moduleResolved) {
								clearInterval(checkInterval);
							} else if (attempts > 30) {
								clearInterval(checkInterval);
								window.webpackJsonp.push = originalPushMethod;
								reject(new Error(`插件 chunk 加载超时：无法获取模块。chunkUrl: ${chunkUrl}`));
							}
						}, 100);
					};
					script.onerror = () => {
						window.webpackJsonp.push = originalPushMethod;
						reject(new Error(`加载插件 chunk 失败: ${chunkUrl}`));
					};
					document.head.appendChild(script);
				});
			}

			LazyComp = React.lazy(async () => {
				const esmUrl = `${pluginPublicPath}esm/${componentPath}.js`;

				try {
					const esmModule = await import(/* webpackIgnore: true */ esmUrl);

					const comp = esmModule.default || esmModule;

					if (comp) {
						if (process.env.NODE_ENV === 'development') {
							console.log(`[DynamicRouter] ESM插件加载成功: ${pluginCode}`, {
								version: pluginInfo.version,
								esmUrl: esmUrl,
								component: componentPath
							});
						}
						return { default: comp };
					} else {
						throw new Error(`ESM模块加载成功，但找不到组件 ${componentPath}`);
					}
				} catch (esmError) {

					if (process.env.NODE_ENV === 'development') {
						console.warn(`[DynamicRouter] ESM格式加载失败，回退到JSONP: ${pluginCode}`, esmError);
					}

					const umiChunkName = `p__${componentPath}`;

					let chunkPath = null;
					try {
						const manifestUrl = `${pluginPublicPath}asset-manifest.json`;
						const manifestRes = await fetch(manifestUrl);
						if (manifestRes.ok) {
							const assetManifest = await manifestRes.json();
							const manifestKey = `/${umiChunkName}.js`;
							const actualChunk = assetManifest[manifestKey];
							if (actualChunk) {
								chunkPath = actualChunk.startsWith('/') ? actualChunk.slice(1) : actualChunk;
							}
						}
					} catch (e) {
						console.warn(`[DynamicRouter] 无法加载 asset-manifest.json，使用默认命名规则:`, e);
					}

					if (!chunkPath) {
						chunkPath = `${umiChunkName}.async.js`;
					}

					const chunkUrl = `${pluginPublicPath}${chunkPath}`;

					if (typeof __webpack_require__ === 'undefined' || !__webpack_require__.e) {
						console.warn(`[DynamicRouter] webpack runtime 不可用，回退到插件 webpack runtime`);
						return loadPluginChunkWithPluginRuntime(chunkUrl, pluginPublicPath);
					}

					const originalPublicPath = __webpack_require__.p;

					try {

						__webpack_require__.p = pluginPublicPath;

						return new Promise((resolve, reject) => {
							let moduleResolved = false;

							if (!window.webpackJsonp) {
								window.webpackJsonp = [];
							}

							const originalPushMethod = window.webpackJsonp.push;

							window.webpackJsonp.push = function(...args) {

								if (originalPushMethod) {
									originalPushMethod.apply(this, args);
								}

								if (args.length >= 1 && Array.isArray(args[0]) && args[0].length >= 2) {
									const firstArg = args[0];

									if (Array.isArray(firstArg[0]) && typeof firstArg[1] === 'object') {
										const chunkData = firstArg[1];

										if (process.env.NODE_ENV === 'development') {
											console.log('[DynamicRouter] 拦截到 webpackJsonp.push，chunkData:', Object.keys(chunkData));
										}

										for (const moduleId in chunkData) {
											if (typeof chunkData[moduleId] === 'function') {
												try {
													const module = { exports: {} };
													const exports = module.exports;

													const mainAppRequire = typeof __webpack_require__ !== 'undefined'
														? __webpack_require__
														: null;

													if (!mainAppRequire) {
														console.warn(`[DynamicRouter] 主应用的 webpack runtime 不可用`);
														break;
													}

													chunkData[moduleId](module, exports, mainAppRequire);

													if (exports && exports.default) {
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														__webpack_require__.p = originalPublicPath;
														console.log(`[DynamicRouter] 通过主应用 webpack runtime 成功加载插件模块（继承机制）`);
														resolve({ default: exports.default });
														return;
													} else if (exports && typeof exports === 'object' && Object.keys(exports).length > 0) {
														// 如果没有 default，使用第一个导出
														const firstKey = Object.keys(exports)[0];
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														__webpack_require__.p = originalPublicPath;
														console.log(`[DynamicRouter] 通过主应用 webpack runtime 成功加载插件模块（使用第一个导出）`);
														resolve({ default: exports[firstKey] });
														return;
													}
												} catch (e) {
													console.error(`[DynamicRouter] 执行插件模块函数失败:`, e);
												}
											}
										}
									}
								}
							};

							const script = document.createElement('script');
							script.src = chunkUrl;
							script.onload = () => {

								let attempts = 0;
								const checkInterval = setInterval(() => {
									attempts++;
									if (moduleResolved) {
										clearInterval(checkInterval);
									} else if (attempts > 30) {
										clearInterval(checkInterval);
										window.webpackJsonp.push = originalPushMethod;
										__webpack_require__.p = originalPublicPath;
										reject(new Error(`插件 chunk 加载超时：无法获取模块。chunkUrl: ${chunkUrl}`));
									}
								}, 100);
							};
							script.onerror = () => {
								window.webpackJsonp.push = originalPushMethod;
								__webpack_require__.p = originalPublicPath;
								reject(new Error(`加载插件 chunk 失败: ${chunkUrl}`));
							};
							document.head.appendChild(script);
						});
					} catch (e) {

						__webpack_require__.p = originalPublicPath;
						console.warn(`[DynamicRouter] 通过主应用 webpack runtime 加载失败，回退到插件 webpack runtime:`, e);
						return loadPluginChunkWithPluginRuntime(chunkUrl, pluginPublicPath);
					}
				}
			});
		} else {

			LazyComp = React.lazy(() =>
				import(/* webpackChunkName: "dynamic-[request]" */ `@/pages/${componentPath}/index`)
					.catch((err) => {

						const msg = err?.message || '';
						const isMissingModule =
							msg.includes('Cannot find module')
							|| msg.includes("can't resolve")
							|| msg.includes('Loading chunk')
							|| msg.includes('ChunkLoadError');
						if (process.env.NODE_ENV === 'development') {
							console.warn('[dynamicrouter] 本地动态组件加载失败，降级404', {
								componentPath,
								error: err,
							});
						}
						if (isMissingModule) {
							return { default: NoFoundPage };
						}

						throw err;
					})
			);
		}

		return (
			<Suspense fallback={
				<div style={{
					display: 'flex',
					justifyContent: 'center',
					alignItems: 'center',
					height: '300px'
				}}>
					<Spin size="large" />
				</div>
			}>
				<RouteComponentErrorBoundary>
					<LazyComp key={location.pathname} />
				</RouteComponentErrorBoundary>
			</Suspense>
		);
	}

	return null;
};

export default connect(({ user }) => ({
	dynamicRoutes: user.menuData,
	pluginManifest: user.pluginManifest
}))(DynamicRouter);
