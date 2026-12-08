import { PlusOutlined, HomeOutlined, ContactsOutlined, ClusterOutlined } from '@ant-design/icons';
import { Avatar, Card, Col, Divider, Input, Row, Space, Tag } from 'antd';
import React, { Component, useState, useRef } from 'react';
import { GridContent } from '@ant-design/pro-layout';
import { Link, connect } from 'umi';
import styles from './Center.less';
import { saveTags } from '@/pages/account/center/service';
import { queryAccountCenterTabDefs } from '@/services/user';
import {
  AccountLoginLogsPanel,
  AccountOpLogsPanel,
  AccountPermissionsPanel,
  AccountShortcutsPanel,
  resolveTabTitle,
} from '@/pages/account/center/components/AccountCenterPanels';

/** OEM / 纯系统管理：无 CMS 门户页签时的默认账户中心 */
const DEFAULT_TAB_DEFS = [
  { key: 'permission', type: 'permission', title: '我的权限' },
  { key: 'shortcuts', type: 'shortcuts', title: '我的常用' },
  { key: 'login_log', type: 'login_log', title: '我的登录日志' },
  { key: 'op_log', type: 'op_log', title: '我的操作记录' },
];

const TagList = ({ tags }) => {
  const ref = useRef(null);
  const [newTags, setNewTags] = useState([]);
  const [inputVisible, setInputVisible] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const showInput = () => {
    setInputVisible(true);

    if (ref.current) {
      // eslint-disable-next-line no-unused-expressions
      ref.current?.focus();
    }
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value.slice(0, 8));
  };

  const delTag = async (key) => {
    let tempsTags = [];

    const newTag = newTags.filter((tag) => tag.key !== key);
    const oldTag = tags.filter((tag) => tag.key !== key);

    if (newTag.length > 0) {
      setNewTags(newTag);
      tempsTags = [...tags, ...newTag];
    } else {
      tempsTags = [...oldTag, ...newTags];
    }

    await saveTags(tempsTags);
  };

  const handleInputConfirm = async () => {
    const tempsTags = [...tags, ...newTags];

    if (inputValue && tempsTags.filter((tag) => tag.label === inputValue).length === 0) {
      const newTag = {
        key: `tag-${tempsTags.length}`,
        label: inputValue,
      };
      tempsTags.push(newTag);

      await saveTags(tempsTags);

      setNewTags([...newTags, newTag]);
    }

    setInputVisible(false);
    setInputValue('');
  };

  return (
    <div className={styles.tags}>
      <div className={styles.tagsTitle}>标签</div>
      {(tags || []).concat(newTags).map((item) => (
        <Tag closable onClose={() => delTag(item.key)} key={item.key}>
          {item.label}
        </Tag>
      ))}
      {inputVisible && (
        <Input
          ref={ref}
          type="text"
          size="small"
          style={{
            width: 78,
          }}
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputConfirm}
          onPressEnter={handleInputConfirm}
        />
      )}
      {!inputVisible && (
        <Tag
          onClick={showInput}
          style={{
            borderStyle: 'dashed',
          }}
        >
          <PlusOutlined />
        </Tag>
      )}
    </div>
  );
};

const CATEGORY_TAG_COLOR = {
  membership: 'blue',
  identity: 'gold',
  subject: 'purple',
  org: 'cyan',
};

class Center extends Component {
  state = {
    tabKey: 'permission',
    tabDefs: DEFAULT_TAB_DEFS,
    operationTabList: DEFAULT_TAB_DEFS.map((d) => ({
      key: d.key,
      tab: <span>{resolveTabTitle(d)}</span>,
    })),
  };

  componentDidMount() {
    const { dispatch } = this.props;
    dispatch({
      type: 'account/fetchCurrent',
    });
    this.loadAccountCenterTabs();
    dispatch({ type: 'user/fetchCurrent' });
  }

