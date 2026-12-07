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
import com.wldos.cms.query.CmsPubEffectiveVisibility;
import com.wldos.cms.service.PubService;
import com.wldos.cms.vo.SPub;
import com.wldos.framework.mvc.service.NonEntityService;
import com.wldos.platform.core.enums.PubTypeEnum;

import io.github.wldos.common.Constants;
import io.github.wldos.common.res.PageData;
import io.github.wldos.common.res.PageQuery;
import io.github.wldos.search.api.HybridRetrievalService;
import io.github.wldos.search.api.model.SearchMatchChannel;
import io.github.wldos.search.api.model.SearchScope;
import io.github.wldos.search.api.model.TextSearchHit;
import io.github.wldos.search.autoconfigure.SearchProperties;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

/**
 * CMS 检索编排：公开门户默认可配置为 SQL 关键词全分页；内部/管理端可走 Lucene+向量 Hybrid。
 *
 * @author Yuanxi Universe
 * @version 1.0
 * @since 3.0
 */
@Service
public class CmsHybridSearchService extends NonEntityService {

	private static final int DEFAULT_TOP_K = 20;

	private final ObjectProvider<HybridRetrievalService> hybridRetrievalService;
	private final ObjectProvider<SearchProperties> searchProperties;
	private final PubService pubService;
	private final PubDao pubDao;

	public CmsHybridSearchService(ObjectProvider<HybridRetrievalService> hybridRetrievalService,
			ObjectProvider<SearchProperties> searchProperties, PubService pubService, PubDao pubDao) {
		this.hybridRetrievalService = hybridRetrievalService;
		this.searchProperties = searchProperties;
		this.pubService = pubService;
		this.pubDao = pubDao;
	}

	public PageData<SPub> searchHybrid(Long domainId, PageQuery pageQuery, String keywords, boolean includeInternal) {
		return searchHybrid(domainId, null, pageQuery, keywords, includeInternal);
	}

	/** 门户顶栏/SSR：关键词 SQL 全分页 + 可选语义追加（不走 Hybrid topK）。 */
	public PageData<SPub> searchPortalPublic(Long domainId, Long comId, PageQuery pageQuery, String keywords) {
		return searchHybrid(domainId, comId, pageQuery, keywords, false, true);
	}

	public PageData<SPub> searchHybrid(Long domainId, Long comId, PageQuery pageQuery, String keywords,
			boolean includeInternal) {
		return searchHybrid(domainId, comId, pageQuery, keywords, includeInternal, false);
	}

	private PageData<SPub> searchHybrid(Long domainId, Long comId, PageQuery pageQuery, String keywords,
			boolean includeInternal, boolean portalPublic) {
		if (keywords == null || keywords.trim().isEmpty()) {
			return new PageData<>();
		}
		Long scopedDomainId = resolveSearchDomainId(domainId);
		Long scopedComId = resolveSearchComId(comId);
		if (scopedDomainId == null || scopedDomainId.longValue() <= 0L) {
			return new PageData<>();
		}
		String trimmed = keywords.trim();
		if (portalPublic && portalKeywordOnly()) {
			PageData<SPub> keywordPage = searchSqlFallback(scopedDomainId, pageQuery, trimmed, false);
			CmsPortalPublicSearchSupport.appendSemanticSupplement(keywordPage, scopedDomainId, scopedComId, trimmed,
					pageQuery, searchProperties, hybridRetrievalService, pubDao);
			return keywordPage;
		}
		int topK = pageQuery != null && pageQuery.getPageSize() > 0 ? pageQuery.getPageSize() : DEFAULT_TOP_K;
		HybridRetrievalService hybrid = hybridRetrievalService.getIfAvailable();
		if (hybrid == null) {
			return searchSqlFallback(scopedDomainId, pageQuery, trimmed, includeInternal);
		}
		SearchScope scope = buildSearchScope(scopedDomainId, scopedComId, includeInternal);
		List<TextSearchHit> hits = hybrid.hybrid(scope, trimmed, topK);
		hits = rejectVectorOnlyHits(hits);
		if (hits == null || hits.isEmpty()) {
			return searchSqlFallback(scopedDomainId, pageQuery, trimmed, includeInternal);
		}
		List<SPub> rows = mapHitsToRows(hits);
		rows = hydrateAndFilterRows(rows, scopedDomainId, scopedComId, includeInternal);
		if (rows.isEmpty()) {
			return searchSqlFallback(scopedDomainId, pageQuery, trimmed, includeInternal);
		}
		PageData<SPub> page = new PageData<>();
		page.setRows(rows);
		page.setTotal(rows.size());
		page.setCurrent(pageQuery != null ? pageQuery.getCurrent() : 1);
		page.setPageSize(topK);
		return page;
	}

	/**
	 * 门户关键字：无 BM25 命中时不展示纯向量近邻，改走 SQL instr 降级。
	 */
	private static List<TextSearchHit> rejectVectorOnlyHits(List<TextSearchHit> hits) {
		if (hits == null || hits.isEmpty()) {
			return hits;
		}
		String vector = SearchMatchChannel.VECTOR.getValue();
		for (int i = 0; i < hits.size(); i++) {
			TextSearchHit hit = hits.get(i);
			if (hit == null) {
				continue;
			}
			String ch = hit.getMatchChannel();
			if (ch == null || ch.length() == 0 || !vector.equals(ch)) {
				return hits;
			}
		}
		return new ArrayList<TextSearchHit>();
	}

