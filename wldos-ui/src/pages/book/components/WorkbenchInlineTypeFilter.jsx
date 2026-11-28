import React, { useCallback, useMemo, useState } from 'react';
import { Button, Checkbox, Popover, Space, Spin } from 'antd';
import { FilterOutlined } from '@ant-design/icons';
import { fetchEnumPubType } from '@/services/enum';
import { fetchWorkbenchPubTypesInUse } from '@/pages/book/service';
import styles from '../style.less';

const WorkbenchInlineTypeFilter = ({ value, onApply, onPopoverOpenChange }) => {
  const applied = Array.isArray(value) ? value : [];
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState([]);

  const loadOptions = useCallback(async (appliedTypes) => {
    setLoading(true);
    try {
      const res = await fetchWorkbenchPubTypesInUse();
      const used = res?.code === 200 && Array.isArray(res?.data)
        ? res.data.map((item) => ({ label: item.label, value: item.value }))
        : [];
      const valueSet = new Set(used.map((o) => o.value));
      const orphans = (appliedTypes || []).filter((v) => v && !valueSet.has(v));
      if (orphans.length) {
        const enumRes = await fetchEnumPubType();
        const labelMap = {};
        if (enumRes?.code === 200 && Array.isArray(enumRes?.data)) {
          enumRes.data.forEach((item) => {
            labelMap[item.value] = item.label;
          });
        }
        orphans.forEach((v) => {
          used.push({ label: labelMap[v] || v, value: v });
        });
      }
      setOptions(used);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenChange = (next) => {
    setOpen(next);
    if (next) {
      setDraft(applied);
      loadOptions(applied);
    }
    if (onPopoverOpenChange) {
      onPopoverOpenChange(next);
    }
  };

  const visibleOptions = useMemo(() => options, [options]);

  const confirm = () => {
    onApply(draft);
    setOpen(false);
    if (onPopoverOpenChange) {
      onPopoverOpenChange(false);
    }
  };

  const reset = () => {
    setDraft([]);
    onApply([]);
    setOpen(false);
    if (onPopoverOpenChange) {
      onPopoverOpenChange(false);
    }
  };

  const content = (
    <div className={styles.typeFilterPanel}>
      <div className={styles.typeFilterHint}>未选则全部类型混排；多选时只列所选类型。搜索时与关键字同时生效。</div>
      <Spin spinning={loading}>
        <div className={styles.typeFilterOptions}>
          {!loading && visibleOptions.length === 0 ? (
            <div className={styles.typeFilterHint}>暂无作品类型，创建作品后在此收窄。</div>
          ) : (
            <Checkbox.Group
              value={draft}
              onChange={(next) => setDraft(next)}
            >
              <Space direction="vertical" size={4}>
                {visibleOptions.map((opt) => (
                  <Checkbox key={opt.value} value={opt.value}>
                    {opt.label}
                  </Checkbox>
                ))}
              </Space>
            </Checkbox.Group>
          )}
        </div>
      </Spin>
      <div className={styles.typeFilterActions}>
        <Button size="small" type="link" onClick={reset}>
          重置
        </Button>
        <Button size="small" type="primary" onClick={confirm} disabled={loading}>
          确定
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      open={open}
      onOpenChange={handleOpenChange}
      content={content}
      overlayClassName={styles.typeFilterPopover}
    >
      <Button
        size="small"
        type={applied.length ? 'primary' : 'default'}
        icon={<FilterOutlined />}
        className={styles.topIconBtn}
        aria-label="收窄类型"
        title="收窄显示的类型"
      />
    </Popover>
  );
};

export default WorkbenchInlineTypeFilter;