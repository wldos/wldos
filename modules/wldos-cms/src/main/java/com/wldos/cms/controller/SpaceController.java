/*
 * Copyright (c) 2020 yuanxiyuzhou. All rights reserved.
 * Created by Yuanxi Universe (306991142@qq.com)
 * Licensed under the Apache License, Version 2.0 or a commercial license.
 * For Apache License Version 2.0 see License in the project root for license information.
 * For commercial licenses see term.md or contact 306991142@qq.com
 */

package com.wldos.cms.controller;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.fasterxml.jackson.core.JsonProcessingException;
import io.github.wldos.common.res.ResultCode;
import io.github.wldos.framework.support.audit.annotation.OpLog;
import com.wldos.framework.mvc.controller.NonEntityController;
import com.wldos.cms.entity.KPubs;
import com.wldos.cms.enums.MIMETypeEnum;
import com.wldos.cms.enums.PubStatusEnum;
import com.wldos.cms.query.CmsKpubsDiscoverySql;
import com.wldos.cms.service.KCMSService;
import com.wldos.cms.service.SpaceService;
import com.wldos.cms.service.WorkbenchPolicySupport;
import com.wldos.cms.vo.Book;
import com.wldos.cms.vo.Chapter;
import com.wldos.cms.vo.Pub;
import com.wldos.cms.vo.PubUnit;
import com.wldos.cms.vo.SpaceReorderVO;
import com.wldos.cms.vo.SpaceShiftVO;
import com.wldos.cms.vo.WorkbenchListScope;
import com.wldos.cms.vo.WorkbenchPolicyLimitItemVO;
import com.wldos.cms.vo.WorkbenchPolicyLimitsVO;
import com.wldos.cms.policy.WorkbenchActionLimit;
import com.wldos.cms.policy.WorkbenchLimitsSnapshot;
import io.github.wldos.common.Constants;
import io.github.wldos.common.enums.DeleteFlagEnum;
import io.github.wldos.common.enums.ThumbTypeEnum;
import io.github.wldos.common.res.PageQuery;
import io.github.wldos.common.res.PageData;
import io.github.wldos.common.res.Result;
import io.github.wldos.common.utils.ObjectUtils;
import io.github.wldos.common.vo.SelectOption;
import io.github.wldos.framework.support.storage.vo.FileInfo;
import io.github.wldos.platform.support.cms.dto.PubPicture;
import io.github.wldos.platform.support.cms.model.Attachment;
import io.github.wldos.framework.support.storage.dto.Thumbnail;
import com.wldos.platform.core.enums.PubTypeEnum;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.context.config.annotation.RefreshScope;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import io.swagger.annotations.Api;
import io.swagger.annotations.ApiImplicitParam;
import io.swagger.annotations.ApiImplicitParams;
import io.swagger.annotations.ApiOperation;
import io.swagger.annotations.ApiParam;

/**
 * 内容创作工作台controller。
 *
 * @author Yuanxi Universe
 * @date 2022/01/05
 * @version 1.0
 */
@Api(tags = "内容创作工作台")
@RefreshScope
@RestController
public class SpaceController extends NonEntityController<SpaceService> {
	@Value("${wldos_cms_content_maxLength:33031}")
	private int maxLength;

	@Value("${wldos_cms_tag_maxTagNum:5}")
	private int maxTagNum;

	private final KCMSService kcmsService;

	private final WorkbenchPolicySupport workbenchPolicySupport;

	public SpaceController(KCMSService kcmsService, WorkbenchPolicySupport workbenchPolicySupport) {
		this.kcmsService = kcmsService;
		this.workbenchPolicySupport = workbenchPolicySupport;
	}

