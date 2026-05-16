import React from 'react';
import {Text, View, StyleSheet} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {colors} from '@/theme/colors';
import {UnitType} from '@/types';
import {AppLanguage, I18N} from '@/store/useAppStore';

interface ProgressRingProps {
  status: number;           // 0x05 状态字段
  progress: number;         // 0x05 进度字段
  rawResult?: number | null; // 0x04 结果值
  unit: UnitType;           // 单位
  size?: number;            // 直径
  language: AppLanguage;    // 语言
}

/**
 * D9000 进度圆环 - 仪表盘圆弧版
 * 保持 7点钟起点、顺时针、5点钟终点
 */
export default function ProgressRing({
  status,
  progress,
  rawResult = null,
  unit,
  size = 280,
  language,
}: ProgressRingProps): React.JSX.Element {
  const strokeWidth = 28;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const gapAngle = 60;
  const arcAngle = 360 - gapAngle;
  const arcLength = circumference * (arcAngle / 360);
  const gapLength = circumference - arcLength;

  const innerSize = size - strokeWidth * 2 - 18;
  const hasResult = rawResult !== null && rawResult !== undefined;

  const safeProgress = typeof progress === 'number' && Number.isFinite(progress) ? progress : 0;
  const clampedProgress = Math.max(0, Math.min(100, safeProgress));

  // 圆环显示优先级：有 0x04 结果时显示结果；否则按 0x05 状态显示进度。
  const displayProgress = getDisplayProgress(status, clampedProgress, hasResult);

  const progressLength = arcLength * (displayProgress / 100);
  const progressGapLength = circumference - progressLength;

  const ringColor = hasResult
    ? getResultColor(rawResult, unit)
    : getProgressColor(status);

  const statusLabel = getStatusLabel(status, hasResult, language);
  const resultText = hasResult ? formatResult(rawResult, unit) : '';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.ringTrack}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${gapLength}`}
          transform={`rotate(120 ${center} ${center})`}
        />

        {displayProgress > 0 && (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${progressLength} ${progressGapLength}`}
            strokeDashoffset={0}
            transform={`rotate(120 ${center} ${center})`}
          />
        )}
      </Svg>

      <View style={[styles.innerCircle, {
        width: innerSize,
        height: innerSize,
        borderRadius: innerSize / 2,
        backgroundColor: colors.ringCenter
      }]}>
        {hasResult ? (
          <View style={styles.resultBox}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.resultText, { color: ringColor }]}>
              {resultText}
            </Text>
            <Text style={styles.unitText}>{unit}</Text>
          </View>
        ) : (
          <Text style={styles.percentText}>{displayProgress}%</Text>
        )}
        <Text style={styles.statusText}>{statusLabel}</Text>
      </View>
    </View>
  );
}

function getDisplayProgress(status: number, progress: number, hasResult: boolean): number {
  if (hasResult) return 100;
  // 0x00 是 APP 自己的空闲态；0x01 开始才是设备发来的“请吹气”状态。
  switch (status) {
    case 0x00: return 0;
    case 0x01: return 0;
    case 0x02: return progress;
    case 0x03: return 100;
    case 0x04: return 0;
    case 0x05: return 100;
    default: return 0;
  }
}

const statusTextMap = {
  zh: {
    completed: '测试完成',
    idle: '等待吹气',
    prompt: '请吹气',
    blowing: '吹气中',
    analyzing: '分析中',
    failed: '吹气失败',
    waitingResult: '测试完成',
    disconnected: '未连接',
  },
  en: {
    completed: 'Completed',
    idle: 'Waiting',
    prompt: 'Please blow',
    blowing: 'Blowing',
    analyzing: 'Analyzing',
    failed: 'Blow failed',
    waitingResult: 'Completed',
    disconnected: 'Disconnected',
  },
};

function getStatusLabel(
  status: number,
  hasResult: boolean,
  language: AppLanguage,
): string {
  const text = statusTextMap[language] || statusTextMap.zh;
  if (!I18N[language]) {
    return statusTextMap.zh.disconnected;
  }
  if (hasResult) return text.completed;
  // 圈内底部状态文案：0x00 等待设备准备，0x01 才提示用户吹气，避免过早诱导无效吹气。
  switch (status) {
    case 0x00: return text.idle;
    case 0x01: return text.prompt;
    case 0x02: return text.blowing;
    case 0x03: return text.analyzing;
    case 0x04: return text.failed;
    case 0x05: return text.waitingResult;
    default: return text.disconnected;
  }
}

function getProgressColor(status: number): string {
  if (status === 0x04) return colors.red;
  return colors.ringProgress;
}

function getResultColor(rawResult: number, unit: UnitType): string {
  switch (unit) {
    case 'mg/100mL':
      if (rawResult >= 80) return colors.red;
      if (rawResult >= 20) return colors.yellow;
      return colors.green;
    case '%BAC':
      if (rawResult >= 80) return colors.red;
      if (rawResult >= 30) return colors.yellow;
      return colors.green;
    case 'mg/L':
      if (rawResult >= 50) return colors.red;
      if (rawResult >= 30) return colors.yellow;
      return colors.green;
    case 'g/L':
      if (rawResult >= 80) return colors.red;
      if (rawResult >= 30) return colors.yellow;
      return colors.green;
    default: return colors.green;
  }
}

function formatResult(rawResult: number, unit: UnitType): string {
  switch (unit) {
    case 'mg/100mL': return `${rawResult}`;
    case '%BAC': return (rawResult / 1000).toFixed(3);
    case 'mg/L': return (rawResult / 200).toFixed(2);
    case 'g/L': return (rawResult / 100).toFixed(2);
    default: return `${rawResult}`;
  }
}

const styles = StyleSheet.create({
  innerCircle: { position: 'absolute', alignItems: 'center', justifyContent: 'center', zIndex: 20 },
  resultBox: { alignItems: 'center', justifyContent: 'center' },
  resultText: { fontSize: 46, fontWeight: '900', textAlign: 'center' },
  unitText: { fontSize: 13, fontWeight: '700', color: colors.subtext, marginTop: 0 },
  percentText: { fontSize: 36, fontWeight: '800', color: colors.text },
  statusText: { fontSize: 14, fontWeight: '800', color: colors.subtext, marginTop: 7, textAlign: 'center' },
});
