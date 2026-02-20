//前田
// グローバル定数（再代入しない）
const MAX_DIGITS: number = 8; // 表示する数字の有効桁数（符号・小数点を含まない数字部分）
const INITIAL_DISPLAY_VALUE: string = "0";
const ERROR_MESSAGE: string = "エラー";

//DOM要素取得は安全のためファイル下部のDOM完全読み込み後の処理に記述

// Calculator クラス 電卓の基礎機能を集約したclass
export class Calculator {
  // MARK: フィールド（内部状態）
  private displayElement: HTMLSpanElement; // displayElement の型をより具体的に HTMLSpanElement に変更
  private operatorElement?: HTMLElement; // オプション型で保持表示演算子
  private firstOperand: number | null = null;
  private operator: string | null = null;
  private waitingForSecondOperand: boolean = false; // 次の数字入力が新しいオペランドを開始するか
  private isError: boolean = false; // エラー状態かどうか
  private calculationCompleted: boolean = false; // 前回の計算結果を保持し、次の計算が続くか新しい計算が始まるかを判断するためのフラグ

  // MARK: コンストラクタ
  /**
   * Calculator クラスのコンストラクタ　class作成時初回のみ動作
   * @param displayElement 電卓の表示エリアとなるHTML要素
   */
  constructor(displayElement: HTMLSpanElement, operatorElement?: HTMLElement) {
    this.displayElement = displayElement;
    this.operatorElement = operatorElement;
    this.initializeCalculator();
  }

  // MARK: 初期化処理
  /**
   * 電卓の状態を初期化する
   * ディスプレイを'0'にし、すべての内部状態をリセットする
   */
  public initializeCalculator(): void {
    this.displayElement.textContent = INITIAL_DISPLAY_VALUE; //表示display
    this.firstOperand = null; //値１
    this.operator = null; //演算子入力
    this.waitingForSecondOperand = false; //値２待機状態
    this.isError = false; //エラー状態
    this.calculationCompleted = false; //計算完了状態
    if (this.operatorElement) this.operatorElement.textContent = "";
    console.log("Calculator initialized."); //ログ
  }

  // MARK:エラーチェックリセット
  /**
   * 各ハンドラの最初でエラー状態をチェックし、必要ならリセットするヘルパーメソッド
   * @returns エラーからのリセットが行われたかどうか
   */
  private _resetIfError(): boolean {
    if (this.isError) {
      this.initializeCalculator(); //エラーが発生していたら初期化メソッドを呼び出す
      return true;
    }
    return false;
  }

  // MARK:数字ボタン入力処理
  /**
   * 数字ボタンがクリックされたときの処理
   * @param value 入力された数字の文字列
   */
  public handleNumberInput(value: string): void {
    // MARK: _resetIfError() の適用
    if (this._resetIfError()) {
      // エラーリセット後、現在の入力値から新しい計算を開始
      this.displayElement.textContent = value;
      this.calculationCompleted = false; // 新しい数字入力で計算完了状態を解除
      return;
    }

    // MARK: 計算完了後の数字入力、または演算子入力後の最初の数字
    if (this.calculationCompleted || this.waitingForSecondOperand) {
      if (this.calculationCompleted) {
        this.initializeCalculator();
      }
      this.displayElement.textContent = value;
      this.waitingForSecondOperand = false; //値2待機を解除
      this.calculationCompleted = false; // 新しい数字入力で計算完了状態を解除
      console.log(`Starting new operand: ${value}`);
      return; // 処理完了
    }

    // MARK: 初期値 "0" の上書き、または負の符号後の数字入力
    // ディスプレイが "0" または "-0" の状態、かつ入力が "0" の場合は "0" のまま維持 (連続0防止)
    if (
      this.isInitialZero(this.displayElement.textContent) && //-初期値0
      value === "0"
    ) {
      // "0" -> "0" または "-0" -> "-0"
      console.log("Consecutive zero input avoided.");
      return;
    }

    // ディスプレイが "0" または "-0" なら、入力された数字で上書き
    if (this.isInitialZero(this.displayElement.textContent)) {
      this.displayElement.textContent =
        ((this.displayElement.textContent || "").startsWith("-") ? "-" : "") +
        value; //表示が-なら-をつけて結合
      console.log(
        `Overwriting initial zero/minus zero: ${this.displayElement.textContent}`
      );
      return;
    }

    // ディスプレイが "-0" の場合（負の数入力中）
    if (this.displayElement.textContent === "-0") {
      this.displayElement.textContent += value;
      console.log(
        `Adding to negative sign: ${this.displayElement.textContent}`
      );
      return;
    }

    // MARK: 桁数制限（符号・小数点を含まない数字部分の桁数で判断）
    if (this.limitMaxDigit(this.displayElement.textContent)) {
      console.log(
        `Digit limit (${MAX_DIGITS} digits) reached for numeric part.`
      );
      return;
    }

    // MARK: 通常の数字追加
    this.displayElement.textContent += value;
    console.log(
      `Number input: ${value}, Current display: ${this.displayElement.textContent}`
    );
  }

