/*
 * Copyright (c) 2020 Yuanxi Universe. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */
package com.wldos.cms.support;

import com.wldos.cms.vo.MiniPub;
import com.wldos.cms.vo.SPub;
import com.wldos.platform.core.enums.PubTypeEnum;

import org.springframework.util.StringUtils;

/**
 * 门户/SPA 内容详情路径：子类型 {@code chapter} 须结合父作品 {@code parentPubType} 解析。
 *
 * @author Yuanxi Universe
 * @version 1.0
 * @since 3.0
 */
public final class CmsPubDetailPath {

	private CmsPubDetailPath() {
	}

	public static String resolve(SPub row) {
		if (row == null) {
			return null;
		}
		return resolve(row.getPubType(), row.getId(), row.getParentId(), row.getParentPubType(), null);
	}

	public static String resolve(MiniPub row) {
		if (row == null) {
			return null;
		}
		return resolve(row.getPubType(), row.getId(), row.getParentId(), row.getParentPubType(), null);
	}

	public static String resolve(String pubType, Long id, Long parentId, String parentPubType, String pubName) {
		if (id == null || !StringUtils.hasText(pubType)) {
			return null;
		}
		PubTypeEnum type = parsePubType(pubType);
		if (type == null) {
			return "/archives-" + id + ".html";
		}
		if (type == PubTypeEnum.INFO) {
			return "/info-" + id + ".html";
		}
		if (type == PubTypeEnum.DOC) {
			return "/doc/book/" + id + ".html";
		}
		if (type == PubTypeEnum.PAGE) {
			if (!StringUtils.hasText(pubName)) {
				return "/";
			}
			return pubName.startsWith("/") ? pubName : "/" + pubName;
		}
		if (type == PubTypeEnum.BOOK || PubTypeEnum.isComplex(type)) {
			return "/content-" + id + ".html";
		}
		if (type == PubTypeEnum.CHAPTER) {
			PubTypeEnum parentType = parsePubType(parentPubType);
			if (parentType == PubTypeEnum.DOC && parentId != null) {
				return "/doc/book/" + parentId + "/chapter/" + id + ".html";
			}
			return "/element-" + id + ".html";
		}
		return "/archives-" + id + ".html";
	}

	private static PubTypeEnum parsePubType(String name) {
		if (!StringUtils.hasText(name)) {
			return null;
		}
		try {
			return PubTypeEnum.valueOfName(name.trim());
		}
		catch (IllegalArgumentException ignored) {
			return null;
		}
	}
}