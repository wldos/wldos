/*
 * Copyright (c) 2020 Yuanxi Universe. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */
package com.wldos.cms.query;

import com.wldos.cms.entity.KPubs;
import com.wldos.platform.core.enums.PubTypeEnum;

import io.github.wldos.common.utils.ObjectUtils;

/**
 * 可发现性：子类型（如 {@code chapter}）无独立 {@code visibility_scope}，继承父作品。
 *
 * @author Yuanxi Universe
 * @version 1.0
 * @since 3.0
 */
public final class CmsPubEffectiveVisibility {

	private CmsPubEffectiveVisibility() {
	}

	public static String normalizedScope(KPubs pub, KPubs parent) {
		if (pub != null && parent != null && PubTypeEnum.isSub(pub.getPubType())) {
			return normalizeScope(parent.getVisibilityScope());
		}
		return normalizeScope(pub == null ? null : pub.getVisibilityScope());
	}

	public static boolean allowsDiscovery(KPubs pub, KPubs parent, boolean includeInternal) {
		String visibility = normalizedScope(pub, parent);
		if (CmsKpubsDiscoverySql.SCOPE_UNLISTED.equals(visibility)) {
			return false;
		}
		return includeInternal || !CmsKpubsDiscoverySql.SCOPE_INTERNAL_ONLY.equals(visibility);
	}

	public static String normalizeScope(String raw) {
		if (ObjectUtils.isBlank(raw)) {
			return CmsKpubsDiscoverySql.SCOPE_PUBLIC_LISTED;
		}
		String trimmed = raw.trim();
		if (CmsKpubsDiscoverySql.SCOPE_PUBLIC_LISTED.equals(trimmed)
				|| CmsKpubsDiscoverySql.SCOPE_UNLISTED.equals(trimmed)
				|| CmsKpubsDiscoverySql.SCOPE_INTERNAL_ONLY.equals(trimmed)) {
			return trimmed;
		}
		return CmsKpubsDiscoverySql.SCOPE_PUBLIC_LISTED;
	}
}