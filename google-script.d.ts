// google-script.d.ts

// App.tsxで使用している Address 型をインポート
// App.tsx と types.d.ts のパス構成が正しい前提です。
import { Address } from './src/types'; 

declare global {
  /**
   * Google Apps Scriptのクライアントサイド API (google.script.run)
   */
  namespace google {
    namespace script {
      
      /** * google.script.run のインターフェース
       * サーバーサイド関数ごとにメソッドを追加します。
       */
      interface Run {
        // サーバーサイド関数: createPdf の型を定義
        createPdf(labelSlots: (Address | null)[]): Run;
        
        // 共通のハンドラ
        withSuccessHandler(
          callback: (value: any, userObject?: object) => void
        ): Run;
        withFailureHandler(
          callback: (error: Error, userObject?: object) => void
        ): Run;
        withUserObject(object: object): Run;
      }

      // google.script.run の実行可能なオブジェクト
      const run: Run;
    }
  }
}

// モジュールとして処理されないようにするために、ダミーのexportを追加
export {};