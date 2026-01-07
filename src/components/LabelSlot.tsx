import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Box, Typography } from '@mui/material';

type LabelSlotProps = {
  id: number;
  children: React.ReactNode;
  height: string;
  isLoading?: boolean;
  isDroppable?: boolean;
  leftLabel?: string;
  rightLabel?: string;
};

/**
 * 管理番号を「縦書き・90度回転」させ、
 * 数字の間隔を極限まで詰めたコンポーネント
 */
const RotatedNumber = ({ text }: { text: string }) => {
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'visible', 
      }}
    >
      <Typography
        sx={{
          // --- 表示ロジック ---
          writingMode: 'vertical-rl',
          textOrientation: 'upright',
          transform: 'rotate(90deg)',
          
          whiteSpace: 'nowrap',
          width: 'max-content',
          display: 'block',
          lineHeight: 1, 
          
          // --- デザイン調整（間隔をさらに狭める） ---
          fontSize: '2.6rem',
          fontWeight: 1000,        
          fontFamily: '"Arial Black", "Roboto Mono", sans-serif',
          color: 'black',
          // ユーザー指定の非常にタイトな文字間隔を維持
          letterSpacing: '-0.40em', 
        }}
      >
        {text}
      </Typography>
    </Box>
  );
};

export function LabelSlot({
  id,
  children,
  height,
  isLoading = false,
  isDroppable = true,
  leftLabel,
  rightLabel
}: LabelSlotProps) {

  const { isOver, setNodeRef } = useDroppable({
    id: `slot-${id}`,
    disabled: !isDroppable
  });

  const isManagementMode = leftLabel !== undefined || rightLabel !== undefined;
  const isFilledAddress = children && typeof children !== 'string';

  return (
    <Box
      ref={setNodeRef}
      sx={{
        height: height,
        width: '100%',
        boxSizing: 'border-box',
        overflow: 'hidden',
        // 修正ポイント1: isLoadingがtrue（PDF生成中）なら外枠を消す
        border: isLoading ? 'none' : (isOver ? '2px solid #2196f3' : '1px dashed #ccc'),
        backgroundColor: isLoading ? 'white' : (isOver ? '#e3f2fd' : (isFilledAddress || isManagementMode ? 'transparent' : '#fafafa')),
      }}
    >
      {isManagementMode ? (
        // --- 管理番号モード：上下2段構成 ---
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
          <Box sx={{
            height: '50%',
            width: '100%',
            // 修正ポイント2: isLoadingがtrueなら上下の区切り点線を消す
            borderBottom: isLoading ? 'none' : '1px dotted #ccc',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <RotatedNumber text={leftLabel || ''} />
          </Box>
          
          <Box sx={{
            height: '50%',
            width: '100%',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <RotatedNumber text={rightLabel || ''} />
          </Box>
        </Box>

      ) : isFilledAddress ? (
        children
      ) : (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <Typography sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
            {/* 修正ポイント3: isLoadingがtrueなら「スロット X」などのテキストを表示しない */}
            {isLoading ? null : children}
          </Typography>
        </Box>
      )}
    </Box>
  );
}