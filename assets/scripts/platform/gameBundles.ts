import { assetManager, type AssetManager } from 'cc';

// 音效和图集共享 workshop，首个请求尚未返回时也只下载一次。失败后允许重新加载。
const bundles = new Map<string, Promise<AssetManager.Bundle>>();
export function loadGameBundle(name: string): Promise<AssetManager.Bundle> {
  const existing = bundles.get(name);
  if (existing) return existing;
  const request = new Promise<AssetManager.Bundle>((resolve, reject) => {
    assetManager.loadBundle(name, (error, bundle) => {
      if (error) reject(error);
      else resolve(bundle);
    });
  }).catch(error => {
    bundles.delete(name);
    throw error;
  });
  bundles.set(name, request);
  return request;
}
