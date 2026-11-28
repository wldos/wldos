import request from '@/utils/request';
import config from '@/utils/config';
import { getRouteAuthCache, setRouteAuthCache } from '@/utils/apiCache';

const { prefix } = config;

export async function queryUsers() {
  return request(`${prefix}/user/users`);
}
export async function queryCurrent() {
  return request(`${prefix}/user/currentUser`);
}
export async function queryCurAccount() {
  return request(`${prefix}/user/curAccount`);
}
export async function queryMenu() {
  return request(`${prefix}/admin/sys/user/adminMenu`);
}

/** 管理端操作权限（admin_button resourceCode 列表；超管含 "*"） */
export async function queryAdminAuthorities() {
  return request(`${prefix}/admin/sys/user/adminAuthorities`, { method: 'GET' });
}

/** 管理端首页（/admin Tab）；可选 domainId 预览指定站点 */
export async function queryAdminHome(domainId) {
  return request(`${prefix}/admin/sys/user/adminHome`, {
    method: 'GET',
    params: domainId != null && domainId !== '' ? { domainId } : undefined,
  });
}

/** 管理端顶栏「使用文档」开关与链接 */
export async function queryAdminHeaderHelp() {
  return request(`${prefix}/admin/sys/user/adminHeaderHelp`, { method: 'GET' });
}

/** @deprecated 工作组织切换已废弃，保留空实现兼容旧引用 */
export async function queryWorkOrgs() {
  return { code: 200, data: [], success: true };
}

/** @deprecated 工作组织切换已废弃 */
export async function switchWorkOrg() {
  return { code: 200, data: true, success: true };
}

export async function queryUserMenu(userId) {
  return request(`${prefix}/admin/sys/user/menu/${userId}`);
}
export async function queryUserAdminMenu(userId) {
  return request(`${prefix}/admin/sys/user/adminMenu/${userId}`);
}
export async function querySiteSeo() {
  return request(`${prefix}/user/curDomain`);
}
export async function querySiteSlogan() {
  return request(`${prefix}/user/slogan`);
}

/** 门户顶栏搜索下拉提示，数据来自系统配置 portal_search_hints */
let searchHintsResolved = false;
let searchHintsCache = null;
let searchHintsInflight = null;

export function resetSearchHintsCache() {
  searchHintsResolved = false;
  searchHintsCache = null;
  searchHintsInflight = null;
}

export async function querySearchHints() {
  if (searchHintsResolved && searchHintsCache) {
    return searchHintsCache;
  }
  if (!searchHintsInflight) {
    searchHintsInflight = request(`${prefix}/user/searchHints`, { method: 'GET' })
      .then((res) => {
        searchHintsCache = res;
        searchHintsResolved = true;
        return res;
      })
      .catch((err) => {
        searchHintsInflight = null;
        throw err;
      })
      .finally(() => {
        searchHintsInflight = null;
      });
  }
  return searchHintsInflight;
}

/** 个人中心页签（仅登录会员；游客无账号返回空数组）；可见性由服务端按角色/资源等裁剪；用户端/管理端差异仅在前端需分端装配 Tab 时有意义 */
export async function queryAccountCenterTabDefs() {
  return request(`${prefix}/user/accountCenterTabDefs`, { method: 'GET' });
}

/** 当前用户是否匹配指定插槽目标角色（未登录为 matched=false） */
export async function fetchUserSlotMembership(slotCode) {
  return request(`${prefix}/user/slotMembership`, {
    method: 'GET',
    params: slotCode ? { slotCode } : undefined,
  });
}

/** 当前用户登录日志分页（仅本人） */
export async function queryMyLoginLogs(params) {
  return request(`${prefix}/user/myLoginLogs`, { method: 'GET', params });
}

/** 当前用户操作日志分页（仅本人） */
export async function queryMyOpLogs(params) {
  return request(`${prefix}/user/myOpLogs`, { method: 'GET', params });
}

/** 门户个人中心「我的常用」列表（服务端持久化） */
export async function queryMyShortcuts() {
  return request(`${prefix}/user/myShortcuts`, { method: 'GET' });
}

export async function touchMyShortcut(data) {
  return request(`${prefix}/user/myShortcuts/touch`, { method: 'POST', data, skipErrorHandler: true });
}

/** 用户归属组织及每个组织授予的角色（权限查看「归属与角色」页签） */
export async function queryUserOrgRoles(userId) {
  return request(`${prefix}/admin/sys/user/orgRoles/${userId}`);
}

/** 用户角色四来源：组织角色 + 直挂角色 + 主体角色 + 身份角色 */
export async function queryUserRoleSources(userId) {
  return request(`${prefix}/admin/sys/user/role/list`, { params: { userId } });
}

/** 人直挂角色 */
export async function bindUserRole(data) {
  return request(`${prefix}/admin/sys/user/role/bind`, { method: 'POST', data });
}

/** 解绑直挂角色 */
export async function unbindUserRole(data) {
  return request(`${prefix}/admin/sys/user/role/unbind`, { method: 'POST', data });
}

/** 把人加入组织（角色经组织挂接到人） */
export async function addOrgStaff(data) {
  return request(`${prefix}/admin/sys/org/user`, { method: 'POST', data });
}

