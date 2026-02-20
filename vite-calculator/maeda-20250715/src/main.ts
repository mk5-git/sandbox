// 定数（再代入しない）
const MAX_DIGITS: number = 8;
const INITIAL_DISPLAY_VALUE: string = "0";
const ERROR_MESSAGE: string = "エラー";

// Calculator クラス
class Calculator {
  private displayElement: HTMLElement;
  private firstOperand: number | null = null;
  private operator: string | null = null;
  private waitingForSecondOperand: boolean = false; // 次の数字入力が新しいオペランドを開始するか
  private isError: boolean = false; // エラー状態かどうか
  private calculationCompleted: boolean = false; // 前回の計算結果を保持し、次の計算が続くか新しい計算が始まるかを判断するためのフラグ

  /**
   * Calculator クラスのコンストラクタ
   * @param displayElement 電卓の表示エリアとなるHTML要素
   */
  constructor(displayElement: HTMLElement) {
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
    this.calculationCompleted = false; // 初期化時にリセット
    console.log("Calculator initialized.");
  }

  /**
   * 数字ボタンがクリックされたときの処理
   * @param value 入力された数字の文字列
   */
  public handleNumberInput(value: string): void {
    if (this.isError) {
      this.initializeCalculator(); // エラー状態ならリセット
    }

    // 修正点1関連: 直前の計算が完了している場合、新しい計算として開始
    if (this.calculationCompleted) {
      this.initializeCalculator(); // 完全に初期化して新しい計算を開始
      // initializeCalculator内でdisplayValueも0になるので、次の行で上書きされる
    }

    if (this.waitingForSecondOperand) {
      // 演算子の後など、次のオペランドの入力を待っている場合
      this.displayElement.textContent = value;
      this.waitingForSecondOperand = false;
    } else {
      // 現在の表示値が初期値の '0' の場合、または表示が負の符号 '-' だけの場合
      // 注: 負の数入力時は'-'の後に数字が来るので、これを含めると'-0'になることを避ける
      if (
        this.displayElement.textContent === INITIAL_DISPLAY_VALUE ||
        this.displayElement.textContent === "-"
      ) {
        if (this.displayElement.textContent === "-" && value === "0") {
          // '-0' とはしない
          this.displayElement.textContent = "-0"; // 念のため '-0' を許可するが、実際の電卓では通常は'-'の後に0は入力されない
        } else if (this.displayElement.textContent === "-" && value !== "0") {
          this.displayElement.textContent += value; // '-'の後に数字を追加
        } else {
          this.displayElement.textContent = value; // '0' を押された数字で上書き
        }
      } else {
        // 桁数制限（小数点、符号を含む8桁）
        // 符号の'-'も1文字としてカウントされるため、最大桁数を考慮
        const currentText = this.displayElement.textContent || "";
        if (currentText.length < MAX_DIGITS) {
          // 負数を含む場合はMAX_DIGITS-1にするなど、より厳密な桁数管理が必要になる可能性あり
          this.displayElement.textContent += value;
        }
      }
    }
    this.calculationCompleted = false; // 数字入力があれば計算完了状態ではない
    console.log(
      `Number input: ${value}, Current display: ${this.displayElement.textContent}`
    );
  }

