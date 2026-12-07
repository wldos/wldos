/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

package com.wldos.cms.dao;

import java.util.Collection;
import java.util.List;

import com.wldos.framework.mvc.dao.BaseDao;
import com.wldos.cms.entity.KPubs;
import com.wldos.cms.vo.Chapter;
import com.wldos.cms.vo.DocItem;
import com.wldos.cms.vo.MiniPub;
import com.wldos.cms.vo.PubMember;
import com.wldos.cms.vo.PubType;
import io.github.wldos.platform.support.cms.dto.ContModelDto;
import io.github.wldos.platform.support.cms.entity.KPubmeta;

import org.springframework.data.jdbc.repository.query.Modifying;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.query.Param;

/**
 * 发布内容repository操作类
 *
 * @author Yuanxi Universe
 * @date 2021/4/17
 * @version 1.0
 */
public interface PubDao extends BaseDao<KPubs, Long> {
	/**
	 * 根据发布内容id查询发布内容信息
	 *
	 * @param pid 发布内容id
	 * @return 内容信息
	 */
	@Query("select p.* from k_pubs p where p.delete_flag='normal' and p.origin_pub_id is null and p.id=:pid")
	ContModelDto queryContModel(Long pid);

	/**
	 * 根据发布内容id和域id查询正式行内容（排除草稿快照行）
	 *
	 * @param pid 发布内容id
	 * @param domainId 要匹配的域id
	 * @return 内容信息
	 */
	@Query("select p.* from k_pubs p where p.delete_flag='normal' and p.origin_pub_id is null and p.id=:pid and p.domain_id=:domainId")
	ContModelDto queryContModel(Long pid, Long domainId);

	@Query("select p.* from k_pubs p where p.delete_flag='normal' and p.id=:pid")
	ContModelDto queryContModelAny(Long pid);

	@Query("select p.* from k_pubs p where p.delete_flag='normal' and p.origin_pub_id=:canonicalId and p.pub_status in ('draft','in_review') order by p.id desc limit 1")
	ContModelDto queryActiveDraftByCanonicalId(Long canonicalId);

	KPubs findFirstByOriginPubIdAndPubStatusInAndDeleteFlagOrderByIdDesc(Long originPubId, List<String> pubStatuses, String deleteFlag);

	/**
	 * 根据作品id、发布类型查询作品的某类子实体(图片附件、章节等)
	 *
	 * @param pid 发布内容id
	 * @param pubType 发布内容类型
	 * @return 子类附件信息
	 */
	@Query("select p.* from k_pubs p where p.delete_flag='normal' and p.origin_pub_id is null and p.parent_id=:pid and p.pub_type=:pubType")
	List<ContModelDto> queryContSubModel(Long pid, String pubType);

	/**
	 * 批量查询发布内容们的元数据
	 *
	 * @param ids 发布内容集合
	 * @return 元数据集合
	 */
	@Query("select m.* from k_pubmeta m where m.pub_id in (:ids)")
	List<KPubmeta> queryPubExt(List<Long> ids);

	/**
	 * 按发布内容id查询作者信息
	 *
	 * @param pubIds 发布内容id
	 * @return 帖子作者
	 */
	@Query("select s.id pub_id, u.id, u.nickname, u.avatar from k_pubs s left join wo_user u on s.create_by=u.id where s.id in (:pubIds)")
	List<PubMember> queryMembersByPubIds(List<Long> pubIds);

	/**
	 * 按帖子id查询作者信息
	 *
	 * @param pubId 帖子id
	 * @return 帖子作者
	 */
	@Query("select s.id pub_id, u.id, u.nickname, u.avatar from k_pubs s left join wo_user u on s.create_by=u.id where s.id =:pubId")
	PubMember queryMemberByPubId(Long pubId);

	/**
	 * 根据展现类型、作品集id查询章节
	 *
	 * @param bookId 文集id或者帖子id
	 * @param pubType 帖子展现类型：章节类型
	 * @param deleteFlag 是否删除：见DeleteFlagEnum
	 * @return 章节列表
	 */
	@Query("select s.id, s.pub_title from k_pubs s where s.delete_flag=:deleteFlag and s.origin_pub_id is null and s.parent_id=:bookId and s.pub_type=:pubType order by COALESCE(s.display_order, 2147483647) asc, s.id asc")
	List<Chapter> queryChapterByParentId(Long bookId, String pubType, String deleteFlag);

