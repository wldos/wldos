/** 与后端 {@code RoleService#assertRoleNameUniqueInSite} 文案一致 */
export const DUPLICATE_ROLE_NAME_MESSAGE = '同名角色已存在';

export function resolveRoleSaveErrorMessage(error, res, fallback) {
  return error?.response?.message || error?.message || res?.message || fallback;
}

export function isDuplicateRoleNameMessage(message) {
  return typeof message === 'string' && message.includes('同名角色');
}

export function applyDuplicateRoleNameFieldError(form, message) {
  if (!form || !isDuplicateRoleNameMessage(message)) {
    return;
  }
  form.setFields([{ name: 'roleName', errors: [message] }]);
}