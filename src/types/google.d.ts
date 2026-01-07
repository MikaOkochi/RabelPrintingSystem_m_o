// src/types/google.d.ts

/**
 * Google Apps ScriptのクライアントサイドAPI (HTML Service) の型定義
 */
declare namespace google {
  namespace script {
    /**
     * Google Apps Scriptのサーバーサイド関数を実行するための非同期オブジェクト
     * サーバーサイド関数は、クライアントサイド関数と同じ引数を取り、
     * 戻り値またはエラーを処理するためのメソッドをチェーンできます。
     */
    interface Run {
      /**
       * サーバーサイド関数が正常に完了したときに実行するコールバック関数を設定します。
       * @param successHandler コールバック関数。サーバーサイド関数の戻り値を受け取ります。
       */
      withSuccessHandler(successHandler: (value: any) => void): this;

      /**
       * サーバーサイド関数がエラーで失敗したときに実行するコールバック関数を設定します。
       * @param failureHandler コールバック関数。エラーオブジェクトを受け取ります。
       */
      withFailureHandler(failureHandler: (error: Error) => void): this;

      /**
       * タイムアウトを設定します（ミリ秒単位）。
       * @param timeout タイムアウト時間（ミリ秒）。
       */
      withUserObject(object: object): this;

      // --- ここに関数を追加 ---
      // ユーザーのGASプロジェクトで定義されているサーバーサイド関数
      createPdf(labelSlots: (Address | null)[]): void;
      // ------------------------
    }
    
    /**
     * Google Apps Scriptのサーバーサイド関数を非同期で呼び出すためのオブジェクト
     */
    const run: Run;
  }
}