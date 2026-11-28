import { useEffect, useState } from 'react';
import { fetchCmsCommentEnabled } from '@/pages/book/detail/service';

/** 全站评论开关（wo_options wldos_cms_comment_enabled），默认 true 与现网一致 */

let resolved = false;
let cachedEnabled = true;
let inflight = null;

function parseEnabled(raw) {
  if (raw === false || raw === 'false' || raw === '0' || raw === 0) {
    return false;
  }
  if (raw === true || raw === 'true' || raw === '1' || raw === 1) {
    return true;
  }
  return true;
}

export function ensureCmsCommentEnabled() {
  if (resolved) {
    return Promise.resolve(cachedEnabled);
  }
  if (!inflight) {
    inflight = fetchCmsCommentEnabled()
      .then((res) => {
        cachedEnabled = parseEnabled(res?.data);
        resolved = true;
        return cachedEnabled;
      })
      .catch(() => {
        resolved = true;
        cachedEnabled = true;
        return cachedEnabled;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** 登出/切域后若需重拉可调用 */
export function resetCmsCommentEnabledCache() {
  resolved = false;
  cachedEnabled = true;
  inflight = null;
}

export default function useCmsCommentEnabled() {
  const [enabled, setEnabled] = useState(cachedEnabled);

  useEffect(() => {
    let cancelled = false;
    ensureCmsCommentEnabled().then((value) => {
      if (!cancelled) {
        setEnabled(value);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return enabled;
}