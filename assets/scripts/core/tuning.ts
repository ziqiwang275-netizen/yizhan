/**
 * 关卡目标分与通关率（由 tools/calibrate.mjs 自动生成，请勿手改）。
 *
 * 第一章保留 P03 校准值。P06 按无设施完成局的中位分逐章标定，P08.1 单带和 P08.3 双带压力关单独校准。
 * 通关率为新手 40%、普通 35%、熟练 20%、高手 5% 的独立模拟估计。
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
    "targetScore": 2600,
    "clearRate": 0.98
  },
  "3": {
    "targetScore": 3500,
    "clearRate": 0.96
  },
  "4": {
    "targetScore": 5100,
    "clearRate": 0.9
  },
  "5": {
    "targetScore": 3900,
    "clearRate": 0.95
  },
  "6": {
    "targetScore": 4900,
    "clearRate": 0.92
  },
  "7": {
    "targetScore": 5500,
    "clearRate": 0.9
  },
  "8": {
    "targetScore": 7300,
    "clearRate": 0.86
  },
  "9": {
    "targetScore": 6000,
    "clearRate": 0.88
  },
  "10": {
    "targetScore": 7700,
    "clearRate": 0.81
  },
  "11": {
    "targetScore": 6800,
    "clearRate": 0.91
  },
  "12": {
    "targetScore": 7300,
    "clearRate": 0.9
  },
  "13": {
    "targetScore": 7500,
    "clearRate": 0.89
  },
  "14": {
    "targetScore": 6300,
    "clearRate": 0.91
  },
  "15": {
    "targetScore": 10600,
    "clearRate": 0.81
  },
  "16": {
    "targetScore": 5700,
    "clearRate": 0.93
  },
  "17": {
    "targetScore": 7700,
    "clearRate": 0.88
  },
  "18": {
    "targetScore": 9600,
    "clearRate": 0.77
  },
  "19": {
    "targetScore": 5700,
    "clearRate": 0.93
  },
  "20": {
    "targetScore": 10800,
    "clearRate": 0.75
  },
  "21": {
    "targetScore": 9100,
    "clearRate": 0.85
  },
  "22": {
    "targetScore": 8800,
    "clearRate": 0.84
  },
  "23": {
    "targetScore": 10900,
    "clearRate": 0.77
  },
  "24": {
    "targetScore": 9200,
    "clearRate": 0.86
  },
  "25": {
    "targetScore": 12800,
    "clearRate": 0.77
  },
  "26": {
    "targetScore": 8600,
    "clearRate": 0.86
  },
  "27": {
    "targetScore": 9300,
    "clearRate": 0.82
  },
  "28": {
    "targetScore": 10500,
    "clearRate": 0.79
  },
  "29": {
    "targetScore": 9000,
    "clearRate": 0.84
  },
  "30": {
    "targetScore": 12500,
    "clearRate": 0.7
  },
  "31": {
    "targetScore": 11100,
    "clearRate": 0.78
  },
  "32": {
    "targetScore": 12000,
    "clearRate": 0.75
  },
  "33": {
    "targetScore": 11400,
    "clearRate": 0.75
  },
  "34": {
    "targetScore": 12400,
    "clearRate": 0.75
  },
  "35": {
    "targetScore": 18600,
    "clearRate": 0.66
  },
  "36": {
    "targetScore": 12000,
    "clearRate": 0.73
  },
  "37": {
    "targetScore": 12500,
    "clearRate": 0.73
  },
  "38": {
    "targetScore": 17800,
    "clearRate": 0.63
  },
  "39": {
    "targetScore": 12000,
    "clearRate": 0.74
  },
  "40": {
    "targetScore": 18600,
    "clearRate": 0.62
  },
  "41": {
    "targetScore": 15000,
    "clearRate": 0.7
  },
  "42": {
    "targetScore": 13400,
    "clearRate": 0.72
  },
  "43": {
    "targetScore": 15200,
    "clearRate": 0.67
  },
  "44": {
    "targetScore": 15100,
    "clearRate": 0.67
  },
  "45": {
    "targetScore": 21200,
    "clearRate": 0.58
  },
  "46": {
    "targetScore": 14200,
    "clearRate": 0.71
  },
  "47": {
    "targetScore": 16100,
    "clearRate": 0.66
  },
  "48": {
    "targetScore": 19200,
    "clearRate": 0.57
  },
  "49": {
    "targetScore": 14800,
    "clearRate": 0.67
  },
  "50": {
    "targetScore": 22200,
    "clearRate": 0.54
  },
  "51": {
    "targetScore": 17200,
    "clearRate": 0.59
  },
  "52": {
    "targetScore": 18700,
    "clearRate": 0.57
  },
  "53": {
    "targetScore": 19800,
    "clearRate": 0.58
  },
  "54": {
    "targetScore": 21100,
    "clearRate": 0.57
  },
  "55": {
    "targetScore": 30000,
    "clearRate": 0.54
  },
  "56": {
    "targetScore": 16000,
    "clearRate": 0.61
  },
  "57": {
    "targetScore": 20200,
    "clearRate": 0.56
  },
  "58": {
    "targetScore": 24300,
    "clearRate": 0.55
  },
  "59": {
    "targetScore": 16900,
    "clearRate": 0.57
  },
  "60": {
    "targetScore": 30400,
    "clearRate": 0.42
  },
  "61": {
    "targetScore": 19600,
    "clearRate": 0.55
  },
  "62": {
    "targetScore": 22300,
    "clearRate": 0.54
  },
  "63": {
    "targetScore": 23300,
    "clearRate": 0.56
  },
  "64": {
    "targetScore": 22800,
    "clearRate": 0.56
  },
  "65": {
    "targetScore": 37200,
    "clearRate": 0.43
  },
  "66": {
    "targetScore": 19900,
    "clearRate": 0.57
  },
  "67": {
    "targetScore": 22900,
    "clearRate": 0.55
  },
  "68": {
    "targetScore": 33600,
    "clearRate": 0.37
  },
  "69": {
    "targetScore": 21900,
    "clearRate": 0.55
  },
  "70": {
    "targetScore": 36800,
    "clearRate": 0.29
  },
  "71": {
    "targetScore": 23800,
    "clearRate": 0.53
  },
  "72": {
    "targetScore": 25000,
    "clearRate": 0.54
  },
  "73": {
    "targetScore": 28800,
    "clearRate": 0.53
  },
  "74": {
    "targetScore": 27900,
    "clearRate": 0.51
  },
  "75": {
    "targetScore": 40600,
    "clearRate": 0.47
  },
  "76": {
    "targetScore": 25900,
    "clearRate": 0.53
  },
  "77": {
    "targetScore": 26800,
    "clearRate": 0.53
  },
  "78": {
    "targetScore": 38400,
    "clearRate": 0.35
  },
  "79": {
    "targetScore": 26200,
    "clearRate": 0.52
  },
  "80": {
    "targetScore": 42400,
    "clearRate": 0.3
  },
  "81": {
    "targetScore": 26000,
    "clearRate": 0.54
  },
  "82": {
    "targetScore": 32700,
    "clearRate": 0.48
  },
  "83": {
    "targetScore": 30300,
    "clearRate": 0.51
  },
  "84": {
    "targetScore": 29900,
    "clearRate": 0.52
  },
  "85": {
    "targetScore": 45000,
    "clearRate": 0.39
  },
  "86": {
    "targetScore": 26800,
    "clearRate": 0.54
  },
  "87": {
    "targetScore": 29600,
    "clearRate": 0.53
  },
  "88": {
    "targetScore": 41100,
    "clearRate": 0.35
  },
  "89": {
    "targetScore": 27800,
    "clearRate": 0.52
  },
  "90": {
    "targetScore": 44900,
    "clearRate": 0.29
  },
  "91": {
    "targetScore": 33100,
    "clearRate": 0.51
  },
  "92": {
    "targetScore": 34600,
    "clearRate": 0.47
  },
  "93": {
    "targetScore": 33700,
    "clearRate": 0.51
  },
  "94": {
    "targetScore": 38200,
    "clearRate": 0.44
  },
  "95": {
    "targetScore": 49600,
    "clearRate": 0.31
  },
  "96": {
    "targetScore": 29100,
    "clearRate": 0.52
  },
  "97": {
    "targetScore": 45700,
    "clearRate": 0.31
  },
  "98": {
    "targetScore": 32700,
    "clearRate": 0.49
  },
  "99": {
    "targetScore": 52100,
    "clearRate": 0.27
  }
};
