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
			console.warn('[AdminDynamicRouter] 动态组件加载失败，降级为路由级错误页面:', error);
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

const normalizeComponentPath = (component) => {
	if (!component) return '';
	return component.replace(/^\.\//, '').replace(/^\//, '');
};

const AdminPluginComponentLoader = ({ pluginCode, component, menu, pluginManifest, ...props }) => {
	const [lazyComponent, setLazyComponent] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	useEffect(() => {
		loadPluginComponent(pluginCode, component, pluginManifest);
	}, [pluginCode, component, pluginManifest]);

	const loadPluginComponent = async (code, compName, manifest) => {
		try {
			setLoading(true);

			if (process.env.NODE_ENV === 'development') {
				console.log(`[AdminDynamicRouter] 开始加载插件组件: ${code}, 组件名: ${compName}`);
			}

			try {
				const { createPluginRequest } = await import('@/utils/pluginRequest');
				const pluginRequest = createPluginRequest(code);

				if (typeof window !== 'undefined') {
					if (!window.__PLUGIN_REQUESTS__) {
						window.__PLUGIN_REQUESTS__ = {};
					}
					window.__PLUGIN_REQUESTS__[code] = pluginRequest;

					if (process.env.NODE_ENV === 'development') {
						console.log(`[AdminDynamicRouter] 插件 request 已注入: ${code}`);
					}
				}
			} catch (requestError) {

				if (process.env.NODE_ENV === 'development') {
					console.warn(`[AdminDynamicRouter] 插件 request 注入失败: ${code}`, requestError);
				}
			}

			if (process.env.NODE_ENV === 'development') {
				try {

					const {
						loadDevPluginComponent,
						isPluginInDevMode
					} = await import(/* webpackMode: "weak" */ '@/utils/pluginDevLoader');

					if (isPluginInDevMode(code)) {

						const devComponent = await loadDevPluginComponent(code, compName);

						setPluginComponent(() => devComponent);
						setLoading(false);
						return;
					}
				} catch (devError) {
					if (process.env.NODE_ENV === 'development') {
						console.warn(`[AdminDynamicRouter] 开发模式加载失败，回退到正常加载: ${code}`, devError);
					}
				}
			}

			const pluginInfo = manifest?.plugins?.[code];
			if (!pluginInfo || !pluginInfo.version) {
				throw new Error(`插件 ${code} 未在 manifest 中找到或版本信息缺失`);
			}

			const cssFiles = pluginInfo.assets?.css || [];

			if (cssFiles && cssFiles.length > 0) {
				injectPluginStyles(code, pluginInfo.version, cssFiles, pluginInfo);
			}

			const esmUrl = resolvePluginEsmUrl(code, pluginInfo);

			try {
				const esmModule = await import(/* webpackIgnore: true */ esmUrl);
				const comp = esmModule[compName] || esmModule.default?.Components?.[compName] || esmModule.default?.[compName] || esmModule.default;

				if (comp) {
					const WrappedLazyComponent = React.lazy(() => Promise.resolve({ default: comp }));
					setLazyComponent(() => WrappedLazyComponent);
					setLoading(false);

					if (process.env.NODE_ENV === 'development') {
						console.log(`[AdminDynamicRouter] ESM插件加载成功: ${code}`, {
							version: pluginInfo.version,
							esmUrl: esmUrl,
							component: compName
						});
					}
					return;
				} else {
					if (process.env.NODE_ENV === 'development') {
						console.warn(`[AdminDynamicRouter] ESM模块加载成功，但找不到组件 ${compName}，尝试JSONP回退`);
					}
				}
			} catch (esmError) {
				if (process.env.NODE_ENV === 'development') {
					console.warn(`[AdminDynamicRouter] ESM格式加载失败，回退到JSONP: ${code}`, esmError);
				}
			}
			setLoading(false);
			setError(null);
		} catch (err) {
			if (process.env.NODE_ENV === 'development') {
				console.error(`[AdminDynamicRouter] 插件加载失败: ${code}`, err);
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
				<Spin size="large" tip="加载管理插件组件中..." />
			</div>
		);
	}

	if (error) {
		return (
			<GridContent>
				<Card>
					<Alert type="error" message="管理插件加载失败" description={error} />
				</Card>
			</GridContent>
		);
	}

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
					<Alert type="error" message="管理插件加载失败" description={error} />
				</Card>
			</GridContent>
		);
	}

	return null;
};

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