	@ApiOperation(value = "创作权益快照", notes = "作品数与当前书章节数已用/上限；供工作台展示")
	@ApiImplicitParam(name = "bookId", value = "当前编辑的作品 id，传则返回该书章节配额", dataTypeClass = Long.class, paramType = "query")
	@GetMapping("space/workbench/policy-limits")
	public WorkbenchPolicyLimitsVO workbenchPolicyLimits(
			@ApiParam("当前作品 id") @RequestParam(required = false) Long bookId) {
		WorkbenchLimitsSnapshot snapshot = this.workbenchPolicySupport.resolveWorkbenchLimits(this.getUserId(),
				this.getDomainId(), this.getTenantId(), bookId);
		WorkbenchPolicyLimitsVO vo = new WorkbenchPolicyLimitsVO();
		for (WorkbenchActionLimit limit : snapshot.getLimits()) {
			WorkbenchPolicyLimitItemVO item = new WorkbenchPolicyLimitItemVO();
			item.setAction(limit.getAction());
			item.setUsed(limit.getUsed());
			item.setMax(limit.getMax());
			vo.getItems().add(item);
		}
		return vo;
	}

	@ApiOperation(value = "工作台已有作品类型", notes = "仅返回当前作者已创建过的主作品 pubType，供类型收窄筛选")
	@GetMapping("space/book/pubTypesInUse")
	public List<SelectOption> workbenchPubTypesInUse() {
		return this.service.listWorkbenchPubTypesInUse(this.getUserId(), this.getDomainId());
	}

	/**
	 * 在工作台查看作者的作品列表
	 *
	 * @param params {contType}
	 * @return 作品列表
	 */
	@ApiOperation(value = "作者作品列表", notes = "查询作者的作品列表")
	@ApiImplicitParams({
		@ApiImplicitParam(name = "current", value = "当前页码，从1开始", dataTypeClass = Integer.class, paramType = "query", example = "1"),
		@ApiImplicitParam(name = "pageSize", value = "每页条数", dataTypeClass = Integer.class, paramType = "query", example = "10"),
		@ApiImplicitParam(name = "sorter", value = "排序规则，JSON格式", dataTypeClass = String.class, paramType = "query"),
		@ApiImplicitParam(name = "filter", value = "过滤条件，JSON格式", dataTypeClass = String.class, paramType = "query"),
		@ApiImplicitParam(name = "contType", value = "内容类型", dataTypeClass = String.class, paramType = "query"),
		@ApiImplicitParam(name = "keyword", value = "标题/正文模糊搜索", dataTypeClass = String.class, paramType = "query")
	})
	@GetMapping("space/book")
	public PageData<PubUnit> bookListByAuthor(@RequestParam Map<String, Object> params) {
		//查询列表数据
		PageQuery pageQuery = new PageQuery(params);
		pageQuery.pushParam("createBy", this.getUserId());
		pageQuery.pushParam("deleteFlag", DeleteFlagEnum.NORMAL.toString());
		// 工作台列表需展示作者全部作品（含 INTERNAL_ONLY / UNLISTED）
		pageQuery.pushParam(CmsKpubsDiscoverySql.CONDITION_INCLUDE_UNLISTED, Boolean.TRUE);
		pageQuery.pushFilter("parentId", Constants.TOP_PUB_ID); // 父id为0的都是主类型
		this.applyPortalDomainScope(pageQuery);

		return this.kcmsService.queryWorksListWithPage(pageQuery);
	}

