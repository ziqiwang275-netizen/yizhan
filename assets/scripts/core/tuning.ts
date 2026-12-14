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
    "targetScore": 8700,
    "clearRate": 0.73
  },
  "3": {
    "targetScore": 15600,
    "clearRate": 0.59
  },
  "4": {
    "targetScore": 20600,
    "clearRate": 0.52
  },
  "5": {
    "targetScore": 22900,
    "clearRate": 0.53
  },
  "6": {
    "targetScore": 26500,
    "clearRate": 0.46
  },
  "7": {
    "targetScore": 30500,
    "clearRate": 0.31
  },
  "8": {
    "targetScore": 36200,
    "clearRate": 0.26
  },
  "9": {
    "targetScore": 37900,
    "clearRate": 0.25
  },
  "10": {
    "targetScore": 36600,
    "clearRate": 0.25
  },
  "11": {
    "targetScore": 40000,
    "clearRate": 0.32
  },
  "12": {
    "targetScore": 40800,
    "clearRate": 0.3
  },
  "13": {
    "targetScore": 41800,
    "clearRate": 0.29
  },
  "14": {
    "targetScore": 42300,
    "clearRate": 0.25
  },
  "15": {
    "targetScore": 53200,
    "clearRate": 0.25
  },
  "16": {
    "targetScore": 41100,
    "clearRate": 0.25
  },
  "17": {
    "targetScore": 46500,
    "clearRate": 0.25
  },
  "18": {
    "targetScore": 46700,
    "clearRate": 0.25
  },
  "19": {
    "targetScore": 44000,
    "clearRate": 0.25
  },
  "20": {
    "targetScore": 49200,
    "clearRate": 0.25
  },
  "21": {
    "targetScore": 49100,
    "clearRate": 0.25
  },
  "22": {
    "targetScore": 46300,
    "clearRate": 0.25
  },
  "23": {
    "targetScore": 54300,
    "clearRate": 0.25
  },
  "24": {
    "targetScore": 54500,
    "clearRate": 0.25
  },
  "25": {
    "targetScore": 58900,
    "clearRate": 0.25
  },
  "26": {
    "targetScore": 48500,
    "clearRate": 0.25
  },
  "27": {
    "targetScore": 48600,
    "clearRate": 0.25
  },
  "28": {
    "targetScore": 46300,
    "clearRate": 0.25
  },
  "29": {
    "targetScore": 50500,
    "clearRate": 0.25
  },
  "30": {
    "targetScore": 51200,
    "clearRate": 0.25
  },
  "31": {
    "targetScore": 51300,
    "clearRate": 0.25
  },
  "32": {
    "targetScore": 53600,
    "clearRate": 0.25
  },
  "33": {
    "targetScore": 56400,
    "clearRate": 0.25
  },
  "34": {
    "targetScore": 53700,
    "clearRate": 0.25
  },
  "35": {
    "targetScore": 65600,
    "clearRate": 0.25
  },
  "36": {
    "targetScore": 59100,
    "clearRate": 0.25
  },
  "37": {
    "targetScore": 56200,
    "clearRate": 0.25
  },
  "38": {
    "targetScore": 58900,
    "clearRate": 0.25
  },
  "39": {
    "targetScore": 63500,
    "clearRate": 0.25
  },
  "40": {
    "targetScore": 61700,
    "clearRate": 0.25
  },
  "41": {
    "targetScore": 62300,
    "clearRate": 0.24
  },
  "42": {
    "targetScore": 60800,
    "clearRate": 0.24
  },
  "43": {
    "targetScore": 56800,
    "clearRate": 0.24
  },
  "44": {
    "targetScore": 58700,
    "clearRate": 0.24
  },
  "45": {
    "targetScore": 71200,
    "clearRate": 0.24
  },
  "46": {
    "targetScore": 58900,
    "clearRate": 0.23
  },
  "47": {
    "targetScore": 64100,
    "clearRate": 0.19
  },
  "48": {
    "targetScore": 66200,
    "clearRate": 0.17
  },
  "49": {
    "targetScore": 64900,
    "clearRate": 0.18
  },
  "50": {
    "targetScore": 65700,
    "clearRate": 0.21
  },
  "51": {
    "targetScore": 88700,
    "clearRate": 0.1
  },
  "52": {
    "targetScore": 83500,
    "clearRate": 0.11
  },
  "53": {
    "targetScore": 87300,
    "clearRate": 0.08
  },
  "54": {
    "targetScore": 88900,
    "clearRate": 0.07
  },
  "55": {
    "targetScore": 103100,
    "clearRate": 0.06
  },
  "56": {
    "targetScore": 85300,
    "clearRate": 0.05
  },
  "57": {
    "targetScore": 86600,
    "clearRate": 0.05
  },
  "58": {
    "targetScore": 84900,
    "clearRate": 0.05
  },
  "59": {
    "targetScore": 87200,
    "clearRate": 0.05
  },
  "60": {
    "targetScore": 91400,
    "clearRate": 0.05
  },
  "61": {
    "targetScore": 89000,
    "clearRate": 0.05
  },
  "62": {
    "targetScore": 89000,
    "clearRate": 0.05
  },
  "63": {
    "targetScore": 98600,
    "clearRate": 0.05
  },
  "64": {
    "targetScore": 94500,
    "clearRate": 0.05
  },
  "65": {
    "targetScore": 109200,
    "clearRate": 0.05
  },
  "66": {
    "targetScore": 100900,
    "clearRate": 0.05
  },
  "67": {
    "targetScore": 96700,
    "clearRate": 0.05
  },
  "68": {
    "targetScore": 99600,
    "clearRate": 0.05
  },
  "69": {
    "targetScore": 101900,
    "clearRate": 0.05
  },
  "70": {
    "targetScore": 101600,
    "clearRate": 0.05
  },
  "71": {
    "targetScore": 110300,
    "clearRate": 0.05
  },
  "72": {
    "targetScore": 105800,
    "clearRate": 0.05
  },
  "73": {
    "targetScore": 113400,
    "clearRate": 0.05
  },
  "74": {
    "targetScore": 111800,
    "clearRate": 0.05
  },
  "75": {
    "targetScore": 121000,
    "clearRate": 0.05
  },
  "76": {
    "targetScore": 113800,
    "clearRate": 0.05
  },
  "77": {
    "targetScore": 113300,
    "clearRate": 0.05
  },
  "78": {
    "targetScore": 109400,
    "clearRate": 0.05
  },
  "79": {
    "targetScore": 119700,
    "clearRate": 0.05
  },
  "80": {
    "targetScore": 118700,
    "clearRate": 0.05
  },
  "81": {
    "targetScore": 119400,
    "clearRate": 0.05
  },
  "82": {
    "targetScore": 124400,
    "clearRate": 0.05
  },
  "83": {
    "targetScore": 123400,
    "clearRate": 0.05
  },
  "84": {
    "targetScore": 121500,
    "clearRate": 0.05
  },
  "85": {
    "targetScore": 139400,
    "clearRate": 0.05
  },
  "86": {
    "targetScore": 124500,
    "clearRate": 0.05
  },
  "87": {
    "targetScore": 127800,
    "clearRate": 0.05
  },
  "88": {
    "targetScore": 131800,
    "clearRate": 0.04
  },
  "89": {
    "targetScore": 130500,
    "clearRate": 0.04
  },
  "90": {
    "targetScore": 130800,
    "clearRate": 0.05
  },
  "91": {
    "targetScore": 133100,
    "clearRate": 0.04
  },
  "92": {
    "targetScore": 130100,
    "clearRate": 0.04
  },
  "93": {
    "targetScore": 130100,
    "clearRate": 0.05
  },
  "94": {
    "targetScore": 131800,
    "clearRate": 0.03
  },
  "95": {
    "targetScore": 158600,
    "clearRate": 0.03
  },
  "96": {
    "targetScore": 140900,
    "clearRate": 0.04
  },
  "97": {
    "targetScore": 135600,
    "clearRate": 0.02
  },
  "98": {
    "targetScore": 133000,
    "clearRate": 0.01
  },
  "99": {
    "targetScore": 141800,
    "clearRate": 0.04
  }
};
