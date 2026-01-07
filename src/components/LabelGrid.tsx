import React from 'react';
import { LabelSlot } from './LabelSlot';
import { type Address } from '../types';

// App.tsx から必要なデータを受け取るための Props を定義
interface LabelGridProps {
    pageIndex: number;
    labelSlots: (Address | null)[];
    // AddressItem に渡す props をすべて受け取る必要がありますが、
    // ここではApp.tsxとLabelSlotのインデックスのみに集中します。
    // App.tsxでAddressItemのレンダリングは行われているため、このファイルは削除が最善です。
}


export function LabelGrid({ pageIndex, labelSlots }: LabelGridProps) {
    // LabelGrid.tsx を利用する場合は、App.tsxのグリッドレンダリング部分をこちらに移動します。
    
    // ページごとのスロットを切り出し
    const slotsPerPage = 12; // 2列 x 6行
    const slotsToRender = labelSlots.slice(pageIndex * slotsPerPage, (pageIndex + 1) * slotsPerPage);
    
    // App.tsxからのスタイルをここに反映
    const labelPaperStyle: React.CSSProperties = {
        // ... App.tsxで定義されているA4サイズと余白のスタイル
    };

    const gridStyle: React.CSSProperties = {
        // ... App.tsxで定義されている gridTemplateColumns や gap のスタイル
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 86.4mm)', 
        gap: '18.6mm', 
        padding: '21.2mm 18.6mm 0 18.6mm',
        height: '100%',
        boxSizing: 'border-box',
        rowGap: '0.16mm',
    };


    return (
        <div id={`pdf-paper-${pageIndex}`} style={labelPaperStyle}>
            <div style={gridStyle}>
                {slotsToRender.map((addr, slotIndexInPage) => {
                    const globalIndex = pageIndex * slotsPerPage + slotIndexInPage;
                    
                    // ここで AddressItem をレンダリングできないため、このコンポーネントはApp.tsxの構造に合致しません。
                    // children のエラーを回避するには、children にダミーを渡すしかありませんが、意味がありません。
                    
                    // App.tsxのロジックに合わせるためには、このファイル自体が不要か、
                    // App.tsxからAddressItemのレンダリング結果を受け取る必要があります。
                    
                    return (
                        <div key={globalIndex}>
                            {/* children が AddressItem または文字列になるため、ここではAddressItemをレンダリングする必要があります。 */}
                            {/* App.tsxからのロジックの依存性が高すぎるため、このファイルは削除することを強く推奨します。 */}
                            
                            <LabelSlot key={globalIndex} id={globalIndex} height="42.3mm">
                                {addr ? '宛名あり' : `スロット ${globalIndex + 1}`}
                                {/* ↑ children エラー回避のためのダミー。実際のロジックはApp.tsxで行うべき */}
                            </LabelSlot>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
