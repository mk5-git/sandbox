// 定数（再代入しない）
const MAX_DIGITS: number = 8; // 表示する数字の有効桁数（符号・小数点を含まない数字部分）
const INITIAL_DISPLAY_VALUE: string = "0";
const ERROR_MESSAGE: string = "エラー";

// Calculator クラス
class Calculator {
  private displayElement: HTMLSpanElement; // displayElement の型をより具体的に HTMLSpanElement に変更
  private firstOperand: number | null = null;
  private operator: string | null = null;
  private waitingForSecondOperand: boolean = false; // 次の数字入力が新しいオペランドを開始するか
  private isError: boolean = false; // エラー状態かどうか
  private calculationCompleted: boolean = false; // 前回の計算結果を保持し、次の計算が続くか新しい計算が始まるかを判断するためのフラグ

  /**
   * Calculator クラスのコンストラクタ
   * @param displayElement 電卓の表示エリアとなるHTML要素
   */
  constructor(displayElement: HTMLSpanElement) {
    this.displayElement = displayElement;
    this.initializeCalculator();
  }

  /**
   * 電卓の状態を初期化する
   * ディスプレイを'0'にし、すべての内部状態をリセットする
   */
  public initializeCalculator(): void {
    this.displayElement.textContent = INITIAL_DISPLAY_VALUE;
    this.firstOperand = null;
    this.operator = null;
    this.waitingForSecondOperand = false;
    this.isError = false;
    this.calculationCompleted = false;
    console.log("Calculator initialized.");
  }

