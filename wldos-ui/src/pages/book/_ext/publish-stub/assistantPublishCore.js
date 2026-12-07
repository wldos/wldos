/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

export const DEFAULT_SCHEDULE_POLICY = { minLeadMinutes: 60, maxLeadMinutes: 14 * 24 * 60 };

export const PLATFORM_SCHEDULE_POLICY = {};

export function buildSchedulePolicyMap() {
  return {};
}

export function loadDefaultPublishContext() {
  return Promise.resolve({
    includeWldosSelf: true,
    rawIds: [],
    rawGroupIds: [],
    accountIds: [],
    selectedAccounts: [],
    schedulePolicyMap: {},
  });
}

export function calcScheduleRule() {
  return {
    minLeadMinutes: DEFAULT_SCHEDULE_POLICY.minLeadMinutes,
    maxLeadMinutes: DEFAULT_SCHEDULE_POLICY.maxLeadMinutes,
    platformCodes: [],
  };
}

export function createAssistantPublishJobs() {
  return Promise.reject(new Error('publish_assistant_unavailable'));
}

export function fetchAssistantJobsForSource() {
  return Promise.resolve([]);
}