	/**
	 * 查看作者的当前作品的章节列表
	 *
	 * @param bookId 作品id
	 * @return 作品实体
	 */
	@ApiOperation(value = "作品详情", notes = "根据ID查询作品详情")
	@ApiImplicitParams({
		@ApiImplicitParam(name = "chapterCurrent", value = "章节列表页码", dataTypeClass = Integer.class, paramType = "query", example = "1"),
		@ApiImplicitParam(name = "chapterPageSize", value = "章节每页条数", dataTypeClass = Integer.class, paramType = "query", example = "30"),
		@ApiImplicitParam(name = "chapterSorter", value = "章节排序 JSON", dataTypeClass = String.class, paramType = "query"),
		@ApiImplicitParam(name = "chapterKeyword", value = "章节标题/正文模糊搜索", dataTypeClass = String.class, paramType = "query")
	})
	@GetMapping("space/book/{bookId:\\d+}")
	public Book curBookByAuthorAndBkId(@ApiParam(value = "作品ID", required = true) @PathVariable Long bookId,
			@RequestParam Map<String, Object> params) {
		Map<String, Object> chapterParams = new HashMap<>();
		chapterParams.put("current", params.getOrDefault("chapterCurrent", 1));
		chapterParams.put("pageSize", params.getOrDefault("chapterPageSize", 30));
		if (params.get("chapterSorter") != null) {
			chapterParams.put("sorter", params.get("chapterSorter"));
		} else {
			chapterParams.put("sorter", "{\"displayOrder\":\"ascend\",\"id\":\"ascend\"}");
		}
		if (params.get("chapterKeyword") != null && !ObjectUtils.isBlank(params.get("chapterKeyword").toString())) {
			chapterParams.put("keyword", params.get("chapterKeyword"));
		}
		PageQuery chapterPage = new PageQuery(chapterParams);
		return this.kcmsService.queryBook(bookId, chapterPage);
	}

	@ApiOperation(value = "作品列表排序", notes = "当前页 orderedIds 在全量作品序中须为连续一段，合并后一次性写 display_order")
	@PostMapping("space/book/reorder")
	@OpLog(action = "作品排序", resourceType = "book")
	public Result<String> reorderWorks(@RequestBody SpaceReorderVO body) {
		this.service.reorderWorks(body.getOrderedIds(), this.getUserId(), this.getDomainId(),
				this.toWorkbenchListScope(body.getPubTypes(), body.getKeyword()));
		return Result.ok("ok");
	}

	@ApiOperation(value = "章节列表排序", notes = "当前页 orderedIds 在全量章节序中须为连续一段，合并后一次性写 display_order")
	@PostMapping("space/book/{bookId:\\d+}/reorderChapters")
	@OpLog(action = "章节排序", resourceType = "chapter")
	public Result<String> reorderChapters(@ApiParam(value = "作品ID", required = true) @PathVariable Long bookId,
			@RequestBody SpaceReorderVO body) {
		this.service.reorderChapters(bookId, body.getOrderedIds(), this.getUserId(),
				this.toWorkbenchListScope(null, body.getKeyword()));
		return Result.ok("ok");
	}

	@ApiOperation(value = "作品顺序微调", notes = "step=-1 上移，1 下移")
	@PostMapping("space/book/shift")
	@OpLog(action = "作品顺序微调", resourceType = "book")
	public Result<String> shiftWork(@RequestBody SpaceShiftVO body) {
		this.service.shiftDisplayOrder(body.getId(), body.getStep(), this.getUserId(), this.getDomainId(),
				this.toWorkbenchListScope(body.getPubTypes(), body.getKeyword()));
		return Result.ok("ok");
	}

	@ApiOperation(value = "章节顺序微调", notes = "step=-1 上移，1 下移")
	@PostMapping("space/book/{bookId:\\d+}/chapters/shift")
	@OpLog(action = "章节顺序微调", resourceType = "chapter")
	public Result<String> shiftChapter(@ApiParam(value = "作品ID", required = true) @PathVariable Long bookId,
			@RequestBody SpaceShiftVO body) {
		this.service.shiftDisplayOrder(body.getId(), body.getStep(), this.getUserId(), null,
				this.toWorkbenchListScope(null, body.getKeyword()));
		return Result.ok("ok");
	}

	private WorkbenchListScope toWorkbenchListScope(List<String> pubTypes, String keyword) {
		WorkbenchListScope scope = new WorkbenchListScope();
		scope.setPubTypes(pubTypes);
		if (keyword != null) {
			String trimmed = keyword.trim();
			scope.setKeyword(trimmed.isEmpty() ? null : trimmed);
		}
		return scope;
	}