  /**
   * 各ハンドラの最初でエラー状態をチェックし、必要ならリセットするヘルパーメソッド
   * @returns エラーからのリセットが行われたかどうか
   */
  private _resetIfError(): boolean {
    if (this.isError) {
      this.initializeCalculator();
      return true;
    }
    return false;
  }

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
      this.displayElement.textContent = value;
      this.waitingForSecondOperand = false;
      this.calculationCompleted = false; // 新しい数字入力で計算完了状態を解除
      console.log(`Starting new operand: ${value}`);
      return; // 処理完了
    }

    // MARK: 初期値 "0" の上書き、または負の符号後の数字入力
    // ディスプレイが "0" または "-0" の状態、かつ入力が "0" の場合は "0" のまま維持 (連続0防止)
    if (
      this.displayElement.textContent === INITIAL_DISPLAY_VALUE &&
      value === "0"
    ) {
      // "0" -> "0" または "-0" -> "-0"
      console.log("Consecutive zero input avoided.");
      return;
    }
    // ディスプレイが "0" または "-0" なら、入力された数字で上書き
    if (
      this.displayElement.textContent === INITIAL_DISPLAY_VALUE ||
      this.displayElement.textContent === "-0"
    ) {
      this.displayElement.textContent =
        (this.displayElement.textContent.startsWith("-") ? "-" : "") + value;
      console.log(
        `Overwriting initial zero/minus zero: ${this.displayElement.textContent}`
      );
      return;
    }
    // ディスプレイが "-" の場合（負の数入力中）
    if (this.displayElement.textContent === "-") {
      this.displayElement.textContent += value;
      console.log(
        `Adding to negative sign: ${this.displayElement.textContent}`
      );
      return;
    }

    // MARK: 桁数制限（符号・小数点を含まない数字部分の桁数で判断）
    const currentText = this.displayElement.textContent || "";
    const numericPartLength = currentText.replace(/[-.]/g, "").length; // 符号と小数点を除外

    if (numericPartLength >= MAX_DIGITS) {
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

    const currentDisplayValue =
      this.displayElement.textContent || INITIAL_DISPLAY_VALUE;

    // MARK: 負の符号入力の特別な処理
    if (nextOperator === "-") {
      if (
        currentDisplayValue === INITIAL_DISPLAY_VALUE &&
        this.firstOperand === null &&
        this.operator === null
      ) {
        // 式の開始時に '-' が押された場合 (例: -5)
        this.displayElement.textContent = "-";
        this.waitingForSecondOperand = false; // 次の数字入力は負数の続き
        this.calculationCompleted = false; // 演算子入力で完了状態解除
        console.log(
          `Started with negative sign: ${this.displayElement.textContent}`
        );
        return;
      } else if (this.waitingForSecondOperand && currentDisplayValue !== "-") {
        // 演算子の直後に '-' が押された場合 (例: 5 + - )
        this.displayElement.textContent = "-";
        this.waitingForSecondOperand = false; // 次の数字入力は負数の続き
        this.calculationCompleted = false; // 演算子入力で完了状態解除
        console.log(
          `Applied negative sign after operator: ${this.displayElement.textContent}`
        );
        return;
      }
      // 既にディスプレイが '-' の場合（連続 '-' 入力防止）またはその他の非典型ケース
      console.log("Ignoring redundant negative sign input.");
      return;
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
      this.operator = nextOperator;
      this.waitingForSecondOperand = true;
      this.calculationCompleted = false; // 新しい計算が始まるので完了フラグをリセット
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
          this.firstOperand,
          this.operator,
          inputValue
        );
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
    console.log(
      `Operator input: ${nextOperator}, First operand: ${this.firstOperand}`
    );
  }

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
      if (this.displayElement.textContent === "-") {
        // "-." の後に "-" が残っている場合
        this.displayElement.textContent = "-0.";
      } else {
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

  /**
   * クリアボタン（C）がクリックされたときの処理
   * 電卓の状態を完全に初期化する
   */
  public handleClear(): void {
    this.initializeCalculator();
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
    // ディスプレイが '-' だけの場合も計算しない
    if (
      this.firstOperand === null || // 最初のオペランドがない
      this.operator === null || // 演算子がない
      this.waitingForSecondOperand || // 2番目のオペランドを待っている状態（＝2番目のオペランドが未入力）
      currentDisplayValue === "-" || // ディスプレイが単独の '-'
      currentDisplayValue === "-0." // ディスプレイが単独の '-0.'
    ) {
      console.log(
        "Equals pressed without full operation, maintaining current value."
      );
      // この場合も、次の数字入力で新しい計算が始まるようにする
      this.calculationCompleted = true; // 次回数字入力でリセット
      this.waitingForSecondOperand = true; // 次の演算子入力で新しい演算子を受け入れる
      return;
    }

    const secondOperand = parseFloat(currentDisplayValue);
    const result = this.performCalculation(
      this.firstOperand,
      this.operator,
      secondOperand
    );

    if (typeof result === "string") {
      this.setError(result);
    } else {
      this.displayElement.textContent = this.formatResult(result);
      this.firstOperand = result; // 計算結果を次の演算の最初のオペランドにする
      this.operator = null; // 演算子をリセット
      this.waitingForSecondOperand = true; // 次の数字入力は新しいオペランドとして扱う
      this.calculationCompleted = true; // 計算が完了したことをマーク
    }
    console.log(`Equals pressed, Result: ${this.displayElement.textContent}`);
  }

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
    if ((operator === "/" || operator === "÷") && operand2 === 0) {
      console.error("Division by zero error: Tried to divide by 0.");
      return ERROR_MESSAGE;
    }

    let result: number;
    switch (operator) {
      case "+":
        result = operand1 + operand2;
        break;
      case "-":
        result = operand1 - operand2;
        break;
      case "*": // HTMLのdata-valueが'*'
      case "×": // 念のため、もし '×' が来る可能性があれば残す
        result = operand1 * operand2;
        break;
      case "/": // HTMLのdata-valueが'/'
      case "÷": // 念のため、もし '÷' が来る可能性があれば残す
        result = operand1 / operand2;
        break;
      default:
        console.error(`Unknown operator: ${operator}`);
        return ERROR_MESSAGE;
    }
    // 仕様: JavaScript標準のNumber型を使用。少数計算時に誤差が生じることは許容する。
    return result;
  }

  /**
   * 計算結果をディスプレイ表示用にフォーマットするプライベート関数
   * @param num フォーマットする数値
   * @returns ディスプレイに表示する文字列
   */
  private formatResult(num: number): string {
    // Infinity / NaN のチェック
    if (!Number.isFinite(num) || Number.isNaN(num)) {
      console.error(`Invalid number encountered in formatResult: ${num}`);
      return ERROR_MESSAGE;
    }

    let numString = num.toString();

    // 小数点以下の末尾の0を除去
    // 例: "1.5000" -> "1.5", "2.0" -> "2"
    if (numString.includes(".")) {
      numString = numString.replace(/\.?0+$/, "");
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

      // 'e+' を 'e' に短縮
      scientificNotation = scientificNotation.replace(/e\+/, "e");

      // 指数表記でも末尾の不要な0を再度除去（例: 1.20000e+5 -> 1.2e+5）
      // ただし toPrecision は通常不要な末尾ゼロを生成しないか、桁数に含まれる。
      // 必要であれば、正規表現を調整して適用する
      // scientificNotation = scientificNotation.replace(/(\.\d*?[1-9])0+([eE]|$)/, '$1$2'); // 末尾の0を除去するより具体的なパターン

      return scientificNotation;
    }

    return numString;
  }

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
}

// DOMContentLoaded イベントリスナー
// HTMLドキュメントの読み込みと解析が完了した後に実行される
document.addEventListener("DOMContentLoaded", () => {
  // ディスプレイ要素の取得
  const displayElement = document.getElementById("display-value");

  // ディスプレイ要素が存在しない場合、またはHTMLSpanElementでない場合はエラーを出力し、処理を中断
  if (!displayElement || !(displayElement instanceof HTMLSpanElement)) {
    console.error(
      'エラー: ID "display-value" の要素が見つからないか、<span>要素ではありません。電卓の初期化に失敗しました。'
    );
    return;
  }

  // Calculator クラスのインスタンスを作成
  const calculator = new Calculator(displayElement);

  // すべての class="key" を持つボタンを取得
  const keyButtons = document.querySelectorAll<HTMLButtonElement>(".key");

  // 各ボタンにクリックイベントリスナーを追加
  keyButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // ボタンの data-value 属性の値を取得
      const value = button.dataset.value;

      // data-value が存在しない場合は警告を出力し、処理を中断
      if (value === undefined) {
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
    });
  });
});