  // MARK:演算子ボタン処理
  /**
   * 演算子ボタンがクリックされたときの処理
   * @param nextOperator 次に入力された演算子 ('+', '-', '*', '/')
   */
  public handleOperatorInput(nextOperator: string): void {
    // MARK: _resetIfError() の適用
    if (this._resetIfError()) {
      // エラーからのリセット後、演算子が押されてもすぐには適用しない（次の数字入力を待つ）
      // 仕様によってはここでreturnし、演算子入力を無視する
      console.log("Error reset. Operator input ignored for now.");
      return;
    }

    // displayに何かあれば取得、なければ初期値を取得
    const currentDisplayValue =
      this.displayElement.textContent || INITIAL_DISPLAY_VALUE;

    // MARK: 負の符号入力の特別な処理
    //マイナスkey入力
    if (nextOperator === "-") {
      if (
        !this.calculationCompleted && //計算完了状態かつ
        this.operator === null && // ← すでに演算子が入っていたら除外（演算子入力後のーkeyは演算子上書きに統一）
        (this.isNegativeStart(currentDisplayValue) || // 式の開始時に '-' が押された場合 (例: -5)or
          this.isNegativeAfterOperator(currentDisplayValue)) // 演算子の直後に '-' が押された場合 (例: 5 + - )
      ) {
        this.applyNegativeSign(); //displayを-0、値２待機・計算完了を初期化
        console.log(
          `Negative sign applied: ${this.displayElement.textContent}`
        );
        return;
      }
    }

    // ここに来るということは、displayElement.textContent は数値または "-" のいずれか
    // もし "-" のみであれば、それを 0 とみなすか、エラーとするか、仕様による
    const inputValue = parseFloat(
      currentDisplayValue === "-" ? INITIAL_DISPLAY_VALUE : currentDisplayValue
    ); // NaN回避

    // MARK: 計算完了後に続けて演算子を入力した場合の処理
    if (this.calculationCompleted) {
      // firstOperand には前回の計算結果が入っているはず
      // その結果に対して新しい演算子を適用する
      this.operator = nextOperator; //演算子を入力演算子に変更
      this.waitingForSecondOperand = true; // 値２待機状態
      this.calculationCompleted = false; // 新しい計算が始まるので完了フラグをリセット
      if (this.operatorElement) {
        this.operatorElement.textContent = this.changeOperator(nextOperator);
      }
      console.log(
        `Continuing calculation with previous result. Operator: ${nextOperator}`
      );
      return;
    }

    // MARK: 最初のオペランドを設定、または既存の計算を続ける
    if (this.firstOperand === null) {
      // 最初のオペランドを設定 (現在のディスプレイ値)
      this.firstOperand = inputValue;
    } else if (this.operator) {
      // 既に演算子があり、かつ2番目のオペランド入力を待っていない場合（= 2番目の数値が入力済みの場合）
      // 仕様: 左から順に計算（通常の算術優先順位は考慮しない）
      if (!this.waitingForSecondOperand) {
        const result = this.performCalculation(
          // 演算メソッド呼び出し
          this.firstOperand, //値１
          this.operator, //演算子
          inputValue //値２（最新入力）
        );
        //戻り値がstring型だった場合計算が正常でないのでエラー
        if (typeof result === "string") {
          this.setError(result);
          return;
        }
        this.firstOperand = result; // 計算結果を次の演算の最初のオペランドにする
        this.displayElement.textContent = this.formatResult(result); // 結果を表示
      } else {
        // 演算子が連続で押された場合、直前の記号を新しい記号で上書きする
        console.log(
          `Operator overwritten: ${this.operator} -> ${nextOperator}`
        );
      }
    }

    this.waitingForSecondOperand = true; // 次の数字入力は新しいオペランドとして扱う
    this.operator = nextOperator; // 現在の演算子を更新
    this.calculationCompleted = false; // 新しい演算子が入力されたら計算完了状態ではない
    //演算子をdisplay左端に表示
    if (this.operatorElement) {
      this.operatorElement.textContent = this.changeOperator(nextOperator);
    }
    console.log(
      `Operator input: ${nextOperator}, First operand: ${this.firstOperand}`
    );
  }

