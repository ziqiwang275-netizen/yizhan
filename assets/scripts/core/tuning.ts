/**
 * 关卡目标分与通关率（由 tools/calibrate.mjs 自动生成，请勿手改）。
 *
 * 校准口径：
 * - targetScore = 熟练 bot 均分 ÷ 1.2，取整到 100
 * - clearRate   = 按混合人群（新手 40% / 普通 35% / 熟练 20% / 高手 5%）估算
 */

export interface LevelTuning {
  targetScore: number;
  clearRate: number;
}

export const TUNING: Record<number, LevelTuning> = {
  "1": {
    "targetScore": 200,
    "clearRate": 1
  },
  "2": {
    "targetScore": 7800,
    "clearRate": 0.68
  },
  "3": {
    "targetScore": 13100,
    "clearRate": 0.6
  },
  "4": {
    "targetScore": 14900,
    "clearRate": 0.54
  },
  "5": {
    "targetScore": 19300,
    "clearRate": 0.52
  },
  "6": {
    "targetScore": 21300,
    "clearRate": 0.44
  },
  "7": {
    "targetScore": 25500,
    "clearRate": 0.27
  },
  "8": {
    "targetScore": 25100,
    "clearRate": 0.25
  },
  "9": {
    "targetScore": 29800,
    "clearRate": 0.25
  },
  "10": {
    "targetScore": 30200,
    "clearRate": 0.25
  },
  "11": {
    "targetScore": 33100,
    "clearRate": 0.29
  },
  "12": {
    "targetScore": 34700,
    "clearRate": 0.26
  },
  "13": {
    "targetScore": 35700,
    "clearRate": 0.25
  },
  "14": {
    "targetScore": 37900,
    "clearRate": 0.25
  },
  "15": {
    "targetScore": 39100,
    "clearRate": 0.25
  },
  "16": {
    "targetScore": 37500,
    "clearRate": 0.25
  },
  "17": {
    "targetScore": 41900,
    "clearRate": 0.25
  },
  "18": {
    "targetScore": 42200,
    "clearRate": 0.25
  },
  "19": {
    "targetScore": 42000,
    "clearRate": 0.25
  },
  "20": {
    "targetScore": 46600,
    "clearRate": 0.25
  },
  "21": {
    "targetScore": 47600,
    "clearRate": 0.25
  },
  "22": {
    "targetScore": 44900,
    "clearRate": 0.25
  },
  "23": {
    "targetScore": 48900,
    "clearRate": 0.25
  },
  "24": {
    "targetScore": 52400,
    "clearRate": 0.25
  },
  "25": {
    "targetScore": 50000,
    "clearRate": 0.25
  },
  "26": {
    "targetScore": 47900,
    "clearRate": 0.25
  },
  "27": {
    "targetScore": 47400,
    "clearRate": 0.25
  },
  "28": {
    "targetScore": 45000,
    "clearRate": 0.24
  },
  "29": {
    "targetScore": 52700,
    "clearRate": 0.23
  },
  "30": {
    "targetScore": 52100,
    "clearRate": 0.21
  },
  "31": {
    "targetScore": 48900,
    "clearRate": 0.2
  },
  "32": {
    "targetScore": 72400,
    "clearRate": 0.17
  },
  "33": {
    "targetScore": 76900,
    "clearRate": 0.08
  },
  "34": {
    "targetScore": 78100,
    "clearRate": 0.07
  },
  "35": {
    "targetScore": 80700,
    "clearRate": 0.05
  },
  "36": {
    "targetScore": 82400,
    "clearRate": 0.05
  },
  "37": {
    "targetScore": 80200,
    "clearRate": 0.05
  },
  "38": {
    "targetScore": 88000,
    "clearRate": 0.05
  },
  "39": {
    "targetScore": 91100,
    "clearRate": 0.05
  },
  "40": {
    "targetScore": 89000,
    "clearRate": 0.05
  },
  "41": {
    "targetScore": 92400,
    "clearRate": 0.05
  },
  "42": {
    "targetScore": 87100,
    "clearRate": 0.05
  },
  "43": {
    "targetScore": 89100,
    "clearRate": 0.05
  },
  "44": {
    "targetScore": 91500,
    "clearRate": 0.05
  },
  "45": {
    "targetScore": 93700,
    "clearRate": 0.05
  },
  "46": {
    "targetScore": 92000,
    "clearRate": 0.05
  },
  "47": {
    "targetScore": 94100,
    "clearRate": 0.05
  },
  "48": {
    "targetScore": 101900,
    "clearRate": 0.05
  },
  "49": {
    "targetScore": 99500,
    "clearRate": 0.05
  },
  "50": {
    "targetScore": 101600,
    "clearRate": 0.05
  },
  "51": {
    "targetScore": 105100,
    "clearRate": 0.05
  },
  "52": {
    "targetScore": 103000,
    "clearRate": 0.04
  },
  "53": {
    "targetScore": 108100,
    "clearRate": 0.04
  },
  "54": {
    "targetScore": 111700,
    "clearRate": 0.04
  },
  "55": {
    "targetScore": 108800,
    "clearRate": 0.04
  },
  "56": {
    "targetScore": 98500,
    "clearRate": 0.03
  },
  "57": {
    "targetScore": 99900,
    "clearRate": 0.02
  },
  "58": {
    "targetScore": 97500,
    "clearRate": 0.02
  },
  "59": {
    "targetScore": 91000,
    "clearRate": 0.01
  },
  "60": {
    "targetScore": 94800,
    "clearRate": 0.01
  }
};
