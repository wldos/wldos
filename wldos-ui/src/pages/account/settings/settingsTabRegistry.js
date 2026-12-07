/**
 * 个人设置左侧页签注册表（当前为前端写死）。
 * 后续若要做「活的」展示/隐藏，可在此改为请求 wo_options / 门户配置，
 * 或与 queryAccountCenterTabDefs 同类接口按角色裁剪后合并本表。
 */

/** @type {Array<{ key: string, i18nId: string }>} */
export const ACCOUNT_SETTINGS_TAB_DEFS = [
  { key: 'base', i18nId: 'app.settings.menuMap.basic' },
  { key: 'security', i18nId: 'app.settings.menuMap.security' },
  { key: 'binding', i18nId: 'app.settings.menuMap.binding' },
  { key: 'notification', i18nId: 'app.settings.menuMap.notification' },
];

export function resolveVisibleSettingsTabs() {
  return ACCOUNT_SETTINGS_TAB_DEFS;
}

/** URL 查询参数 tab 与 selectKey 映射（短链 alias） */
export const SETTINGS_TAB_QUERY_ALIASES = {};

/** 页签 key → URL query.tab */
export function settingsTabToQuery(tabKey) {
  if (!tabKey || tabKey === 'base') {
    return null;
  }
  return tabKey;
}

/** URL query.tab → 页签 key；无 tab 参数时返回 null（勿当作 base，避免覆盖当前选中） */
export function settingsTabFromQuery(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return null;
  }
  const key = SETTINGS_TAB_QUERY_ALIASES[raw] || raw;
  const visible = resolveVisibleSettingsTabs().some((t) => t.key === key);
  return visible ? key : null;
}