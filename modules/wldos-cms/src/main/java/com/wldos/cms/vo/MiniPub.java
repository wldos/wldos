/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

package com.wldos.cms.vo;

import io.swagger.annotations.ApiModel;
import io.swagger.annotations.ApiModelProperty;

import lombok.Getter;
import lombok.Setter;

/**
 * 发布内容链接相关信息。
 *
 * @author Yuanxi Universe
 * @date 2021/8/23
 * @version 1.0
 */
@ApiModel(description = "发布内容链接相关信息")
@Getter
@Setter
public class MiniPub {
	@ApiModelProperty(value = "内容ID", example = "1")
	private Long id;

	@ApiModelProperty(value = "标题", example = "内容标题")
	private String pubTitle;

	@ApiModelProperty(value = "发布类型", example = "chapter")
	private String pubType;

	@ApiModelProperty(value = "父作品 ID", example = "0")
	private Long parentId;

	@ApiModelProperty(value = "父作品 pubType", example = "doc")
	private String parentPubType;
}
