import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { type Address } from '../types';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

interface AddressItemProps {
  address: Address;
  onEditStart?: () => void;
  onDelete?: () => void;
  onClick?: () => void; // クリック追加用
  isOverlay?: boolean;
}

export const AddressItem: React.FC<AddressItemProps> = ({ 
  address, onEditStart, onDelete, onClick, isOverlay 
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: address.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Box 
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick} // 全体をクリックした時に onClick を実行
      sx={{ 
        p: '10px', 
        cursor: isDragging ? 'grabbing' : 'grab',
        '&:hover': { bgcolor: 'rgba(0,0,0,0.03)' },
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        boxSizing: 'border-box',
        bgcolor: isOverlay ? 'white' : 'transparent',
        boxShadow: isOverlay ? 3 : 0,
        border: isOverlay ? '1px solid #ccc' : 'none',
      }}
    >
      <Typography sx={{ fontSize: '11px', color: '#666', fontFamily: 'monospace' }}>
        〒{address.postalCode || '000-0000'}
      </Typography>
<Typography sx={{ 
  fontSize: '0.8rem', 
  lineHeight: 1.2, 
  mb: 0.5,
  // ★ ここを追加：これがないと改行が反映されません
  whiteSpace: 'pre-wrap', 
  wordBreak: 'break-all'
}}>
  {address.address}
</Typography>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '6px' }}>
        <Typography sx={{ fontSize: '18px', fontWeight: 'bold', color: '#000' }}>
          {address.name}
        </Typography>
        <Typography sx={{ fontSize: '15px', fontWeight: 'bold', color: '#000', mb: '2px' }}>
          {address.title}
        </Typography>
      </Box>

      {/* 編集・削除ボタン。stopPropagation を入れてドラッグや全体のクリックを防止 */}
      {!isOverlay && (onEditStart || onDelete) && (
        <Box sx={{ position: 'absolute', top: 5, right: 5, display: 'flex', gap: 0.5 }}>
          {onEditStart && (
            <IconButton 
              size="small" 
              onPointerDown={(e) => e.stopPropagation()} // ドラッグ開始を阻止
              onClick={(e) => { 
                e.stopPropagation(); // 親の onClick（追加処理）を阻止
                onEditStart(); 
              }}
            >
              <EditIcon sx={{ fontSize: 16 }} />
            </IconButton>
          )}
          {onDelete && (
            <IconButton 
              size="small" 
              onPointerDown={(e) => e.stopPropagation()} // ドラッグ開始を阻止
              onClick={(e) => { 
                e.stopPropagation(); // 親の onClick（追加処理）を阻止
                onDelete(); 
              }}
            >
              <DeleteIcon sx={{ fontSize: 16 }} />
            </IconButton>
          )}
        </Box>
      )}
    </Box>
  );
};