	/**
	 * 根据展现类型、作品集id查询文档章节
	 *
	 * @param bookId 文档id或者帖子id
	 * @param pubType 帖子展现类型：章节类型
	 * @param deleteFlag 是否删除：见DeleteFlagEnum
	 * @return 文档章节列表
	 */
	@Query("select s.id, s.pub_title from k_pubs s where s.delete_flag=:deleteFlag and s.origin_pub_id is null and s.parent_id=:bookId and s.pub_type=:pubType order by COALESCE(s.display_order, 2147483647) asc, s.id asc")
	List<DocItem> queryDocItemByParentId(Long bookId, String pubType, String deleteFlag);

	/**
	 * 帖子评论数加1
	 *
	 * @param pubId 帖子id
	 */
	@Modifying
	@Query("update k_pubs set comment_count=ABS(comment_count+(:count)) where id=:pubId")
	void updateCommentCountByPubId(Long pubId, int count);

	/**
	 * 帖子点赞数加1
	 *
	 * @param pubId 帖子id
	 */
	@Modifying
	@Query("update k_pubs set star_count=ABS(star_count+(:count)) where id=:pubId")
	void updateStarCountByPubId(Long pubId, int count);

	/**
	 * 帖子关注数加1
	 *
	 * @param pubId 帖子id
	 */
	@Modifying
	@Query("update k_pubs set like_count=ABS(like_count+(:count)) where id=:pubId")
	void updateLikeCountByPubId(Long pubId, int count);

	/**
	 * 帖子查看数更新
	 *
	 * @param pubId 帖子id
	 */
	@Modifying
	@Query("update k_pubs set views=:views where id=:pubId")
	void updateViewsByPubId(Long pubId, @Param("views") int views);

	/**
	 * 查询上一篇帖子
	 *
	 * @param pid 帖子id
	 * @return 上一篇
	 */
	@Query("select s.* from k_pubs s where s.delete_flag='normal' and (s.id, s.domain_id) = (select t.id, t.domain_id from k_pubs t where t.delete_flag='normal' and t.pub_type='post' and t.pub_status='publish' and t.id < :pid order by id desc limit 1)")
	MiniPub queryPrev(Long pid);

	/**
	 * 查询指定分类下上一篇
	 *
	 * @param pid 帖子id
	 * @param termTypeId 分类id
	 * @return 上一篇
	 */
	@Query("select s.* from k_pubs s where s.delete_flag='normal' and (s.id, s.domain_id) = (select t.id, t.domain_id from k_pubs t where t.delete_flag='normal' and t.pub_type='post' and t.pub_status='publish' and t.id < :pid "
			+ " and t.domain_id = (select s.domain_id from k_pubs s where s.id = :pid) and EXISTS(select 1 from k_term_object o where o.object_id=t.id and o.term_type_id = :termTypeId) order by id desc limit 1)")
	MiniPub queryPrev(Long pid, Long termTypeId);

	/**
	 * 查询下一篇
	 *
	 * @param pid 帖子id
	 * @return 下一篇
	 */
	@Query("select s.id, s.pub_title from k_pubs s where s.delete_flag='normal' and (s.id, s.domain_id) = (select t.id, t.domain_id from k_pubs t where t.delete_flag='normal' and t.pub_type='post' and t.pub_status='publish' and t.id > :pid order by id asc limit 1)")
	MiniPub queryNext(Long pid);

	/**
	 * 查询指定分类下下一篇
	 *
	 * @param pid 帖子id
	 * @param termTypeId 分类id
	 * @return 下一篇
	 */
	@Query("select * from k_pubs s where s.delete_flag='normal' and (s.id, s.domain_id) = (select t.id, t.domain_id from k_pubs t where t.delete_flag='normal' and t.pub_type='post' and t.pub_status='publish' and t.id > :pid "
			+ " and t.domain_id = (select s.domain_id from k_pubs s where s.id = :pid) and exists(select 1 from k_term_object o where o.object_id=t.id and o.term_type_id = :termTypeId) order by id asc limit 1)")
	MiniPub queryNext(Long pid, Long termTypeId);