  /**
   * 演算子ボタンがクリックされたときの処理
   * @param nextOperator 次に入力された演算子 ('+', '-', '*', '/')
   */
  public handleOperatorInput(nextOperator: string): void {
    if (this.isError) {
      return; // エラー状態なら演算子入力は無視
    }

    // 現在ディスプレイに表示されている値を数値に変換
    const inputValue = parseFloat(this.displayElement.textContent || "0");

    // ===== 負数の入力を許容するための修正点 =====
    // マイナス記号が負の数として入力される場合 (例: -5, 3 + -5)
    // 以下の条件で '-' を符号として扱う:
    // 1. ディスプレイが '0' または空文字列で、かつ firstOperandが設定されていない (式の開始時)
    // 2. 演算子の入力待ち状態 (waitingForSecondOperandがtrue) で '-' が押された場合 (2番目のオペランドの符号)
    if (nextOperator === "-") {
      if (
        this.displayElement.textContent === INITIAL_DISPLAY_VALUE &&
        this.firstOperand === null &&
        !this.operator
      ) {
        // 式の開始時に '-' が押された場合 (例: -5)
        this.displayElement.textContent = "-";
        this.waitingForSecondOperand = false; // 次の数字入力は負数の続き
        return;
      } else if (this.waitingForSecondOperand) {
        // 演算子の直後に '-' が押された場合 (例: 5 + - )
        this.displayElement.textContent = "-";
        this.waitingForSecondOperand = false; // 次の数字入力は負数の続き
        return;
      } else if (this.displayElement.textContent === "-") {
        // 既にディスプレイが '-' の場合 (連続 '-' 入力防止)
        return;
      }
    }
    // ============================================

    // 修正点1関連: 直前の計算結果がfirstOperandに入っていて、かつ新たなオペランドを待っていない場合
    // （つまり、結果の後に続けて演算子を押した場合は、結果をfirstOperandとして計算を続ける）
    // ただし、計算完了直後に演算子が押された場合も、結果をfirstOperandとする
    if (this.calculationCompleted && this.firstOperand !== null) {
      // 計算完了後、続けて演算子が押された場合は、結果をfirstOperandとして次の計算へ
      this.calculationCompleted = false; // 新しい計算が始まるので完了フラグをリセット
      this.waitingForSecondOperand = true; // 次の数字入力を待つ
      this.operator = nextOperator; // 演算子を更新
      console.log(
        `Continuing calculation with previous result. Operator: ${nextOperator}`
      );
      return;
    }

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
          // エラー（0除算など）の場合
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
    if (this.isError) {
      this.initializeCalculator(); // エラー状態ならリセット
    }

    // 修正点1関連: 直前の計算が完了している場合、新しい計算として開始
    if (this.calculationCompleted) {
      this.initializeCalculator(); // 完全に初期化
      this.displayElement.textContent = INITIAL_DISPLAY_VALUE; // 初期表示を0に戻す
    }

    if (this.waitingForSecondOperand) {
      // 演算子の後など、新しい数値の入力を待っている場合、"0." または "-0." から開始
      if (this.displayElement.textContent === "-") {
        this.displayElement.textContent = "-0.";
      } else {
        this.displayElement.textContent = INITIAL_DISPLAY_VALUE + ".";
      }
      this.waitingForSecondOperand = false;
      this.calculationCompleted = false;
      return;
    }

    const currentText = this.displayElement.textContent || "";
    // 同じ数値内で複数の小数点入力は1個目のみ有効
    // ディスプレイに既に小数点が含まれていない場合のみ、小数点を追加
    if (!currentText.includes(".")) {
      // 桁数制限（小数点、符号を含む8桁）
      // 符号の'-'も1文字としてカウントされるため、MAX_DIGITS-1にするなど、より厳密な桁数管理が必要になる可能性あり
      if (currentText.length < MAX_DIGITS) {
        this.displayElement.textContent += ".";
      }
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
    if (this.isError) {
      return; // エラー状態ならイコールは無視
    }
    // 数値を入力し、記号を入力する前に=ボタンが押下された場合は数値を維持して計算しない
    // 記号が押された直後に=が押された場合も、最後の数値を維持して計算しない
    // ディスプレイが '-' だけの場合も計算しない
    if (
      this.firstOperand === null ||
      this.operator === null ||
      this.waitingForSecondOperand ||
      this.displayElement.textContent === "-"
    ) {
      console.log(
        "Equals pressed without full operation or immediately after operator, maintaining current value."
      );
      // この場合も、次の数字入力で新しい計算が始まるようにする
      this.calculationCompleted = true;
      this.waitingForSecondOperand = true;
      return;
    }

    const secondOperand = parseFloat(this.displayElement.textContent || "0");
    const result = this.performCalculation(
      this.firstOperand,
      this.operator,
      secondOperand
    );

    if (typeof result === "string") {
      // エラー（0除算など）の場合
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
    if ((operator === "÷" || operator === "/") && operand2 === 0) {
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
      case "×": // HTMLのdata-valueが'×'の場合
      case "*": // HTMLのdata-valueが'*'の場合
        result = operand1 * operand2;
        break;
      case "÷": // HTMLのdata-valueが'÷'の場合
      case "/": // HTMLのdata-valueが'/'の場合
        result = operand1 / operand2;
        break;
      default:
        console.error(`Unknown operator: ${operator}`);
        return ERROR_MESSAGE; // 未知の演算子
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
    let numString = num.toString();

    // 小数点以下の末尾の0を除去
    // 例: "1.5000" -> "1.5", "2.0" -> "2"
    if (numString.includes(".")) {
      numString = numString.replace(/\.?0+$/, ""); // 小数点とそれに続く末尾の0を除去
      if (numString === "") {
        // 例えば "0.0000" が空文字列になった場合、"0" に戻す
        numString = INITIAL_DISPLAY_VALUE;
      }
    }

    // 8桁を超える場合は指数表記 (末尾0除去後に再度チェック)
    // 文字列からマイナス符号と小数点を除いた長さで桁数を判断
    // ここでのMAX_DIGITSは、符号も1桁に含む場合と含まない場合で調整が必要になる可能性があります。
    // 簡単化のため、ここでは符号も含めて文字数としています。
    if (numString.replace(".", "").length > MAX_DIGITS) {
      // replace('.', '')で小数点を無視
      // toPrecisionを使って有効数字MAX_DIGITS桁で指数表記に変換
      // 例: 0.0123456789 -> 1.2345679e-2 (有効数字8桁で四捨五入される)
      // 'e+' を 'e' に短縮 (見た目の調整)
      let scientificNotation = num.toPrecision(MAX_DIGITS).replace(/e\+/, "e");
      // 指数表記でも末尾の不要な0を再度除去する可能性があればここに追加
      if (
        scientificNotation.includes(".") &&
        !scientificNotation.includes("e")
      ) {
        scientificNotation = scientificNotation.replace(/\.?0+$/, "");
      }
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

  // ディスプレイ要素が存在しない場合はエラーを出力し、処理を中断
  if (!displayElement) {
    console.error(
      'エラー: ID "display-value" の要素が見つかりません。電卓の初期化に失敗しました。'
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
