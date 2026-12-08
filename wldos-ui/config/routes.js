/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

const routes = [
  {
    path: '/',
    component: '../layouts/BlankLayout',
    routes: [
      {
        path: '/user',
        component: '../layouts/UserLayout',
        routes: [
          {
            path: '/user/login',
            component: './user/login',
          },
          {
            path: '/user',
            redirect: '/user/login',
          },
          {
            path: '/user/auth/:authType',
            component: './user/login/authcode',
          },
          {
            path: '/user/auth/login/:authType',
            component: './user/login/auth2'
          },
          {
            path: '/user/register-result',
            component: './user/register-result',
          },
          {
            path: '/user/register',
            component: './user/register',
          },
          {
            path: '/user/active/verify=:verify',
            component: './user/active'
          },
          {
            path: '/user/forget',
            component: './user/forget',
          },
          // 动态占位路由：用于承载后端动态返回的页面（菜单融合显示，页面由 dynamicrouter 渲染）
          {
            path: '/*',
            component: './dynamicrouter',
            hideInMenu: true,
          },
          {
            component: '404',
          },
        ],
      },
      {
        path: '/admin',
        component: '../layouts/AdminLayout',
        routes: [
          {
            path: '/admin',
            component: './admin/home',
          },
          {
            path: '/admin/sys',
            component: './admin/home',
          },
          {
            path: '/admin/sys',
            routes: [
              {
                path: '/admin/sys/options',
                component: './sys/config',
              },
              {
                path: '/admin/sys/calendar',
                component: './sys/calendar',
                name: '节假日日历',
              },
              {
                path: '/admin/sys/domainOption',
                component: './sys/domain-option',
                name: '域级系统参数',
              },
              {
                path: '/admin/sys/scopeDimension',
                component: './sys/scope-dimension',
                name: '业务字段',
              },
              {
                path: '/admin/sys/objectScopeBind',
                component: './sys/object-scope-bind',
                name: '实体字段绑定',
              },
              {
                path: '/admin/sys/reg',
                component: './sys/reg',
              },
              {
                path: '/admin/sys/license-apply',
                component: './sys/license-apply',
                name: '许可证申请',
              },
              {
                path: '/admin/sys/oauth',
                component: './sys/oauth'
              },
              // 子分组动态占位：/admin/sys/* 中未在上方静态列出的菜单（如 sys/calendar 等后台动态资源），
              // 由 admindynamicrouter 页面按 menu.component 动态加载本地组件。
              // 必须在子级补兜底——React Router 嵌套匹配在父级前缀命中后不会回退到外层 `/*`。
              {
                path: '/*',
                component: './admindynamicrouter',
                hideInMenu: true,
              },
            ],
          },
          {
            path: '/admin/res',
            routes: [
              {
                path: '/admin/res/app',
                component: './sys/app',
                name: '应用管理',
              },
              {
                path: '/admin/res/res',
                component: './sys/res',
                name: '资源管理',
              },
              {
                path: '/admin/res/front',
                component: './sys/res/frontmenu',
              },
              { path: '/*', component: './admindynamicrouter', hideInMenu: true },
            ]
          },
          {
            path: '/admin/auth',
            routes: [
              {
                path: '/admin/auth/role',
                component: './sys/role',
                name: '角色管理',
              },
              { path: '/*', component: './admindynamicrouter', hideInMenu: true },
            ]
          },
          {
            path: '/admin/organ',
            routes: [
              {
                path: '/admin/organ/platform',
                component: './sys/platform-operator',
                name: '平台运营',
              },
              {
                path: '/admin/organ/provision',
                component: './sys/organ/provision',
              },
              {
                path: '/admin/organ/com',
                component: './sys/com',
              },
              {
                path: '/admin/organ/arch',
                component: './sys/arch',
              },
              {
                path: '/admin/organ/architecture',
                component: './sys/organ/architecture',
              },
              {
                path: '/admin/organ/org',
                component: './sys/org',
                name: '组织管理',
              },
              {
                path: '/admin/organ/segment',
                component: './sys/organ/segment',
                name: '会员分群',
              },
              {
                path: '/admin/organ/user',
                component: './sys/user',
                name: '用户管理',
              },
              { path: '/*', component: './admindynamicrouter', hideInMenu: true },
            ]
          },
          {
            path: '/admin/dom',
            routes: [
              {
                path: '/admin/dom/category',
                component: './sys/category',
              },
              {
                path: '/admin/dom/tag',
                component: './sys/tag',
              },
              {
                path: '/admin/dom/domain',
                component: './sys/domain',
                name: '域管理',
              },
              { path: '/*', component: './admindynamicrouter', hideInMenu: true },
            ],
          },
          {
            path: '/admin/dev/wo-options',
            component: './sys/wo-options',
            name: '全局系统选项',
          },
          // 管理端动态占位路由：用于承载后端动态返回的页面（菜单融合显示，页面由 admindynamicrouter 渲染）
          {
            path: '/*',
            component: './admindynamicrouter',
            hideInMenu: true,
          },
          {
            component: '404',
          },
        ],
      },
      {
        path: '/account',
        component: '../layouts/SecurityLayout',
        routes: [
          {
            path: '/account',
            redirect: '/account/center',
          },
          {
            path: '/account/center',
            component: './account/center',
          },
          {
            path: '/account/settings',
            component: './account/settings',
          },
          {
            component: '404',
          },
        ],
      },
      {
        path: '/index.html',
        redirect: '/admin',
      },
      {
        path: '/index.htm',
        redirect: '/admin',
      },
      {
        path: '/',
        redirect: '/admin',
      },
    ],
  },
];

/** 递归收集所有带 name 的路由，得到 path -> title，供布局等通用使用（如未配置在菜单时的 tab 标题） */
export function getRouteTitleByPath(routeList) {
  const out = {};
  function walk(list) {
    if (!list || !Array.isArray(list)) return;
    list.forEach((r) => {
      if (r.path && r.name) out[r.path] = r.name;
      if (r.routes) walk(r.routes);
    });
  }
  walk(routeList || []);
  return out;
}

export const routeTitleByPath = getRouteTitleByPath(routes);
export default routes;
