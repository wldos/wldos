import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Spin } from 'antd';
import { fetchEnumPubType } from '@/services/enum';
import { queryBook, reorderWorks, shiftWork } from '@/pages/book/service';
import WorkbenchSortableList from '@/pages/book/components/WorkbenchSortableList';
import WorkbenchListPager from '@/pages/book/components/WorkbenchListPager';
import {
  buildWorkbenchReorderBody,
  persistWorkbenchListReorder,
} from '@/pages/book/components/workbenchListOrder';
import styles from '@/pages/book/style.less';

const DEFAULT_PAGE = { current: 1, pageSize: 30 };
const LIST_BASE = {
  listStyle: 'archive',
  sorter: { displayOrder: 'ascend', id: 'ascend' },
};

async function fetchTypeTotals(typeValues) {
  const entries = await Promise.all(
    typeValues.map(async (pubType) => {
      const res = await queryBook({
        ...LIST_BASE,
        current: 1,
        pageSize: 1,
        filter: JSON.stringify({ pubType: [pubType] }),
      });
      const total = Number(res?.data?.total) || 0;
      return [pubType, total];
    }),
  );
  return entries.filter(([, total]) => total > 0);
}

async function fetchTypePage(pubType, page) {
  const res = await queryBook({
    ...LIST_BASE,
    current: page.current,
    pageSize: page.pageSize,
    filter: JSON.stringify({ pubType: [pubType] }),
  });
  return {
    rows: res?.data?.rows || [],
    total: Number(res?.data?.total) || 0,
  };
}

