/*
 * Copyright (c) 2020 Yuanxi Universe. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */
package com.wldos.cms.search;

import com.wldos.cms.dao.PubDao;
import com.wldos.cms.entity.KPubs;
import com.wldos.cms.vo.SPub;
import com.wldos.platform.core.enums.PubTypeEnum;

import io.github.wldos.common.res.PageData;
import io.github.wldos.common.res.PageQuery;
import io.github.wldos.search.api.HybridRetrievalService;
import io.github.wldos.search.api.model.SearchMatchChannel;
import io.github.wldos.search.api.model.SearchScope;
import io.github.wldos.search.api.model.TextSearchHit;
import io.github.wldos.search.autoconfigure.SearchProperties;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.ObjectProvider;

/**
 * 公开门户：关键词 SQL 分页之后的可选语义追加（不改动关键词 total）。
 *
 * @author Yuanxi Universe
 * @version 1.0
 * @since 3.0
 */
final class CmsPortalPublicSearchSupport {

	private CmsPortalPublicSearchSupport() {
	}

	static void appendSemanticSupplement(PageData<SPub> keywordPage, Long domainId, Long comId, String query,
			PageQuery pageQuery, ObjectProvider<SearchProperties> searchProperties,
			ObjectProvider<HybridRetrievalService> hybridRetrievalService, PubDao pubDao) {
		if (keywordPage == null || query == null || query.length() == 0 || domainId == null) {
			return;
		}
		int current = pageQuery != null && pageQuery.getCurrent() > 0 ? pageQuery.getCurrent() : 1;
		if (current > 1) {
			return;
		}
		SearchProperties properties = searchProperties == null ? null : searchProperties.getIfAvailable();
		if (properties == null || !properties.getPortal().isSemanticSupplementEnabled()
				|| !properties.getVector().isEnabled()) {
			return;
		}
		int supplementSize = properties.getPortal().getSemanticSupplementSize();
		if (supplementSize <= 0) {
			return;
		}
		HybridRetrievalService hybrid = hybridRetrievalService == null ? null : hybridRetrievalService.getIfAvailable();
		if (hybrid == null) {
			return;
		}
		Set<Long> exclude = keywordIds(keywordPage.getRows());
		SearchScope scope = new SearchScope();
		scope.setDomainId(domainId);
		scope.setComId(comId);
		scope.setNamespace(CmsSearchNamespaces.CMS_PUBLIC);
		int fetchK = Math.max(supplementSize + exclude.size(), supplementSize);
		List<TextSearchHit> vectorHits = hybrid.vectorOnly(scope, query, fetchK);
		if (vectorHits == null || vectorHits.isEmpty()) {
			return;
		}
		List<SPub> appended = hydrateVectorHits(vectorHits, exclude, supplementSize, domainId, comId, pubDao);
		if (appended.isEmpty()) {
			return;
		}
		List<SPub> rows = keywordPage.getRows();
		if (rows == null) {
			rows = new ArrayList<SPub>();
			keywordPage.setRows(rows);
		}
		rows.addAll(appended);
	}

	private static Set<Long> keywordIds(List<SPub> rows) {
		Set<Long> exclude = new HashSet<Long>();
		if (rows == null) {
			return exclude;
		}
		for (int i = 0; i < rows.size(); i++) {
			SPub row = rows.get(i);
			if (row != null && row.getId() != null) {
				exclude.add(row.getId());
			}
		}
		return exclude;
	}

	private static List<SPub> hydrateVectorHits(List<TextSearchHit> hits, Set<Long> exclude, int supplementSize,
			Long domainId, Long comId, PubDao pubDao) {
		List<Long> ids = new ArrayList<Long>();
		for (int i = 0; i < hits.size() && ids.size() < supplementSize + exclude.size(); i++) {
			TextSearchHit hit = hits.get(i);
			if (hit == null || hit.getChunkId() == null) {
				continue;
			}
			try {
				Long id = Long.valueOf(hit.getChunkId());
				if (exclude.contains(id) || ids.contains(id)) {
					continue;
				}
				ids.add(id);
			}
			catch (NumberFormatException ignored) {
				// 忽略非 CMS 主键
			}
		}
		if (ids.isEmpty()) {
			return new ArrayList<SPub>();
		}
		List<KPubs> pubs = pubDao.findAllByIdIn(ids);
		Map<Long, KPubs> byId = new HashMap<Long, KPubs>();
		if (pubs != null) {
			for (int i = 0; i < pubs.size(); i++) {
				KPubs pub = pubs.get(i);
				if (pub != null && pub.getId() != null) {
					byId.put(pub.getId(), pub);
				}
			}
		}
		Map<Long, KPubs> parentsById = loadParentsForSubContent(byId, pubDao);
		String vectorWire = SearchMatchChannel.VECTOR.getValue();
		List<SPub> out = new ArrayList<SPub>();
		for (int i = 0; i < ids.size() && out.size() < supplementSize; i++) {
			Long id = ids.get(i);
			KPubs pub = byId.get(id);
			KPubs parent = pub != null && pub.getParentId() != null ? parentsById.get(pub.getParentId()) : null;
			if (pub == null || !CmsHybridSearchService.matchesPortalScope(pub, parent, domainId, comId, false)) {
				continue;
			}
			SPub row = new SPub();
			row.setId(pub.getId());
			row.setPubTitle(pub.getPubTitle());
			row.setPubType(pub.getPubType());
			row.setParentId(pub.getParentId());
			if (parent != null) {
				row.setParentPubType(parent.getPubType());
			}
			row.setMatchChannel(vectorWire);
			out.add(row);
		}
		return out;
	}

	private static Map<Long, KPubs> loadParentsForSubContent(Map<Long, KPubs> byId, PubDao pubDao) {
		Map<Long, KPubs> parentsById = new HashMap<Long, KPubs>();
		if (byId == null || byId.isEmpty()) {
			return parentsById;
		}
		List<Long> parentIds = new ArrayList<Long>();
		for (KPubs pub : byId.values()) {
			if (pub == null || pub.getParentId() == null || !PubTypeEnum.isSub(pub.getPubType())) {
				continue;
			}
			if (!parentIds.contains(pub.getParentId())) {
				parentIds.add(pub.getParentId());
			}
		}
		if (parentIds.isEmpty()) {
			return parentsById;
		}
		List<KPubs> parents = pubDao.findAllByIdIn(parentIds);
		if (parents == null) {
			return parentsById;
		}
		for (int i = 0; i < parents.size(); i++) {
			KPubs parent = parents.get(i);
			if (parent != null && parent.getId() != null) {
				parentsById.put(parent.getId(), parent);
			}
		}
		return parentsById;
	}
}