import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Box, Typography } from '@mui/material';

export function AddressList({ children }: { children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id: 'address-list' });

  return (
    <Box ref={setNodeRef} sx={{ flexGrow: 1, p: 2, overflowY: 'auto' }}>
      <Typography variant="h6" component="h2" sx={{ mb: 2 }}>宛名リスト</Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {children}
      </Box>
    </Box>
  );
}