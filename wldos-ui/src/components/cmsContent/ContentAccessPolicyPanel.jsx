/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

import React, { forwardRef, useImperativeHandle } from 'react';

const ContentAccessPolicyPanel = forwardRef((_props, ref) => {
  useImperativeHandle(ref, () => ({
    save: async () => true,
  }));
  return null;
});

export default ContentAccessPolicyPanel;