  // MARK:小数点ボタンメソッド
  /**
   * 小数点ボタンがクリックされたときの処理
   */
  public handleDecimalInput(): void {
    // MARK: _resetIfError() の適用
    if (this._resetIfError()) {
      // エラーリセット後、新しい計算として "0." から開始
      this.displayElement.textContent = INITIAL_DISPLAY_VALUE + ".";
      this.calculationCompleted = false;
      return;
    }

    // MARK: 計算完了後、または演算子入力後の小数点入力
    if (this.calculationCompleted || this.waitingForSecondOperand) {
      // 計算完了後や演算子直後の小数点は "0." または "-0." から開始
      if (this.displayElement.textContent === "-0") {
        // "-." の後に "-" が残っている場合
        this.displayElement.textContent = "-0.";
      } else {
        //"0"だったら"0."に
        this.displayElement.textContent = INITIAL_DISPLAY_VALUE + ".";
      }
      this.waitingForSecondOperand = false;
      this.calculationCompleted = false;
      console.log(
        `Starting new operand with decimal: ${this.displayElement.textContent}`
      );
      return;
    }

    const currentText = this.displayElement.textContent || "";
    // 同じ数値内で複数の小数点入力は1個目のみ有効
    // ディスプレイに既に小数点が含まれていない場合のみ、小数点を追加
    if (!currentText.includes(".")) {
      // MARK: 桁数制限（符号・小数点を含まない数字部分の桁数で判断）
      const numericPartLength = currentText.replace(/[-.]/g, "").length;
      if (numericPartLength >= MAX_DIGITS) {
        console.log(
          `Digit limit (${MAX_DIGITS} digits) reached for decimal input.`
        );
        return;
      }
      this.displayElement.textContent += ".";
    }
    this.calculationCompleted = false; // 小数点入力があれば計算完了状態ではない
    console.log(
      `Decimal input, Current display: ${this.displayElement.textContent}`
    );
  }

  //MARK:クリアメソッド
  /**
   * クリアボタン（C）がクリックされたときの処理
   * 電卓の状態を完全に初期化する
   */
  public handleClear(): void {
    this.initializeCalculator();
    if (this.operatorElement) this.operatorElement.textContent = "";
    console.log("Clear button pressed.");
  }

  /**
   * イコールボタン（=）がクリックされたときの処理
   * 現在の数式を計算し、結果を表示する
   */
  public handleEquals(): void {
    // MARK: _resetIfError() の適用
    if (this._resetIfError()) {
      return; // エラーからのリセット後、イコールは無視
    }

    const currentDisplayValue =
      this.displayElement.textContent || INITIAL_DISPLAY_VALUE;

    // MARK: 計算が不完全な場合のハンドリング
    // 数値を入力し、記号を入力する前に=ボタンが押下された場合は数値を維持して計算しない
    // 記号が押された直後に=が押された場合も、最後の数値を維持して計算しない
    // ディスプレイが '-0' だけの場合も計算しない
    if (
      this.firstOperand === null || // 最初のオペランドがない
      this.operator === null || // 演算子がない
      this.waitingForSecondOperand || // 2番目のオペランドを待っている状態（＝2番目のオペランドが未入力）
      currentDisplayValue === "-0" || // ディスプレイが単独の '-0'
      currentDisplayValue === "-0." // ディスプレイが単独の '-0.'
    ) {
      console.log(
        "Equals pressed without full operation, maintaining current value."
      );
      // この場合も、次の数字入力で新しい計算が始まるようにする
      this.calculationCompleted = true; // 次回数字入力でリセット
      this.waitingForSecondOperand = false; // 次の演算子入力で新しい演算子を受け入れる

      return;
    }

    //現在入力値を値２として数値に変換し演算メソッド呼び出し
    const secondOperand = parseFloat(currentDisplayValue);
    const result = this.performCalculation(
      this.firstOperand,
      this.operator,
      secondOperand
    );

    //戻り値（計算結果）に型ガード
    if (typeof result === "string") {
      this.setError(result);
    } else {
      //エラーでない場合、各値を更新
      this.displayElement.textContent = this.formatResult(result);
      this.firstOperand = result; // 計算結果を次の演算の最初のオペランドにする
      this.operator = null; // 演算子をリセット
      this.waitingForSecondOperand = true; // 次の数字入力は新しいオペランドとして扱う
      this.calculationCompleted = true; // 計算が完了したことをマーク

      if (this.operatorElement) this.operatorElement.textContent = ""; //演算子表示Clear
    }
    console.log(`Equals pressed, Result: ${this.displayElement.textContent}`);
  }

