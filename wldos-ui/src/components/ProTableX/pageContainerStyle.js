/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

/** 管理端 PageContainer / ProTable 列表布局：compact=无顶栏标题；classic=保留原 24px 全周距与查询区内边距 */

const COMPACT_BODY_STYLE = { padding: '0 24px 24px', margin: 0 };
const CLASSIC_BODY_STYLE = { padding: '24px', margin: 0 };
const BASE_CONTAINER_STYLE = { padding: 0, margin: 0 };

/**
 * 查询区：compact 只调 PageContainer/ProTable 外层间距（见 wldos.less），
 * 不改 QueryFilter 的 span / defaultCollapsed / labelWidth，避免收起失效与栅格错位。
 */
export const adminListSearchCompact = {};

export const adminListSearchClassic = {
  labelWidth: 120,
};

/**
 * @param {object} [options]
 * @param {boolean} [options.compact=true] false 时恢复 classic 查询布局
 * @param {object|false} [options.overrides] 覆盖项；false 表示关闭 search
 */
export function mergeAdminListSearch(search, options = {}) {
  const { compact = true, overrides } = options;
  if (search === false || overrides === false) {
    return false;
  }
  const base = compact ? adminListSearchCompact : adminListSearchClassic;
  if (search == null) {
    return overrides ? { ...base, ...overrides } : base;
  }
  if (typeof search === 'object') {
    return { ...base, ...search, ...(overrides || {}) };
  }
  return base;
}

/**
 * @param {object} [options]
 * @param {boolean} [options.showTitle=false] true 时展示 PageContainer 标题并恢复 classic 间距
 * @param {React.ReactNode} [options.title] showTitle 为 true 时的标题
 * @param {object} [options.overrides] 透传 PageContainer 其余 props
 */
export function getAdminPageContainerProps(options = {}) {
  const { showTitle = false, title, overrides = {} } = options;
  if (showTitle) {
    return {
      title: title ?? overrides.title,
      style: BASE_CONTAINER_STYLE,
      bodyStyle: CLASSIC_BODY_STYLE,
      className: ['adminPageContainerClassic', overrides.className].filter(Boolean).join(' ') || undefined,
      ...overrides,
    };
  }
  return {
    title: false,
    header: { title: null, breadcrumb: null },
    style: BASE_CONTAINER_STYLE,
    bodyStyle: COMPACT_BODY_STYLE,
    className: ['adminPageContainerCompact', overrides.className].filter(Boolean).join(' ') || undefined,
    ...overrides,
  };
}

/** 默认：无 PageContainer 标题的列表页（紧凑顶距） */
export const adminListPageContainerProps = getAdminPageContainerProps();

/**
 * 列表页成套配置（PageContainer + ProTable listLayout 对齐）
 * @param {object} [options]
 * @param {boolean} [options.showTitle=false]
 * @param {React.ReactNode} [options.title]
 */
export function getAdminListPageBundle(options = {}) {
  const { showTitle = false, title, pageOverrides, searchOverrides } = options;
  const compact = !showTitle;
  return {
    pageContainer: getAdminPageContainerProps({
      showTitle,
      title,
      overrides: pageOverrides,
    }),
    proTable: {
      listLayout: compact ? 'compact' : 'classic',
      search: mergeAdminListSearch(undefined, { compact, overrides: searchOverrides }),
    },
  };
}