const WorkbenchGroupedBookList = ({
  currentBook,
  history,
  onMobileBookSelected,
  booksRefreshSignal,
  makeSelectedExtra,
  onReloadBooks,
  typeNarrow = [],
}) => {
  const [loading, setLoading] = useState(true);
  const [typeOptions, setTypeOptions] = useState([]);
  const [activeTypes, setActiveTypes] = useState([]);
  const [groupRows, setGroupRows] = useState({});
  const [groupTotal, setGroupTotal] = useState({});
  const [groupPage, setGroupPage] = useState({});

  useEffect(() => {
    let cancelled = false;
    fetchEnumPubType().then((enumRes) => {
      if (cancelled || enumRes?.code !== 200 || !enumRes?.data?.length) {
        return;
      }
      setTypeOptions(enumRes.data.map((item) => ({ label: item.label, value: item.value })));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!typeOptions.length) {
      return;
    }
    let cancelled = false;
    const loadGroups = async () => {
      setLoading(true);
      try {
        const optionValues = typeOptions.map((o) => o.value);
        const narrow = Array.isArray(typeNarrow) ? typeNarrow.filter(Boolean) : [];
        const typeValues = narrow.length
          ? narrow.filter((v) => optionValues.includes(v))
          : optionValues;
        if (!typeValues.length) {
          setActiveTypes([]);
          setGroupRows({});
          setGroupTotal({});
          setLoading(false);
          return;
        }
        const withTotals = await fetchTypeTotals(typeValues);
        if (cancelled) {
          return;
        }
        const types = withTotals.map(([t]) => t);
        setActiveTypes(types);

        let pagesSnapshot = {};
        setGroupPage((prev) => {
          types.forEach((t) => {
            pagesSnapshot[t] = prev[t] || { ...DEFAULT_PAGE };
          });
          return pagesSnapshot;
        });

        const results = await Promise.all(
          types.map(async (pubType) => {
            const page = pagesSnapshot[pubType] || DEFAULT_PAGE;
            const data = await fetchTypePage(pubType, page);
            return { pubType, rows: data.rows, total: data.total };
          }),
        );
        if (cancelled) {
          return;
        }
        const rowsMap = {};
        const totalMap = {};
        results.forEach(({ pubType, rows, total }) => {
          rowsMap[pubType] = rows;
          totalMap[pubType] = total;
        });
        setGroupRows(rowsMap);
        setGroupTotal(totalMap);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    loadGroups();
    return () => {
      cancelled = true;
    };
  }, [booksRefreshSignal, typeOptions, typeNarrow]);

  const typeLabelMap = useMemo(() => {
    const map = {};
    typeOptions.forEach((o) => {
      map[o.value] = o.label;
    });
    return map;
  }, [typeOptions]);

  const reloadType = useCallback(async (pubType, page) => {
    const data = await fetchTypePage(pubType, page);
    setGroupRows((prev) => ({ ...prev, [pubType]: data.rows }));
    setGroupTotal((prev) => ({ ...prev, [pubType]: data.total }));
  }, []);

  const onGroupPageChange = (pubType) => (current, pageSize) => {
    const prev = groupPage[pubType] || DEFAULT_PAGE;
    const nextSize = pageSize || prev.pageSize;
    const nextPage = {
      current: nextSize !== prev.pageSize ? 1 : current,
      pageSize: nextSize,
    };
    setGroupPage((p) => ({ ...p, [pubType]: nextPage }));
    reloadType(pubType, nextPage);
  };

  const handleReorder = (pubType) => async (orderedIds) => {
    const rows = groupRows[pubType] || [];
    const prevIds = rows.map((b) => String(b.id));
    const nextIds = orderedIds.map((id) => String(id));
    if (prevIds.join(',') === nextIds.join(',')) {
      return;
    }
    const page = groupPage[pubType] || DEFAULT_PAGE;
    const ok = await persistWorkbenchListReorder({
      orderedIds,
      reorderPage: (ids) => reorderWorks(buildWorkbenchReorderBody({
        orderedIds: ids,
        pubTypes: [pubType],
        keyword: '',
      })),
    });
    if (ok) {
      reloadType(pubType, page);
    }
  };

  const makeReload = (pubType) => () => {
    reloadType(pubType, groupPage[pubType] || DEFAULT_PAGE);
    if (onReloadBooks) {
      onReloadBooks();
    }
  };

  const makeShift = (pubType) => async (id, step) => {
    const res = await shiftWork({
      id,
      step,
      pubTypes: [pubType],
    });
    if (res?.code !== 200) {
      return;
    }
    reloadType(pubType, groupPage[pubType] || DEFAULT_PAGE);
  };

  if (loading && !activeTypes.length) {
    return (
      <div className={styles.workbenchGroupedLoading}>
        <Spin size="small" />
      </div>
    );
  }

  if (!activeTypes.length) {
    return <div className={styles.listPagerEmpty}>暂无作品</div>;
  }

  return (
    <div className={styles.workbenchGroupedRoot}>
      {activeTypes.map((pubType) => {
        const rows = groupRows[pubType] || [];
        const total = groupTotal[pubType] || 0;
        const page = groupPage[pubType] || DEFAULT_PAGE;
        const label = typeLabelMap[pubType] || pubType;
        const listScope = {
          pubTypes: [pubType],
          keyword: '',
          rows,
          page,
          total,
          onReload: makeReload(pubType),
          onShift: makeShift(pubType),
        };
        return (
          <section key={pubType} className={styles.workbenchTypeGroup}>
            <div className={styles.workbenchTypeGroupTitle}>
              <span>{label}</span>
              <span className={styles.workbenchTypeGroupCount}>{total}</span>
            </div>
            <WorkbenchSortableList
              items={rows}
              selectedKey={currentBook?.id}
              onReorder={handleReorder(pubType)}
              renderSelectedExtra={
                makeSelectedExtra ? (curBook) => makeSelectedExtra(curBook, listScope) : undefined
              }
              onSelect={(selected) => {
                if (onMobileBookSelected) {
                  onMobileBookSelected(selected);
                }
                if (currentBook?.id !== selected.id) {
                  history.push({ pathname: `/space/book/${selected.id}` });
                }
              }}
            />
            <WorkbenchListPager
              compact
              current={page.current}
              pageSize={page.pageSize}
              total={total}
              onChange={onGroupPageChange(pubType)}
            />
          </section>
        );
      })}
    </div>
  );
};

export default WorkbenchGroupedBookList;