	/**
	 * 查看指定作品、指定章节的内容
	 *
	 * @param bookId 作品id
	 * @param chapterId 章节id
	 * @return 章节实体
	 */
	@ApiOperation(value = "章节详情", notes = "根据ID查询章节详情")
	@GetMapping("space/book/{bookId:\\d+}/chapter/{chapterId:\\d+}")
	public Chapter curChapterByAuthorAndBkIdAndChapId(@ApiParam(value = "作品ID", required = true) @PathVariable Long bookId, @ApiParam(value = "章节ID", required = true) @PathVariable Long chapterId) {
		return this.service.queryChapter(chapterId);
	}

	@Value("${wldos_cms_tag_tagLength:30}")
	private int tagLength;

	/**
	 * 新建作品
	 *
	 * @param json 信息
	 * @return ok
	 * @throws JsonProcessingException 处理异常
	 */
	@PostMapping("space/book/add")
	@OpLog(action = "新建作品", resourceType = "book")
	public String addContent(@ApiParam(value = "作品JSON", required = true) @RequestBody String json) throws JsonProcessingException {
		Pub pub = InfoUtil.extractPubInfo(json);
		if (ObjectUtils.isOutBoundsClearHtml(pub.getPubContent(), this.maxLength))
			return this.resJson.ok(ResultCode.VALIDATION_ERROR.getCode(), "内容超过一万字");
		List<SelectOption> typeIds = pub.getTermTypeIds();
		if (typeIds == null || typeIds.isEmpty()) {
			return this.resJson.ok(ResultCode.VALIDATION_ERROR.getCode(), "请设置分类");
		}
		List<Long> termTypeIds = typeIds.stream().map(o -> Long.parseLong(o.getValue())).collect(Collectors.toList());
		if (termTypeIds.isEmpty() || !this.kcmsService.isValidTerm(termTypeIds)) {
			return this.resJson.ok(ResultCode.VALIDATION_ERROR.getCode(), "使用了不可识别的分类数据");
		}
		// 检查标签
		List<String> tags = pub.getTagIds();
		if (tags != null) {
			if (pub.getTagIds().size() > this.maxTagNum) {
				return this.resJson.ok(ResultCode.VALIDATION_ERROR.getCode(), "标签数超过限制：" + this.maxTagNum);
			}
			if (tags.stream().anyMatch(n -> ObjectUtils.isOutBounds(n, this.tagLength))) {

				return this.resJson.ok(ResultCode.VALIDATION_ERROR.getCode(), "标签超长");
			}
		}

		pub.setComId(this.getTenantId()); // 带上租户id，实现数据隔离
		pub.setDomainId(this.getDomainId());

		Long id = this.kcmsService.insertSelective(pub, pub.getPubType(), this.getUserId(), this.getUserIp(), this.getDomainId());
		return this.resJson.ok("id", id);
	}

	/**
	 * 新增章节
	 *
	 * @param json 章节信息
	 * @return 章节实体
	 */
	@ApiOperation(value = "新增章节", notes = "创建新的章节")
	@PostMapping("space/book/newChapter")
	@OpLog(action = "新建章节", resourceType = "chapter")
	public Chapter createChapter(@ApiParam(value = "章节JSON", required = true) @RequestBody String json) throws JsonProcessingException {
		Pub chapter = InfoUtil.extractPubInfo(json);
		if (chapter.getParentId() == null)
			return null;
		chapter.setComId(this.getTenantId()); // 带上租户id，实现租户隔离, 关闭租户模式时该字段忽略
		chapter.setDomainId(this.getDomainId()); // 带上域id，实现域隔离，同上

		return this.service.createChapter(chapter, this.getUserId(), this.getUserIp());
	}