	/**
	 * 查询指定作品集内上一章
	 *
	 * @param pid 章节id
	 * @param parentId 作品集id
	 * @return 上一章
	 */
	@Query("select s.* from k_pubs s where s.delete_flag='normal' and s.id = (select t.id from k_pubs t where t.delete_flag='normal' and t.pub_type='chapter' and t.pub_status='inherit' and t.parent_id=:parentId and (COALESCE(t.display_order, 2147483647) < COALESCE((select display_order from k_pubs where id=:pid), 2147483647) or (COALESCE(t.display_order, 2147483647) = COALESCE((select display_order from k_pubs where id=:pid), 2147483647) and t.id < :pid)) order by COALESCE(t.display_order, 2147483647) desc, t.id desc limit 1)")
	MiniPub queryPrevChapter(Long pid, Long parentId);

	/**
	 * 查询指定作品集内下一章
	 *
	 * @param pid 帖子id
	 * @param parentId 作品集id
	 * @return 下一章
	 */
	@Query("select s.id, s.pub_title, s.pub_type, s.parent_id from k_pubs s where s.delete_flag='normal' and s.id = (select t.id from k_pubs t where t.delete_flag='normal' and t.pub_type='chapter' and t.pub_status='inherit' and t.parent_id = :parentId and (COALESCE(t.display_order, 2147483647) > COALESCE((select display_order from k_pubs where id=:pid), 2147483647) or (COALESCE(t.display_order, 2147483647) = COALESCE((select display_order from k_pubs where id=:pid), 2147483647) and t.id > :pid)) order by COALESCE(t.display_order, 2147483647) asc, t.id asc limit 1)")
	MiniPub queryNextChapter(Long pid, Long parentId);

	@Query("SELECT COALESCE(MAX(display_order), 0) FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId")
	Integer maxDisplayOrderByParent(@Param("parentId") Long parentId);

	@Query("SELECT id FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND pub_type=:pubType ORDER BY COALESCE(display_order, 2147483647) ASC, id ASC")
	List<Long> listSiblingIdsByParentAndType(@Param("parentId") Long parentId, @Param("pubType") String pubType);

	@Query("SELECT id FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND create_by=:userId ORDER BY COALESCE(display_order, 2147483647) ASC, id ASC")
	List<Long> listMainWorkIdsByAuthor(@Param("parentId") Long parentId, @Param("userId") Long userId);

	@Query("SELECT id FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND create_by=:userId AND domain_id=:domainId ORDER BY COALESCE(display_order, 2147483647) ASC, id ASC")
	List<Long> listMainWorkIdsByAuthorAndDomain(@Param("parentId") Long parentId, @Param("userId") Long userId,
			@Param("domainId") Long domainId);

	@Query("SELECT id FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND create_by=:userId AND pub_type IN (:pubTypes) ORDER BY COALESCE(display_order, 2147483647) ASC, id ASC")
	List<Long> listMainWorkIdsByAuthorAndPubTypes(@Param("parentId") Long parentId, @Param("userId") Long userId,
			@Param("pubTypes") Collection<String> pubTypes);

	@Query("SELECT id FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND create_by=:userId AND domain_id=:domainId AND pub_type IN (:pubTypes) ORDER BY COALESCE(display_order, 2147483647) ASC, id ASC")
	List<Long> listMainWorkIdsByAuthorDomainAndPubTypes(@Param("parentId") Long parentId, @Param("userId") Long userId,
			@Param("domainId") Long domainId, @Param("pubTypes") Collection<String> pubTypes);

	@Query("SELECT COUNT(1) FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND create_by=:userId AND parent_id=:parentId AND pub_type=:pubType")
	Long countCanonicalByAuthorParentAndType(@Param("userId") Long userId, @Param("parentId") Long parentId,
			@Param("pubType") String pubType);

	@Query("SELECT DISTINCT pub_type FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND create_by=:userId ORDER BY pub_type")
	List<String> listDistinctMainWorkPubTypesByAuthor(@Param("userId") Long userId, @Param("parentId") Long parentId);

