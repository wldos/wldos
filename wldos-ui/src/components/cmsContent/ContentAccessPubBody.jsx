/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

import React from 'react';

/**
 * 社区版正文区：直接渲染全文，无付费/口令门控。
 */
const ContentAccessPubBody = ({
  pubContent,
  pubMimeType,
  fullHtmlContent,
  className,
  style,
  renderMarkdown,
  renderHtml,
}) => {
  const isMarkdown = pubMimeType === 'text/markdown';
  const text = isMarkdown ? pubContent : (fullHtmlContent || pubContent);

  if (isMarkdown && renderMarkdown) {
    const node = renderMarkdown(text, 'access-full');
    if (className || style) {
      return (
        <div className={className} style={style}>
          {node}
        </div>
      );
    }
    return node;
  }
  if (renderHtml) {
    const node = renderHtml(text, 'access-full');
    if (className || style) {
      return (
        <div className={className} style={style}>
          {node}
        </div>
      );
    }
    return node;
  }
  return (
    <div className={className} style={style} dangerouslySetInnerHTML={{ __html: text }} />
  );
};

export default ContentAccessPubBody;