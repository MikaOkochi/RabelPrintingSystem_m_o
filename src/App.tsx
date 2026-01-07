import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { AddressItem } from './components/AddressItem';
import { LabelSlot } from './components/LabelSlot';
import { AddressList } from './components/AddressList';
import { type Address } from './types';
import { 
  Box, Button, TextField, RadioGroup, FormControlLabel, Radio, 
  Typography, Paper, Dialog, DialogTitle, DialogContent, DialogActions, 
  ButtonGroup, 
  Stack, 
  FormControl, 
  FormLabel, 
  ToggleButtonGroup, 
  ToggleButton 
} from '@mui/material';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

declare const google: any;

interface NewAddressState {
  name: string;
  address: string;
  postalCode: string;
  title: '様' | '御中' | '';
}

type AppMode = 'address' | 'managementNumber';

const mockAddresses: Address[] = [
  { id: 'addr-1', name: '株式会社〇〇', address: '東京都千代田区1-1-1', postalCode: '100-0001', title: '御中' },
];

function App() {
  const [mode, setMode] = useState<AppMode>('address');

  // === 宛名モード用 State ===
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [pageCount, setPageCount] = useState(1);
  const totalSlots = useMemo(() => pageCount * 12, [pageCount]);
  const [labelSlots, setLabelSlots] = useState<(Address | null)[]>(Array(totalSlots).fill(null));
  const [activeAddress, setActiveAddress] = useState<Address | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [newAddress, setNewAddress] = useState<NewAddressState>({ name: '', address: '', postalCode: '', title: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  
  // クリックとドラッグを両立するためのセンサー設定
  const sensors = useSensors(useSensor(PointerSensor, {
    activationConstraint: { distance: 5 },
  }));

  // === 管理番号モード用 State (機能は一切変更していません) ===
  const [managementCategory, setManagementCategory] = useState<string | null>('40');
  const [startNumber, setStartNumber] = useState<string>('');
  const [endNumber, setEndNumber] = useState<string>('');
  const [numberLabels, setNumberLabels] = useState<string[]>([]);
  const [individualNumber, setIndividualNumber] = useState<string>('');

  useEffect(() => {
    if (mode === 'managementNumber') return;
    setLabelSlots(prevSlots => {
      const newSlots = Array(totalSlots).fill(null);
      for (let i = 0; i < Math.min(prevSlots.length, totalSlots); i++) {
        newSlots[i] = prevSlots[i];
      }
      return newSlots;
    });
  }, [pageCount, totalSlots, mode]);

  const displayedAddresses = useMemo(() => {
    return addresses.filter(addr =>
      (addr.name && addr.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (addr.address && addr.address.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [addresses, searchQuery]);

  useEffect(() => {
    if (import.meta.env.DEV) {
      setAddresses(mockAddresses);
      setIsLoading(false);
    } else {
      google.script.run
        .withSuccessHandler((sheetAddresses: Address[]) => {
          setAddresses(sheetAddresses || []);
          setIsLoading(false);
        })
        .withFailureHandler(() => {
          setAddresses(mockAddresses);
          setIsLoading(false);
        })
        .getAddresses();
    }
  }, []);

  // === 管理番号用ハンドラ (機能維持) ===
  const handleCategoryChange = (_e: React.MouseEvent<HTMLElement>, newValue: string | null) => {
    if (newValue !== null) {
      setManagementCategory(newValue);
      setStartNumber(`${newValue}0001`);
      setEndNumber(`${newValue}0100`);
    }
  };

  const handleAddIndividualNumber = () => {
    if (!individualNumber) return;
    setNumberLabels(prev => [...prev, individualNumber]);
    setIndividualNumber('');
  };

  const handleGenerateNumbers = () => {
    if (!managementCategory || !startNumber || !endNumber) return;
    const start = parseInt(startNumber, 10);
    const end = parseInt(endNumber, 10);
    const generated: string[] = [];
    for (let i = start; i <= end; i++) generated.push(String(i));
    setNumberLabels(prev => [...prev, ...generated]);
  };

  const handleItemClick = (clickedAddress: Address) => {
    const firstEmptyIndex = labelSlots.findIndex(slot => slot === null);
    if (firstEmptyIndex === -1) return;
    const newSlots = [...labelSlots];
    newSlots[firstEmptyIndex] = { ...clickedAddress, id: `slotitem-${Date.now()}` };
    setLabelSlots(newSlots);
  };

  const handleDeleteAddress = (addressToDelete: Address) => {
    if (!confirm(`「${addressToDelete.name}」をリストから削除しますか？`)) return;
    
    const updateUI = () => setAddresses(prev => prev.filter(addr => addr.id !== addressToDelete.id));

    if (import.meta.env.DEV) {
      updateUI();
    } else {
      setIsLoading(true);
      google.script.run
        .withSuccessHandler(() => {
          updateUI();
          setIsLoading(false);
        })
        .deleteAddress(addressToDelete);
    }
  };

  const handleUpdateAddress = () => {
    if (!editingAddress || !editingAddress.name || !editingAddress.address) return;
    
    const updateUI = () => {
      setAddresses(prev => prev.map(addr => addr.id === editingAddress.id ? editingAddress : addr));
      setLabelSlots(prev => prev.map(slot => slot?.id === editingAddress.id ? editingAddress : slot));
      setEditingAddress(null);
    };

    if (import.meta.env.DEV) {
      updateUI();
    } else {
      setIsLoading(true);
      google.script.run
        .withSuccessHandler(() => {
          updateUI();
          setIsLoading(false);
        })
        .updateAddress(editingAddress);
    }
  };

  const handleGeneratePdf = () => {
    setIsLoading(true); // キャプチャ前に鉛筆ボタンを非表示にする
    setTimeout(() => {
      const pdf = new jsPDF('portrait', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const numPages = mode === 'address' ? pageCount : (Math.ceil(numberLabels.length / 12) || 1);

      const promises = Array.from({ length: numPages }).map((_, i) => {
        const el = document.getElementById(`pdf-paper-${i}`);
        if (!el) return Promise.resolve();
        return html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#ffffff' }).then(canvas => {
          if (i > 0) pdf.addPage();
          const imgData = canvas.toDataURL('image/png');
          pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, (pdfWidth * canvas.height) / canvas.width);
        });
      });

      Promise.all(promises).then(() => {
        pdf.save(`${mode === 'address' ? '宛名' : '連番'}.pdf`);
        setIsLoading(false); // 終了後にボタンを再表示
      });
    }, 200);
  };

  const handleAddAddress = useCallback(() => {
    if (!newAddress.name || !newAddress.address) return;
    
    const addedAddress: Address = { ...newAddress, id: `addr-${Date.now()}` };

    if (import.meta.env.DEV) {
      setAddresses(prev => [addedAddress, ...prev]);
      setNewAddress({ name: '', address: '', postalCode: '', title: '' });
    } else {
      setIsLoading(true);
      google.script.run
        .withSuccessHandler(() => {
          setAddresses(prev => [addedAddress, ...prev]);
          setNewAddress({ name: '', address: '', postalCode: '', title: '' });
          setIsLoading(false);
        })
        .appendAddresses([addedAddress]);
    }
  }, [newAddress]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveAddress(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    
    const draggedItem = [...addresses, ...labelSlots].find(item => item && item.id === activeId);
    if (!draggedItem) return;

    const targetSlotIndex = overId.startsWith('slot-') ? parseInt(overId.replace('slot-', ''), 10) : -1;
    let newSlots = [...labelSlots];

    // 移動元がスロットだった場合、元の場所を空にする
    const sourceSlotIndex = labelSlots.findIndex(item => item?.id === activeId);
    if (sourceSlotIndex > -1) {
      newSlots[sourceSlotIndex] = null;
    }

    if (targetSlotIndex > -1) {
      newSlots[targetSlotIndex] = { ...draggedItem, id: `slotitem-${Date.now()}` };
    }
    setLabelSlots(newSlots);
  };

  return (
    <DndContext 
      sensors={sensors} 
      onDragStart={(e) => {
        const item = [...addresses, ...labelSlots].find(x => x?.id === e.active.id);
        if (item) setActiveAddress(item);
      }} 
      onDragEnd={handleDragEnd}
    >
      <Box sx={{ display: 'flex', height: '100vh', bgcolor: '#f5f5f5' }}>
        <Box sx={{ width: '400px', borderRight: '1px solid #e0e0e0', display: 'flex', flexDirection: 'column', bgcolor: 'white' }}>
          <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
            <ButtonGroup fullWidth variant="outlined">
              <Button variant={mode === 'address' ? 'contained' : 'outlined'} onClick={() => setMode('address')}>宛名ラベル</Button>
              <Button variant={mode === 'managementNumber' ? 'contained' : 'outlined'} onClick={() => setMode('managementNumber')}>管理番号</Button>
            </ButtonGroup>
          </Box>

          {mode === 'address' ? (
            <Box sx={{ p: 2, flexGrow: 1, overflowY: 'auto' }}>
              <Typography variant="h6" sx={{ mb: 2 }}>宛名の追加</Typography>
              <Stack spacing={1.5}>
                <TextField label="会社名/氏名" size="small" value={newAddress.name} onChange={e => setNewAddress({...newAddress, name: e.target.value})} />
                <TextField label="郵便番号" size="small" value={newAddress.postalCode} onChange={e => setNewAddress({...newAddress, postalCode: e.target.value})} />
                <TextField label="住所" size="small" value={newAddress.address} onChange={e => setNewAddress({...newAddress, address: e.target.value})} />
                <FormControl component="fieldset">
                  <FormLabel component="legend" sx={{ fontSize: '0.8rem' }}>敬称</FormLabel>
                  <RadioGroup row value={newAddress.title} onChange={e => setNewAddress({...newAddress, title: e.target.value as any})}>
                    <FormControlLabel value="御中" control={<Radio size="small"/>} label="御中" />
                    <FormControlLabel value="様" control={<Radio size="small"/>} label="様" />
                    <FormControlLabel value="" control={<Radio size="small"/>} label="なし" />
                  </RadioGroup>
                </FormControl>
                <Button variant="contained" onClick={handleAddAddress}>リストに追加</Button>
              </Stack>
              <AddressList>
                <TextField fullWidth size="small" placeholder="検索..." sx={{ my: 1 }} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                {displayedAddresses.map(addr => (
                  <AddressItem 
                    key={addr.id} 
                    address={addr} 
                    onEditStart={() => setEditingAddress(addr)} 
                    onClick={() => handleItemClick(addr)} 
                    onDelete={() => handleDeleteAddress(addr)} 
                  />
                ))}
              </AddressList>
            </Box>
          ) : (
            <Box sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>管理番号印刷</Typography>
              <Stack spacing={2}>
                <FormControl component="fieldset">
                  <FormLabel sx={{ mb: 1 }}>カテゴリ選択</FormLabel>
                  <ToggleButtonGroup color="primary" value={managementCategory} exclusive onChange={handleCategoryChange} fullWidth>
                    <ToggleButton value="10">10万番台</ToggleButton>
                    <ToggleButton value="40">40万番台</ToggleButton>
                    <ToggleButton value="60">60万番台</ToggleButton>
                    <ToggleButton value="73">73万番台</ToggleButton>
                  </ToggleButtonGroup>
                </FormControl>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField label="番号を入力" size="small" value={individualNumber} onChange={e => setIndividualNumber(e.target.value)} fullWidth />
                  <Button variant="outlined" onClick={handleAddIndividualNumber}>追加</Button>
                </Box>
                <TextField label="開始番号" type="number" size="small" value={startNumber} onChange={e => setStartNumber(e.target.value)} fullWidth />
                <TextField label="終了番号" type="number" size="small" value={endNumber} onChange={e => setEndNumber(e.target.value)} fullWidth />
                <Button variant="contained" onClick={handleGenerateNumbers}>連番を追加</Button>
                <Button variant="outlined" color="error" onClick={() => setNumberLabels([])}>クリア</Button>
              </Stack>
            </Box>
          )}
        </Box>

        <Box sx={{ flexGrow: 1, p: 3, overflow: 'auto' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{mode === 'address' ? '宛名ラベル作成' : '管理番号印刷'}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {mode === 'address' ? (
                <>ページ: {pageCount} <Button size="small" onClick={() => setPageCount(p => Math.max(1, p - 1))}>-</Button><Button size="small" onClick={() => setPageCount(p => p + 1)}>+</Button></>
              ) : `総数: ${numberLabels.length}件`}
              <Button variant="contained" color="success" onClick={handleGeneratePdf} disabled={isLoading}>PDF作成</Button>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            {Array.from({ length: mode === 'address' ? pageCount : (Math.ceil(numberLabels.length / 12) || 1) }).map((_, pi) => (
              <Paper id={`pdf-paper-${pi}`} key={pi} elevation={isLoading ? 0 : 4} sx={{ width: '210mm', height: '297mm', bgcolor: 'white', flexShrink: 0, overflow: 'hidden' }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: '86.4mm 86.4mm', justifyContent: 'center', p: '21.2mm 18.6mm', width: '100%', height: '100%', boxSizing: 'border-box' }}>
                  {Array.from({ length: 12 }).map((__, si) => {
                    const gi = pi * 12 + si;
                    if (mode === 'address') {
                      const addr = labelSlots[gi];
                      return (
                        <LabelSlot key={gi} id={gi} height="42.3mm" isLoading={isLoading}>
                          {addr ? (
                            <AddressItem 
                              address={addr} 
                              onEditStart={isLoading ? undefined : () => setEditingAddress(addr)}
                              onClick={isLoading ? undefined : () => { 
                                const ns = [...labelSlots]; 
                                ns[gi] = null; 
                                setLabelSlots(ns); 
                              }} 
                            />
                          ) : (
                            isLoading ? '' : `スロット ${gi + 1}`
                          )}
                        </LabelSlot>
                      );
                    } else {
                      const num = numberLabels[gi];
                      return <LabelSlot key={gi} id={gi} height="42.3mm" isLoading={isLoading} isDroppable={false} leftLabel={num} rightLabel={num}>{num === undefined ? (isLoading ? '' : `スロット ${gi + 1}`) : null}</LabelSlot>;
                    }
                  })}
                </Box>
              </Paper>
            ))}
          </Box>
        </Box>
      </Box>

      <DragOverlay>{activeAddress && <AddressItem address={activeAddress} isOverlay />}</DragOverlay>

      {/* 編集モーダル：レイアウト調整と郵便番号の追加 */}
      <Dialog 
        open={editingAddress !== null} 
        onClose={() => setEditingAddress(null)} 
        fullWidth 
        maxWidth="sm"
        scroll="paper"
      >
        <DialogTitle sx={{ borderBottom: '1px solid #eee', mb: 1 }}>宛先の編集</DialogTitle>
        <DialogContent sx={{ py: 2 }}>
          <Stack spacing={3} sx={{ pt: 1 }}>
            <TextField 
              fullWidth 
              label="会社名/氏名" 
              variant="outlined"
              value={editingAddress?.name || ''} 
              onChange={e => setEditingAddress({...editingAddress!, name: e.target.value})} 
              InputLabelProps={{ shrink: true }}
            />
            <TextField 
              fullWidth 
              label="郵便番号" 
              variant="outlined"
              value={editingAddress?.postalCode || ''} 
              onChange={e => setEditingAddress({...editingAddress!, postalCode: e.target.value})} 
              InputLabelProps={{ shrink: true }}
            />
            <TextField 
              fullWidth 
              label="住所" 
              variant="outlined" 
              multiline
              rows={3}
              value={editingAddress?.address || ''} 
              onChange={e => setEditingAddress({...editingAddress!, address: e.target.value})} 
              InputLabelProps={{ shrink: true }}
            />
            <FormControl component="fieldset">
              <FormLabel component="legend" sx={{ mb: 1 }}>敬称</FormLabel>
              <RadioGroup row value={editingAddress?.title || ''} onChange={e => setEditingAddress({...editingAddress!, title: e.target.value as any})}>
                <FormControlLabel value="御中" control={<Radio />} label="御中" />
                <FormControlLabel value="様" control={<Radio />} label="様" />
                <FormControlLabel value="" control={<Radio />} label="なし" />
              </RadioGroup>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #eee' }}>
          <Button onClick={() => setEditingAddress(null)} color="inherit">キャンセル</Button>
          <Button variant="contained" onClick={handleUpdateAddress}>保存</Button>
        </DialogActions>
      </Dialog>
    </DndContext>
  );
}

export default App;