	@Query("SELECT DISTINCT pub_type FROM k_pubs WHERE delete_flag='normal' AND origin_pub_id IS NULL AND parent_id=:parentId AND create_by=:userId AND domain_id=:domainId ORDER BY pub_type")
	List<String> listDistinctMainWorkPubTypesByAuthorAndDomain(@Param("userId") Long userId,
			@Param("parentId") Long parentId, @Param("domainId") Long domainId);

	/**
	 * 在指定标签或分类范围内查询相关发布
	 *
	 * @param pubType 内容发布类型
	 * @param termTypeIds 标签、分类等
	 * @param num 查询数量
	 * @return 相关帖子
	 */
	@Query("select t.id, t.pub_title, t.pub_type, t.parent_id from k_pubs t where t.delete_flag='normal' and t.pub_type=:pubType and t.domain_id=:domainId and t.pub_status in ('publish', 'inherit') and EXISTS(select 1 from k_term_object o where o.object_id=t.id and o.term_type_id in (:termTypeIds)) order by id desc limit 1,:num")
	List<MiniPub> queryRelatedPubs(String pubType, Long domainId, List<Long> termTypeIds, int num);

	@Modifying
	@Query("update k_pubs set pub_status=:pubStatus where id=:id")
	void changePubStatus(Long id, String pubStatus);

	/**
	 * 根据内容别名判断是否已被其他记录占用（不跨域）
	 *
	 * @param domainId 域id
	 * @param pubName 内容别名
	 * @return 是否
	 */
	@Query("select count(1) from k_pubs p where p.domain_id = :domainId and p.origin_pub_id is null and p.pub_name=:pubName and p.id != IFNULL(:pubId, 0)") /* IFNULL(:pubId, 0) 保证null值可以在mysql正确工作，新增时为null，将导致查询结果为0*/
	boolean existsDifPubByNameAndId(Long domainId, String pubName, Long pubId);

	/**
	 * 判断当前发布是否已存在相同别名
	 *
	 * @param pubName 发布别名
	 * @param pubId 发布id
	 * @return 是否
	 */
	@Query("select count(1) from k_pubs p where p.pub_name=:pubName and p.id = :pubId")
	boolean existsPubNameByNameAndId(String pubName, Long pubId);

	/**
	 * 根据id批量查询帖子列表
	 *
	 * @param pubIds 帖子列表
	 * @return 帖子列表
	 */
	List<KPubs> findAllByIdIn(List<Long> pubIds);

	@Query("select count(1) from k_pubs p where p.pub_name is null and p.id = :pubId")
	boolean pubNameIsNull(Long pubId);

	@Query("select p.id from k_pubs p where p.domain_id = :domainId and p.origin_pub_id is null and p.pub_name = :pubName")
	Long queryIdByPubName(Long domainId, @Param("pubName") String pubName);

	@Query("select p.id, p.pub_type from k_pubs p where p.domain_id = :domainId and p.origin_pub_id is null and p.pub_name = :pubName and p.delete_flag = :deleteFlag limit 1")
	PubType queryPubTypeByPubName(@Param("domainId") Long domainId, @Param("pubName") String pubName, @Param("deleteFlag") String deleteFlag);

	boolean existsByIdAndPubStatusAndDeleteFlag(Long id, String pubStatus, String deleteFlag);

	boolean existsByOriginPubIdAndPubStatusInAndDeleteFlag(Long originPubId, Collection<String> pubStatuses, String deleteFlag);

	@Query("SELECT COUNT(1) FROM k_pubs p WHERE p.delete_flag = 'normal' AND p.origin_pub_id IS NULL "
			+ "AND p.pub_status IN ('publish', 'inherit')")
	long countIndexableCanonicals();

	@Query("SELECT * FROM k_pubs p WHERE p.delete_flag = 'normal' AND p.origin_pub_id IS NULL "
			+ "AND p.pub_status IN ('publish', 'inherit') ORDER BY p.id LIMIT :limit OFFSET :offset")
	List<KPubs> pageIndexableCanonicals(@Param("limit") int limit, @Param("offset") long offset);

	@Query("SELECT id FROM k_pubs WHERE delete_flag = 'normal' AND origin_pub_id IS NULL AND parent_id = :parentId "
			+ "AND pub_type = 'chapter' AND pub_status IN ('publish', 'inherit')")
	List<Long> listSearchIndexableChapterIdsByParent(@Param("parentId") Long parentId);
}
