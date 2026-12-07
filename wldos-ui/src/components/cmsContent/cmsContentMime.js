/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

const HTML_TAG = /<\/?[a-z][\s\S]*>/i;
const MD_SIGNAL = /(^#{1,6}\s)|(^\s*[-*+]\s+)|```|(\[[^\]]+\]\([^)]+\))|(\*\*[^*]+\*\*)/m;

/** 与门户 PortalCmsBodyHtml / 产品 VO *MimeType 对齐 */
export function resolveCmsBodyMimeType(content, mimeType) {
  if (mimeType === 'text/markdown') {
    return 'text/markdown';
  }
  if (mimeType != null && String(mimeType).trim() !== '') {
    return mimeType;
  }
  const text = content != null ? String(content).trim() : '';
  if (!text) {
    return 'text/html';
  }
  if (HTML_TAG.test(text)) {
    return 'text/html';
  }
  if (MD_SIGNAL.test(text)) {
    return 'text/markdown';
  }
  return 'text/html';
}