	private static SearchScope buildSearchScope(Long domainId, Long comId, boolean includeInternal) {
		SearchScope scope = new SearchScope();
		scope.setDomainId(domainId);
		scope.setComId(comId);
		scope.setNamespace(includeInternal ? CmsSearchNamespaces.CMS_INTERNAL : CmsSearchNamespaces.CMS_PUBLIC);
		return scope;
	}

	private boolean portalKeywordOnly() {
		SearchProperties properties = searchProperties.getIfAvailable();
		return properties == null || properties.getPortal().isKeywordOnly();
	}

	/** 入参缺省时读网关注入的请求域（与 {@link #getDomainId()} 一致）。 */
	private Long resolveSearchDomainId(Long domainId) {
		if (domainId != null && domainId.longValue() > 0L) {
			return domainId;
		}
		Long ctx = getDomainId();
		return ctx != null && ctx.longValue() > 0L ? ctx : domainId;
	}

	private Long resolveSearchComId(Long comId) {
		return comId != null ? comId : getTenantId();
	}

	private PageData<SPub> searchSqlFallback(Long domainId, PageQuery pageQuery, String keywords,
			boolean includeInternal) {
		PageData<SPub> fallback = includeInternal
				? pubService.searchInternalPubs(domainId, pageQuery, keywords)
				: pubService.searchPubs(domainId, pageQuery, keywords);
		tagRows(fallback != null ? fallback.getRows() : null, SearchMatchChannel.SQL_FALLBACK, null);
		return fallback;
	}

	private static List<SPub> mapHitsToRows(List<TextSearchHit> hits) {
		List<SPub> rows = new ArrayList<SPub>();
		for (int i = 0; i < hits.size(); i++) {
			TextSearchHit hit = hits.get(i);
			if (hit == null) {
				continue;
			}
			SPub row = new SPub();
			if (hit.getChunkId() != null && hit.getChunkId().length() > 0) {
				try {
					row.setId(Long.valueOf(hit.getChunkId()));
				}
				catch (NumberFormatException ignored) {
					// 非数字 chunkId 时仅返回标题
				}
			}
			row.setPubTitle(hit.getTitle());
			row.setMatchChannel(hit.getMatchChannel());
			row.setMatchScore(hit.getScore());
			rows.add(row);
		}
		return rows;
	}

	private static void tagRows(List<SPub> rows, SearchMatchChannel channel, Double score) {
		if (rows == null || rows.isEmpty()) {
			return;
		}
		String wire = channel != null ? channel.getValue() : null;
		for (int i = 0; i < rows.size(); i++) {
			SPub row = rows.get(i);
			if (row == null) {
				continue;
			}
			row.setMatchChannel(wire);
			if (score != null) {
				row.setMatchScore(score);
			}
		}
	}

	private List<SPub> hydrateAndFilterRows(List<SPub> rows, Long domainId, Long comId, boolean includeInternal) {
		if (rows == null || rows.isEmpty()) {
			return new ArrayList<SPub>();
		}
		List<Long> ids = new ArrayList<Long>();
		for (int i = 0; i < rows.size(); i++) {
			if (rows.get(i).getId() != null) {
				ids.add(rows.get(i).getId());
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
				if (pub.getId() != null) {
					byId.put(pub.getId(), pub);
				}
			}
		}
		Map<Long, KPubs> parentsById = loadParentsForSubContent(byId);
		List<SPub> kept = new ArrayList<SPub>();
		for (int i = 0; i < rows.size(); i++) {
			SPub row = rows.get(i);
			if (row.getId() == null) {
				continue;
			}
			KPubs pub = byId.get(row.getId());
			KPubs parent = pub != null && pub.getParentId() != null ? parentsById.get(pub.getParentId()) : null;
			if (pub == null || !matchesPortalScope(pub, parent, domainId, comId, includeInternal)) {
				continue;
			}
			row.setPubType(pub.getPubType());
			row.setParentId(pub.getParentId());
			if (parent != null) {
				row.setParentPubType(parent.getPubType());
			}
			if (row.getPubTitle() == null || row.getPubTitle().length() == 0) {
				row.setPubTitle(pub.getPubTitle());
			}
			kept.add(row);
		}
		return kept;
	}

	private Map<Long, KPubs> loadParentsForSubContent(Map<Long, KPubs> byId) {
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

	static boolean matchesPortalScope(KPubs pub, KPubs parent, Long domainId, Long comId, boolean includeInternal) {
		if (pub == null || domainId == null) {
			return false;
		}
		if (!Objects.equals(domainId, pub.getDomainId())) {
			return false;
		}
		if (!matchesScopedComId(pub.getComId(), comId)) {
			return false;
		}
		return CmsPubEffectiveVisibility.allowsDiscovery(pub, parent, includeInternal);
	}

	static boolean matchesScopedComId(Long rowComId, Long scopedComId) {
		if (scopedComId == null) {
			return true;
		}
		long scoped = scopedComId.longValue();
		if (scoped == Constants.TOP_COM_ID) {
			return rowComId == null || rowComId.longValue() <= Constants.TOP_COM_ID;
		}
		if (rowComId == null || rowComId.longValue() <= Constants.TOP_COM_ID) {
			return true;
		}
		return rowComId.longValue() == scoped;
	}
}