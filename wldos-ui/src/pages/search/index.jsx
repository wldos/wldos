import React, { useEffect, useMemo, useState } from 'react';
import ProList from '@ant-design/pro-list';
import { PageContainer } from '@ant-design/pro-layout';
import { Link, connect } from 'umi';
import { Space, Switch, Typography } from 'antd';
import { search } from '@/pages/search/service';
import { typeUrl } from '@/utils/utils';

const readStoredWd = () => {
  try {
    const raw = sessionStorage.getItem('wo_search');
    if (!raw) return '';
    const parsed = JSON.parse(raw);
    return String(parsed?.wd ?? parsed?.keyword ?? '').trim();
  } catch (e) {
    return '';
  }
};

const readStoredInternal = () => {
  try {
    const raw = sessionStorage.getItem('wo_search');
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.includeInternal === true;
  } catch (e) {
    return false;
  }
};

const Search = (props) => {
  const { loading, currentUser, ...restProps } = props;
  const navWd = String(restProps?.location?.state?.wd ?? '').trim();
  const loggedIn = Boolean(currentUser?.id);
  const [searchWd, setSearchWd] = useState(() => navWd || readStoredWd());
  const [includeInternal, setIncludeInternal] = useState(() => readStoredInternal());
  const [semanticRows, setSemanticRows] = useState([]);

  useEffect(() => {
    if (navWd) {
      setSearchWd(navWd);
      sessionStorage.setItem(
        'wo_search',
        JSON.stringify({ wd: navWd, includeInternal: loggedIn ? includeInternal : false }),
      );
    }
  }, [navWd, includeInternal, loggedIn]);

  useEffect(() => {
    if (!loggedIn && includeInternal) {
      setIncludeInternal(false);
    }
  }, [loggedIn, includeInternal]);

  const listParams = useMemo(
    () => ({
      scope: loggedIn && includeInternal ? 'internal' : 'public',
    }),
    [includeInternal, loggedIn],
  );

  return (
    <PageContainer
      title={false}
      header={{
        breadcrumb: {
          routes: [
            { path: '/', breadcrumbName: '首页' },
            {
              path: '',
              breadcrumbName: searchWd
                ? `关键字 "${searchWd}" 的搜索结果`
                : '输入关键字查询',
            },
          ],
        },
      }}
    >
      <ProList
        key={`${searchWd || '__empty__'}_${listParams.scope}`}
        search={{}}
        rowKey="id"
        headerTitle="查询结果"
        loading={loading}
        params={listParams}
        manualRequest={false}
        form={{ initialValues: { wd: searchWd } }}
        request={async (params, sorter, filter) => {
          const wc = String(params?.wd ?? params?.keyword ?? '').trim();
          if (wc) {
            sessionStorage.setItem(
              'wo_search',
              JSON.stringify({
                wd: wc,
                includeInternal: loggedIn && (params?.scope === 'internal' || includeInternal),
              }),
            );
            setSearchWd(wc);
          }
          const res = await search({
            wd: wc,
            scope: params?.scope,
            ...params,
            sorter,
            filter,
          });
          const rows = res?.data?.rows || [];
          const keywords = rows.filter((row) => row?.matchChannel !== 'VECTOR');
          const semantic = rows.filter((row) => row?.matchChannel === 'VECTOR');
          setSemanticRows(semantic);
          return {
            total: res?.data?.total || 0,
            data: keywords,
            success: true,
          };
        }}
        pagination={{ pageSize: 15, showSizeChanger: true, pageSizeOptions: ['10', '15', '20', '30'] }}
        metas={{
          title: {
            dataIndex: 'pubTitle',
            title: '标题',
            search: false,
            render: (dom, entity) => (
              <Link to={typeUrl(entity)} target="_blank" rel="noopener noreferrer">
                {dom}
              </Link>
            ),
          },
          wd: {
            title: '关键字',
            valueType: 'input',
          },
        }}
      />
      {semanticRows.length > 0 ? (
        <div style={{ marginTop: 24 }}>
          <Typography.Title level={5} type="secondary">
            语义补充
          </Typography.Title>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {semanticRows.map((item) => (
              <li key={`semantic-${item.id}`} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                <Typography.Text type="secondary" style={{ marginRight: 8 }}>
                  语义相关
                </Typography.Text>
                <Link to={typeUrl(item)} target="_blank" rel="noopener noreferrer">
                  {item.pubTitle}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </PageContainer>
  );
};

export default connect(({ user }) => ({ currentUser: user.currentUser || {} }))(Search);