  loadAccountCenterTabs = async () => {
    let defs = DEFAULT_TAB_DEFS;
    try {
      const res = await queryAccountCenterTabDefs();
      const raw = res?.data?.data ?? res?.data;
      if (Array.isArray(raw) && raw.length > 0) {
        defs = raw.filter((d) => !['info', 'book', 'applications', 'projects'].includes(d.type || d.key));
        if (defs.length === 0) {
          defs = DEFAULT_TAB_DEFS;
        }
      }
    } catch (e) {
      defs = DEFAULT_TAB_DEFS;
    }
    const operationTabList = defs.map((d) => ({
      key: d.key,
      tab: <span>{resolveTabTitle(d)}</span>,
    }));
    this.setState((prev) => {
      const keepKey = defs.some((d) => d.key === prev.tabKey);
      return {
        tabDefs: defs,
        operationTabList,
        tabKey: keepKey ? prev.tabKey : defs[0]?.key || 'permission',
      };
    });
  };

  onTabChange = (key) => {
    this.setState({
      tabKey: key,
    });
  };

  renderChildrenByTabKey = (tabKey, u) => {
    const { tabDefs } = this.state;
    const def = tabDefs.find((t) => t.key === tabKey);
    const type = def?.type || tabKey;

    if (type === 'permission') {
      return <AccountPermissionsPanel userId={u.id} />;
    }

    if (type === 'shortcuts') {
      return <AccountShortcutsPanel userId={u.id} />;
    }

    if (type === 'login_log') {
      return <AccountLoginLogsPanel />;
    }

    if (type === 'op_log') {
      return <AccountOpLogsPanel />;
    }

    return null;
  };

  renderUserInfo = (currentUser) => (
    <div className={styles.detail}>
      <p>
        <ContactsOutlined
          style={{
            marginRight: 8,
          }}
        />
        {currentUser.title}
      </p>
      <p>
        <ClusterOutlined
          style={{
            marginRight: 8,
          }}
        />
        {currentUser.company}
      </p>
      <p>
        <HomeOutlined
          style={{
            marginRight: 8,
          }}
        />
        {(currentUser.geographic || { province: { label: '' } }).province.label}
        {(currentUser.geographic || { city: { label: '' } }).city.label}
      </p>
    </div>
  );

  render() {
    const { tabKey, operationTabList } = this.state;
    const { currentUser = {}, currentUserLoading } = this.props;
    if (!currentUser.id) return '';

    const dataLoading = currentUserLoading || !(currentUser && Object.keys(currentUser).length);
    return (
      <GridContent>
        <Row gutter={24}>
          <Col lg={7} md={24}>
            <Card
              bordered={false}
              style={{
                marginBottom: 24,
              }}
              loading={dataLoading}
            >
              {!dataLoading && (
                <div>
                  <div className={styles.avatarHolder}>
                    <img alt="" src={currentUser.avatar} />
                    <div className={styles.name}>{currentUser.nickname}</div>
                    <div>{currentUser.remark}</div>
                  </div>
                  {this.renderUserInfo(currentUser)}
                  <Divider dashed />
                  <TagList tags={currentUser.tags || []} />
                  <Divider
                    style={{
                      marginTop: 16,
                    }}
                    dashed
                  />
                  <div className={styles.team}>
                    <div className={styles.teamTitle}>类别</div>
                    {(currentUser.categoryTags || []).length > 0 ? (
                      <Space wrap size={[8, 8]}>
                        {currentUser.categoryTags.map((item) => (
                          <Tag
                            key={`${item.kind}-${item.code || item.label}`}
                            color={CATEGORY_TAG_COLOR[item.kind] || 'default'}
                          >
                            {item.label}
                          </Tag>
                        ))}
                      </Space>
                    ) : (
                      <Row gutter={36}>
                        {currentUser.group &&
                          currentUser.group.map((item) => (
                            <Col key={item.id} lg={24} xl={12}>
                              <Link to="#">
                                <Avatar size="small" src={item.orgLogo} />
                                {item.orgName}
                              </Link>
                            </Col>
                          ))}
                      </Row>
                    )}
                  </div>
                </div>
              )}
            </Card>
          </Col>
          <Col lg={17} md={24}>
            <Card
              className={styles.tabsCard}
              bordered={false}
              tabList={operationTabList}
              activeTabKey={tabKey}
              onTabChange={this.onTabChange}
            >
              {this.renderChildrenByTabKey(tabKey, currentUser)}
            </Card>
          </Col>
        </Row>
      </GridContent>
    );
  }
}

export default connect(({ loading, account }) => ({
  currentUser: account.currentUser,
  currentUserLoading: loading.effects['account/fetchCurrent'],
}))(Center);