  // MARK:演算処理メソッド
  /**
   * 実際の計算を実行するプライベート関数
   * @param operand1 最初の数値
   * @param operator 演算子
   * @param operand2 2番目の数値
   * @returns 計算結果の数値、またはエラーメッセージの文字列
   */
  private performCalculation(
    operand1: number,
    operator: string,
    operand2: number
  ): number | string {
    // 0除算チェック
    if (operator === "/" && operand2 === 0) {
      console.error("Division by zero error: Tried to divide by 0.");
      return ERROR_MESSAGE;
    }

    // 計算分岐
    let result: number;
    switch (operator) {
      case "+":
        result = operand1 + operand2;
        break;
      case "-":
        result = operand1 - operand2;
        break;
      case "*": // HTMLのdata-valueが'*'
        result = operand1 * operand2;
        break;
      case "/": // HTMLのdata-valueが'/'
        result = operand1 / operand2;
        break;
      default:
        console.error(`Unknown operator: ${operator}`);
        return ERROR_MESSAGE;
    }
    // 仕様: JavaScript標準のNumber型を使用。少数計算時に誤差が生じることは許容する。
    return result;
  }

  //MARK:ディスプレイ用フォーマット処理メソッド
  /**
   * 計算結果をディスプレイ表示用にフォーマットするプライベート関数
   * @param num フォーマットする数値
   * @returns ディスプレイに表示する文字列
   */
  private formatResult(num: number): string {
    // 無効な数値はエラー
    if (Number.isNaN(num) || !Number.isFinite(num)) {
      console.error(`Invalid number encountered in formatResult: ${num}`);
      return ERROR_MESSAGE;
    }

    // 小数点誤差を解消するため、小数8桁に丸める
    // toFixed は末尾ゼロが残るため、Number() で再評価して .0 を削除
    let numString = Number(num.toFixed(8)).toString();

    // 小数点以下の末尾の0を除去
    //todo:消えてない
    // 例: "1.5000" -> "1.5", "2.0" -> "2"
    if (numString.includes(".")) {
      numString = numString.replace(/(\.\d*?[1-9])0+(?=(e|$))/, "$1"); // 末尾ゼロを除去
      numString = numString.replace(/\.?0+$/, ""); // 小数点と末尾0の両方に対応
      // 例えば "0.0000" -> "" になった場合、"0" に戻す
      if (numString === "") {
        numString = INITIAL_DISPLAY_VALUE;
      }
    }

    // MARK: 桁数判断の修正: 符号と小数点を除いた数字部分の長さで判断
    // 仕様: 「-符号は桁に含めない」
    const significantDigitsLength = numString.replace(/[-.]/g, "").length;

    if (significantDigitsLength > MAX_DIGITS) {
      // toPrecision は有効数字で丸めるため、MAX_DIGITS をそのまま渡す
      // 例: 0.1234567 × 0.1 = 0.01234567
      // num.toPrecision(MAX_DIGITS) -> "1.2345670e-2" (MAX_DIGITSが8の場合)
      let scientificNotation = num.toPrecision(MAX_DIGITS);

      // 指数表記でも末尾の不要な0を再度除去（例: 1.20000e+5 -> 1.2e+5）
      // ただし toPrecision は通常不要な末尾ゼロを生成しないか、桁数に含まれる。
      // 必要であれば、正規表現を調整して適用する
      // scientificNotation = scientificNotation.replace(/(\.\d*?[1-9])0+([eE]|$)/, '$1$2'); // 末尾の0を除去するより具体的なパターン

      return scientificNotation;
    }

    return numString;
  }

  // MARK:エラー表示メソッド
  /**
   * エラー状態を設定し、ディスプレイに表示するプライベート関数
   * @param message 表示するエラーメッセージ
   */
  private setError(message: string): void {
    this.displayElement.textContent = message;
    this.isError = true;
    this.firstOperand = null; // エラー時は状態をリセットし、次の入力からやり直せるように
    this.operator = null;
    this.waitingForSecondOperand = false;
    this.calculationCompleted = false; // エラー時は完了状態ではない
    console.error(`Calculator in error state: ${message}`);
  }