const AdminDynamicRouter = ({ dynamicRoutes, pluginManifest, dispatch }) => {
	const location = window.location;

	const flat = useMemo(() => flattenRoutes(dynamicRoutes), [dynamicRoutes]);
	const localLazyCompCacheRef = useRef({});
	const pluginLazyCompCacheRef = useRef({});

	const match = useMemo(() => {
		const normalizedPath = location.pathname.replace(/\/$/, '');

		const dynamicMatch = flat.find((r) => {
			const routePath = r.path?.replace(/\/$/, '');
			return routePath === normalizedPath;
		});

		if (dynamicMatch && !dynamicMatch.component) {
			console.warn('[AdminDynamicRouter] 找到路由但缺少 component 字段:', {
				path: dynamicMatch.path,
				name: dynamicMatch.name,
				type: dynamicMatch.type,
				component: dynamicMatch.component,
				allFields: dynamicMatch
			});
			return null;
		}

		if (!dynamicMatch && process.env.NODE_ENV === 'development') {
			console.warn('[AdminDynamicRouter] 未找到匹配路由，当前路径:', location.pathname);
		}

		return dynamicMatch;
	}, [flat, location.pathname, dynamicRoutes]);

	useEffect(() => {
		if (match && dispatch) {
			dispatch({
				type: 'user/saveTdk',
				payload: {
					pubType: 'page',
					title: match.name || '动态页面',
					keywords: '',
					description: ''
				}
			});
		}
	}, [match, dispatch]);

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

	if (!match || !match.component) {
		return (<NoFoundPage key={location.pathname}/>);
	}

	if (match.component) {
		const componentPath = getComponentPath(match, pluginManifest);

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
		const isPluginRoute = match.type === 'admin_plugin_menu';

		if (isPluginRoute) {

			const pathParts = match.path.split('/').filter(part => part.length > 0);
			let pluginCode = null;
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

			let pluginInfo = pluginManifest?.plugins?.[pluginCode];

			if (!pluginInfo && pluginManifest?.plugins) {
				for (const [key, plugin] of Object.entries(pluginManifest.plugins)) {
					if (plugin.routes && Array.isArray(plugin.routes)) {
						const matchingRoute = plugin.routes.find(route => route.path === match.path);
						if (matchingRoute) {
							pluginCode = key;
							pluginInfo = plugin;
							break;
						}
					}
				}
			}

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
												console.warn(`[AdminDynamicRouter] 无法获取插件的 webpack runtime require 函数`);
												return;
											}

											for (const moduleId in chunkData) {
												if (typeof chunkData[moduleId] === 'function') {
													const module = { exports: {} };
													const exports = module.exports;

													chunkData[moduleId](module, exports, pluginRequire);

													if (exports && exports.default) {
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														console.log(`[AdminDynamicRouter] 通过插件 webpack runtime 成功加载插件模块（共享机制）`);
														resolve({ default: exports.default });
														return;
													} else if (exports && typeof exports === 'object' && Object.keys(exports).length > 0) {
														const firstKey = Object.keys(exports)[0];
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														console.log(`[AdminDynamicRouter] 通过插件 webpack runtime 成功加载插件模块（使用第一个导出）`);
														resolve({ default: exports[firstKey] });
														return;
													}
												}
											}
										} catch (e) {
											console.error(`[AdminDynamicRouter] 执行模块函数失败:`, e);
										}
									}
								}, 100);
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

			const pluginCacheKey = `plugin:${pluginCode}:${pluginInfo.version}:${componentPath}`;
			if (!pluginLazyCompCacheRef.current[pluginCacheKey]) {
				pluginLazyCompCacheRef.current[pluginCacheKey] = React.lazy(async () => {
				const esmUrl = `${pluginPublicPath}esm/${componentPath}.js`;

				try {
					if (process.env.NODE_ENV === 'development') {
						console.log(`[AdminDynamicRouter] 尝试加载ESM: ${esmUrl}`, {
							pluginCode,
							componentPath,
							pluginPublicPath
						});
					}

					const esmModule = await import(/* webpackIgnore: true */ esmUrl);

					console.log(`[AdminDynamicRouter] ESM模块加载成功，检查导出: ${pluginCode}`, {
						esmUrl,
						componentPath,
						esmModule,
						hasDefault: 'default' in esmModule,
						defaultValue: esmModule.default,
						moduleKeys: Object.keys(esmModule)
					});

					const comp = esmModule.default || esmModule;

					if (comp && typeof comp !== 'undefined') {
						if (process.env.NODE_ENV === 'development') {
							console.log(`[AdminDynamicRouter] ESM插件加载成功: ${pluginCode}`, {
								version: pluginInfo.version,
								esmUrl: esmUrl,
								component: componentPath,
								componentType: typeof comp
							});
						}
						return { default: comp };
					} else {
						throw new Error(
							`ESM模块加载成功，但找不到组件 ${componentPath}\n` +
							`ESM URL: ${esmUrl}\n` +
							`模块导出: ${JSON.stringify(Object.keys(esmModule))}\n` +
							`default 值: ${esmModule.default}\n` +
							`模块内容: ${JSON.stringify(esmModule, null, 2)}`
						);
					}
				} catch (esmError) {
					console.error(`[AdminDynamicRouter] ESM格式加载失败: ${pluginCode}`, {
						esmUrl,
						error: esmError.message,
						stack: esmError.stack,
						componentPath
					});

					let hasJsonpFallback = false;
					try {
						const manifestUrl = `${pluginPublicPath}asset-manifest.json`;
						const manifestRes = await fetch(manifestUrl);
						if (manifestRes.ok) {
							const assetManifest = await manifestRes.json();
							const umiChunkName = `p__${componentPath}`;
							const manifestKey = `/${umiChunkName}.js`;
							hasJsonpFallback = !!assetManifest[manifestKey];
						}
					} catch (e) {
					}

					if (!hasJsonpFallback) {
						throw new Error(
							`插件组件加载失败: ${pluginCode}/${componentPath}\n` +
							`ESM URL: ${esmUrl}\n` +
							`错误: ${esmError.message}\n` +
							`请检查：\n` +
							`1. ESM 文件是否存在: ${esmUrl}\n` +
							`2. ESM 文件语法是否正确\n` +
							`3. 服务器是否正确配置了 ESM 文件的 MIME 类型`
						);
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
						console.warn(`[AdminDynamicRouter] 无法加载 asset-manifest.json，使用默认命名规则:`, e);
					}

					if (!chunkPath) {
						chunkPath = `${umiChunkName}.async.js`;
					}

					const chunkUrl = `${pluginPublicPath}${chunkPath}`;

					if (typeof __webpack_require__ === 'undefined' || !__webpack_require__.e) {
						console.warn(`[AdminDynamicRouter] webpack runtime 不可用，回退到插件 webpack runtime`);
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
											console.log('[AdminDynamicRouter] 拦截到 webpackJsonp.push，chunkData:', Object.keys(chunkData));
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
														console.warn(`[AdminDynamicRouter] 主应用的 webpack runtime 不可用`);
														break;
													}

													chunkData[moduleId](module, exports, mainAppRequire);

													if (exports && exports.default) {
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														__webpack_require__.p = originalPublicPath;
														console.log(`[AdminDynamicRouter] 通过主应用 webpack runtime 成功加载插件模块（继承机制）`);
														resolve({ default: exports.default });
														return;
													} else if (exports && typeof exports === 'object' && Object.keys(exports).length > 0) {
														const firstKey = Object.keys(exports)[0];
														moduleResolved = true;
														window.webpackJsonp.push = originalPushMethod;
														__webpack_require__.p = originalPublicPath;
														console.log(`[AdminDynamicRouter] 通过主应用 webpack runtime 成功加载插件模块（使用第一个导出）`);
														resolve({ default: exports[firstKey] });
														return;
													}
												} catch (e) {
													console.error(`[AdminDynamicRouter] 执行插件模块函数失败:`, e);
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
						console.warn(`[AdminDynamicRouter] 通过主应用 webpack runtime 加载失败，回退到插件 webpack runtime:`, e);
						return loadPluginChunkWithPluginRuntime(chunkUrl, pluginPublicPath);
					}
				}
				});
			}
			LazyComp = pluginLazyCompCacheRef.current[pluginCacheKey];
		} else {
			const cacheKey = `local:${componentPath}`;
			if (!localLazyCompCacheRef.current[cacheKey]) {
				localLazyCompCacheRef.current[cacheKey] = React.lazy(() =>
					import(/* webpackChunkName: "dynamic-[request]" */ `@/pages/${componentPath}/index`)
						.catch((err) => {
							// 动态菜单 component 配错时，不抛到全局错误页，降级当前页 404
							const msg = err?.message || '';
							const isMissingModule =
								msg.includes('Cannot find module')
								|| msg.includes("can't resolve")
								|| msg.includes('Loading chunk')
								|| msg.includes('ChunkLoadError');
							if (process.env.NODE_ENV === 'development') {
								console.warn('[admindynamicrouter] 本地动态组件加载失败，降级404', {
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
			LazyComp = localLazyCompCacheRef.current[cacheKey];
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
	dynamicRoutes: user.adminMenu,
	pluginManifest: user.pluginManifest
}))(AdminDynamicRouter);
