// src/types.ts
export type Address = {
  id: string;
  name: string;
  address: string;
  postalCode: string;
  title: '様' | '御中' | ''; // ← '' を追加
};