/** 把人移出组织 */
export async function removeOrgStaff(data) {
  return request(`${prefix}/admin/sys/org/staffDel`, { method: 'DELETE', data });
}

export async function createMyShortcut(data) {
  return request(`${prefix}/user/myShortcuts`, { method: 'POST', data });
}

export async function updateMyShortcut(id, data) {
  return request(`${prefix}/user/myShortcuts/${encodeURIComponent(id)}`, { method: 'PUT', data });
}

export async function deleteMyShortcut(id) {
  return request(`${prefix}/user/myShortcuts/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
/**
 * 轻量轮询：仅取条数，用于角标与“是否有新消息”判断；不拉完整列表。
 */
export async function queryNoticesCount() {
  const { prefix } = config;
  try {
    const res = await request(`${prefix}/user/notices/count`, { method: 'GET' });
    const data = res?.data?.data ?? res?.data;
    if (data && typeof data.totalCount === 'number') {
      return { totalCount: data.totalCount, unreadCount: data.unreadCount ?? data.totalCount };
    }
  } catch (e) {}
  return { totalCount: 0, unreadCount: 0 };
}

/**
 * 消息气泡数据源（通知、消息、待办）
 * 优先使用统一通知接口 GET /user/notices；若无则降级为工单列表映射为「通知」（工单提醒）。
 * 站内信、邮件由后端在统一接口中返回 type=message/notification 即可。
 * 建议：轮询用 queryNoticesCount，点击气泡时再调本接口拉全量。
 */
export async function queryNotices() {
  const { prefix } = config;
  try {
    const res = await request(`${prefix}/user/notices`, { method: 'GET' });
    const data = res?.data?.data ?? res?.data;
    if (data && Array.isArray(data)) return data;
    if (data?.list && Array.isArray(data.list)) return data.list;
    if (data?.rows && Array.isArray(data.rows)) return data.rows;
  } catch (e) {
    // 统一接口可能未实现，降级为工单列表
  }
  try {
    const res = await request(`${prefix}/ticket/list`, { method: 'GET', params: { current: 1, pageSize: 8 } });
    const raw = res?.data?.data ?? res?.data;
    const rows = raw?.rows ?? raw?.list ?? (Array.isArray(raw) ? raw : []);
    return (rows || []).map((row) => ({
      id: `ticket-${row.id}`,
      type: 'notification',
      title: row.subject ? `工单：${row.subject}` : '工单',
      description: row.subject || row.ticketNo || '-',
      datetime: row.createTime,
      read: row.status === 'CLOSED',
      link: `/ticket/${row.id}`,
    }));
  } catch (e) {
    return [];
  }
}

/**
 * 标记工单已读（用户侧气泡点击时调用，持久化已读状态）
 */
export async function markTicketRead(ticketId) {
  if (!ticketId) return;
  try {
    await request(`${prefix}/ticket/${ticketId}/read`, { method: 'POST' });
  } catch (e) {
    // 忽略失败，角标下次拉取会更新
  }
}

/**
 * 管理端标记工单已读（点击气泡内某条或进入详情后调用，角标与列表按客服已读过滤）
 */
export async function markAdminTicketRead(ticketId) {
  if (!ticketId) return;
  try {
    await request(`${prefix}/admin/ticket/${ticketId}/read`, { method: 'POST' });
  } catch (e) {
    // 忽略失败，角标下次拉取会更新
  }
}

/**
 * 管理端工单待处理数量（顶部通知角标），轮询用
 */
export async function queryAdminTicketNoticesCount() {
  try {
    const res = await request(`${prefix}/admin/ticket/notices/count`, { method: 'GET' });
    const data = res?.data?.data ?? res?.data;
    if (data && typeof data.totalCount === 'number') {
      return { totalCount: data.totalCount, unreadCount: data.unreadCount ?? data.totalCount };
    }
  } catch (e) {}
  return { totalCount: 0, unreadCount: 0 };
}

/**
 * 管理端工单待处理列表（通知下拉）
 */
export async function queryAdminTicketNotices(maxCount = 20) {
  try {
    const res = await request(`${prefix}/admin/ticket/notices`, { method: 'GET', params: { maxCount } });
    const data = res?.data?.data ?? res?.data;
    if (data && Array.isArray(data)) return data;
    if (data?.list && Array.isArray(data.list)) return data.list;
    if (data?.rows && Array.isArray(data.rows)) return data.rows;
  } catch (e) {}
  return [];
}

export async function fetchRoutes() {
  return request(`${prefix}/user/routes`);
}
/**
 * 路由权限校验（带 pathname 缓存）
 * 同一 pathname 在会话内复用结果，减少重复请求
 */
export async function isAuth(params) {
  const pathname = params?.route;
  const cached = pathname ? getRouteAuthCache(pathname) : undefined;
  if (cached !== undefined) {
    return { code: 200, data: cached, success: true };
  }
  const res = await request(`${prefix}/user/route`, { params });
  const code = res?.data;
  if (pathname && (code === '200' || code === '401' || code === '403')) {
    setRouteAuthCache(pathname, code);
  }
  return res;
}
export async function fetchDynRoutes() { // 获取后端设置的首页动态模板，不是动态路由
  return request(`${prefix}/user/dynamite`);
}