  //mark:ゼロチェックメソッド
  /**
   * ゼロチェックメソッド
   * @param value
   * @returns
   */
  private isInitialZero(value: string | null): boolean {
    return (
      value === INITIAL_DISPLAY_VALUE || value === `-${INITIAL_DISPLAY_VALUE}`
    );
  }

  //MARK:表示用演算子変換メソッド
  /**
   * 表示用演算子変換メソッド
   * @param operator
   * @returns
   */
  private changeOperator(operator: string): string {
    switch (operator) {
      case "*":
        return "x";
      case "/":
        return "÷";
      default:
        return operator;
    }
  }

  // MARK: 負の符号入力の特別な処理
  // 式の開始時に '-' が押された場合 (例: -5)
  /**
   * 式の開始時に '-' が押されたか評価
   * @param currentDisplayValue
   * @returns
   */
  private isNegativeStart(currentDisplayValue: string): boolean {
    return (
      currentDisplayValue === INITIAL_DISPLAY_VALUE &&
      this.firstOperand === null &&
      this.operator === null
    );
  }
  // 演算子の直後に '-' が押された場合 (例: 5 + - )
  /**
   * 演算子の直後に '-' が押されたか評価
   * @param currentDisplayValue
   * @returns
   */
  private isNegativeAfterOperator(currentDisplayValue: string): boolean {
    return this.waitingForSecondOperand && currentDisplayValue !== "-0";
  }
  //displayを-0、値２待機・計算完了を初期化
  private applyNegativeSign(): void {
    this.displayElement.textContent = "-0";
    this.waitingForSecondOperand = false;
    this.calculationCompleted = false;
  }

  // MARK: 桁数制限（符号・小数点を含まない数字部分の桁数で判断）
  /**
   *桁数制限（符号・小数点を含まない数字部分の桁数で判断）
   * @param displayDigit
   * @returns
   */
  private limitMaxDigit(displayDigit: string | null): boolean {
    const currentText = displayDigit || "";
    const numericPartLength = currentText.replace(/[-.]/g, "").length; // 符号と小数点を除外

    if (numericPartLength >= MAX_DIGITS) {
      return true;
    } else {
      return false;
    }
  }
}

//MARK:イベントリスナー
// DOMContentLoaded イベントリスナー
// HTMLドキュメントの読み込みと解析が完了した後に実行される
document.addEventListener("DOMContentLoaded", () => {
  // MARK:ディスプレイ要素の取得
  const displayElement = document.getElementById("display-value");
  const operatorElement = document.getElementById("operator-value"); //operatorを取得
  const keyButtons = document.querySelectorAll<HTMLButtonElement>(".key"); // すべての class="key" を持つボタンを取得

  // MARK:ディスプレイ要素が存在しない場合、またはHTMLSpanElementでない場合はエラーを出力し、処理を中断
  if (!displayElement || !(displayElement instanceof HTMLSpanElement)) {
    console.error(
      'エラー: ID "display-value" の要素が見つからないか、<span>要素ではありません。電卓の初期化に失敗しました。'
    );
    return;
  }

  // MARK:Calculator クラスのインスタンスを作成
  const calculator = new Calculator(
    displayElement,
    operatorElement || undefined
  );

  // MARK:各ボタンにクリックイベントリスナーを追加
  keyButtons.forEach((button) => {
    button.addEventListener("click", () => onClicked(button));
  });

  //MARK:ボタン分岐メソッド
  function onClicked(button: HTMLButtonElement) {
    // ボタンの data-value 属性の値を取得
    const value = button.dataset.value;

    // data-value が存在しない場合は警告を出力し、処理を中断
    if (!value) {
      console.warn(
        "警告: クリックされたボタンにdata-value属性がありません。",
        button
      );
      return;
    }

    // ボタンのクラスリストに基づいて処理を分岐
    // 優先順位: equals > clear > operator > decimal > その他（数字）
    if (button.classList.contains("equals")) {
      calculator.handleEquals();
    } else if (button.classList.contains("clear")) {
      calculator.handleClear();
    } else if (button.classList.contains("operator")) {
      calculator.handleOperatorInput(value);
    } else if (button.classList.contains("decimal")) {
      calculator.handleDecimalInput();
    } else {
      // 上記のいずれにも該当しない場合は、数字ボタンとして処理
      calculator.handleNumberInput(value);
    }
  }
});