	/**
	 * 更新章节
	 *
	 * @param json 章节信息
	 * @return 结果
	 */
	@ApiOperation(value = "保存章节", notes = "更新章节内容")
	@PostMapping("space/book/saveChapter")
	@OpLog(action = "保存章节", resourceType = "chapter")
	public Result saveChapter(@ApiParam(value = "章节JSON", required = true) @RequestBody String json) throws JsonProcessingException {
		Pub chapter = InfoUtil.extractPubInfo(json);
		if (chapter.getId() == null)
			return Result.error(ResultCode.VALIDATION_ERROR, "保存数据为空忽略");
		if (ObjectUtils.isOutBoundsClearHtml(chapter.getPubContent(), this.maxLength))
			return Result.error(ResultCode.VALIDATION_ERROR, "内容超过一万字");
		this.service.saveChapter(chapter, this.getUserId(), this.getUserIp(), this.getDomainId());

		return Result.ok("ok");
	}

	/**
	 * 文章编辑时上传图片, 对每一张图跟踪记录
	 *
	 * @param file 内容图片，需要采集用户设置的seo属性：alt、desc、href
	 * @return 附件信息
	 * @throws IOException IO异常
	 */
	@ApiOperation(value = "上传文章图片", notes = "文章编辑时上传图片")
	@PostMapping("space/upload/chapter")
	@OpLog(action = "上传章节图片", resourceType = "chapter_image", recordParams = false)
	public Result uploadArticle(@ApiParam(value = "图片文件", required = true) @RequestParam("file") MultipartFile file) throws IOException {
		Long id = Long.parseLong(this.request.getParameter("id"));
		String type = ObjectUtils.string(file.getContentType()).split("/")[0];
		Map<String, Object> res = new HashMap<>();
		if (MIMETypeEnum.IMAGE.getValue().equals(type)) { // 图片作格式等特殊处理
			// 默认创建5种尺寸：150x150、300x300、1024x1024、1536x1536，其中Full（默认尺寸）超出2048压缩为2048。
			List<Thumbnail> thumbnails = this.kcmsService.getSrcset();
			// 保留中大尺寸缩略图适配移动端，不允许用户设置 {"type": "mediumLarge", "width": 768, "height": 768},
			thumbnails.add(new Thumbnail(ThumbTypeEnum.MEDIUM_LARGE.getValue(), 768, 768, null, null));

			// 调用文件存储服务
			List<Thumbnail> thumbnailList = this.store.storePicWithThumbnails(this.request, this.response, file, thumbnails);

			Thumbnail picture = thumbnailList.get(0);
			String path = picture.getPath();
			String url = this.store.getFileUrl(path, null);

			PubPicture postPicture = new PubPicture();
			postPicture.setPath(path);
			postPicture.setHeight(picture.getHeight());
			postPicture.setWidth(picture.getWidth());

			postPicture.setSrcset(thumbnailList);

			// 创建附件发布内容
			KPubs attachment = new KPubs();
			attachment.setPubType(PubTypeEnum.ATTACHMENT.getName());
			attachment.setParentId(id);
			attachment.setPubMimeType(type);
			attachment.setPubStatus(PubStatusEnum.INHERIT.toString());
			attachment.setPubTitle(file.getName());
			attachment.setComId(this.getTenantId()); // 租户隔离
			attachment.setDomainId(this.getDomainId()); // 域隔离

			Attachment attach = new Attachment();
			// attach.setAttachFileAlt(""); // @todo 前端需要传递alt参数
			attach.setAttachMetadata(this.resJson.toJson(postPicture, false)); // @todo 图片元数据, 缩略图元数据
			attach.setAttachPath(path);
			// 保存图片信息到发布内容元信息,先不考虑图片元数据的处理，渲染格式默认存储在发布内容内容中，图片元数据等在媒体库中维护，有跨平台渲染优化需求时，做系统级图片渲染优化处理（创建多尺寸图片或者运行时css缩放）。
			this.kcmsService.savePubAttach(attach, attachment);

			res.put("path", path);
			res.put("url", url);
		}
		else {
			FileInfo fileInfo = this.store.storeFile(this.request, this.response, file);
			res.put("path", fileInfo.getPath());
			res.put("url", fileInfo.getUrl());
		}

		return Result.ok(res);
	}

}
