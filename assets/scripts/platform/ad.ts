/**
 * 激励广告平台适配层与单局额度池管理（策划案 13.2）。
 *
 * - 业务层与视图层只调用本模块接口，不直接接触微信 `wx` / 抖音 `tt` / TapTap `tap` SDK。
 * - 未配置后端时关闭所有广告入口，模拟后端仅供测试显式注入。
 */

import { AD_QUOTA_PER_RUN, PROP_AD_LIMIT } from '../core/levels';

export type AdPlacement = 'prop' | 'revive' | 'double';

export interface AdShowResult {
  completed: boolean;
  /** 是否为未接 SDK 的本地模拟发放。 */
  mock: boolean;
  reason?: 'cancelled' | 'unavailable';
}

// TapTap 视频需等待 onClose，不能接入当前同步扣额度流程。未配置的广告位不请求广告。
export interface TapRewardedPort {
  readonly adUnitIds: Partial<Record<AdPlacement, string>>;
  show(adUnitId: string): Promise<{ isEnded: boolean }>;
}

export async function requestTapRewarded(
  placement: AdPlacement, port?: TapRewardedPort,
): Promise<AdShowResult> {
  const unavailable: AdShowResult = { completed: false, mock: false, reason: 'unavailable' };
  const id = port?.adUnitIds[placement]?.trim();
  if (!port || !id) return unavailable;
  try {
    const result = await port.show(id);
    return result?.isEnded === true
      ? { completed: true, mock: false }
      : { completed: false, mock: false, reason: 'cancelled' };
  } catch {
    return unavailable;
  }
}

export interface AdBackend {
  readonly isMock: boolean;
  showRewarded(placement: AdPlacement): AdShowResult;
}

/** 本地测试后端，直接完成并标注 mock=true。 */
export const MOCK_AD_BACKEND: AdBackend = {
  isMock: true,
  showRewarded(_placement: AdPlacement): AdShowResult {
    return { completed: true, mock: true };
  },
};

const DISABLED_AD_BACKEND: AdBackend = {
  isMock: false,
  showRewarded: () => ({ completed: false, mock: false, reason: 'unavailable' }),
};

let backend: AdBackend = DISABLED_AD_BACKEND;

export function setAdBackend(next: AdBackend | null): void {
  backend = next ?? DISABLED_AD_BACKEND;
}

export function rewardedAdsEnabled(): boolean {
  return backend !== DISABLED_AD_BACKEND;
}

export function getAdBackend(): AdBackend {
  return backend;
}

/**
 * 单局广告额度池（策划案 13.2 / v2.1 P0-9）：
 * - 单局共享总上限 3 次（复活 1 + 道具 2 + 双倍 1 共享）
 * - 道具广告子上限 2 次
 */
export class RunAdQuota {
  private totalUsed = 0;
  private propUsed = 0;
  private reviveUsed = 0;
  private doubleUsed = 0;

  reset(): void {
    this.totalUsed = 0;
    this.propUsed = 0;
    this.reviveUsed = 0;
    this.doubleUsed = 0;
  }

  remainingTotal(): number {
    if (!rewardedAdsEnabled()) return 0;
    return Math.max(0, AD_QUOTA_PER_RUN - this.totalUsed);
  }

  remainingFor(placement: AdPlacement): number {
    const totalLeft = this.remainingTotal();
    if (totalLeft <= 0) return 0;
    if (placement === 'prop') return Math.min(totalLeft, Math.max(0, PROP_AD_LIMIT - this.propUsed));
    if (placement === 'revive') return Math.min(totalLeft, Math.max(0, 1 - this.reviveUsed));
    return Math.min(totalLeft, Math.max(0, 1 - this.doubleUsed));
  }

  canUse(placement: AdPlacement): boolean {
    return this.remainingFor(placement) > 0;
  }

  /** 请求播放激励广告；若额度不足直接拒绝，不触发 SDK。 */
  consume(placement: AdPlacement): { ok: boolean; mock: boolean; reason?: 'quota_exceeded' | 'cancelled' | 'unavailable' } {
    if (!rewardedAdsEnabled()) return { ok: false, mock: false, reason: 'unavailable' };
    if (!this.canUse(placement)) {
      return { ok: false, mock: backend.isMock, reason: 'quota_exceeded' };
    }
    const res = backend.showRewarded(placement);
    if (!res.completed) {
      return { ok: false, mock: res.mock, reason: res.reason ?? 'cancelled' };
    }
    this.totalUsed += 1;
    if (placement === 'prop') this.propUsed += 1;
    else if (placement === 'revive') this.reviveUsed += 1;
    else this.doubleUsed += 1;
    return { ok: true, mock: res.mock };
  }
}
