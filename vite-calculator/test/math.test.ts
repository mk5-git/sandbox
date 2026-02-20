/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach } from "vitest";
import { Calculator } from "../src/main";

describe("calculator classのテスト", () => {
  let calculator: Calculator;
  let mockDisplay: HTMLSpanElement;
  let mockOperator: HTMLSpanElement;

  beforeEach(() => {
    mockDisplay = document.createElement("span");
    mockOperator = document.createElement("span");
    calculator = new Calculator(mockDisplay, mockOperator);
  });

  //MARK:計算ロジック
  it("加算が正しく行われる", () => {
    expect(calculator["performCalculation"](2, "+", 3)).toBe(5);
  });

  it("減算が正しく行われる", () => {
    expect(calculator["performCalculation"](5, "-", 2)).toBe(3);
  });

  it("乗算が正しく行われる", () => {
    expect(calculator["performCalculation"](4, "*", 3)).toBe(12);
  });

  it("除算が正しく行われる", () => {
    expect(calculator["performCalculation"](10, "/", 2)).toBe(5);
  });

  it("0除算時に 'エラー' を返す", () => {
    expect(calculator["performCalculation"](5, "/", 0)).toBe("エラー");
  });

  it("負数計算が正しく行われる", () => {
    expect(calculator["performCalculation"](-4, "*", 3)).toBe(-12);
  });

  //MARK:表示処理
  it("指数表記で返る", () => {
    const result = calculator["performCalculation"](99999999, "*", 99999999);

    // resultが"エラー"だったらテスト不能なので除外
    if (typeof result === "string") throw new Error("Unexpected error result");

    const formatted = calculator["formatResult"](result);
    expect(formatted).toMatch(/e\+/); // 指数表記にマッチするか
  });

  it("末尾の小数点以下のゼロをフォーマットする", () => {
    const formatted = calculator["formatResult"](1.5);
    expect(formatted).toBe("1.5");
  });

  //MARK: key入力
  it("初期化後に '0' が表示され各管理パラメータが初期化されている", () => {
    calculator.handleNumberInput("2");
    calculator.handleOperatorInput("+");
    calculator.handleNumberInput("3");
    calculator.handleEquals();
    calculator.initializeCalculator();
    expect(mockDisplay.textContent).toBe("0"); // 表示が初期値
    expect(calculator["firstOperand"]).toBeNull(); // 値1の初期化
    expect(calculator["operator"]).toBeNull(); // 演算子の初期化
    expect(calculator["waitingForSecondOperand"]).toBe(false); // 値2待ちフラグ初期化
    expect(calculator["isError"]).toBe(false); // エラー状態の初期化
    expect(calculator["calculationCompleted"]).toBe(false); // 計算完了フラグの初期化
    expect(mockOperator.textContent).toBe(""); // 演算子表示の初期化
  });

  it("clearKeyからinitializeを行う", () => {
    calculator.handleNumberInput("2");
    calculator.handleOperatorInput("+");
    calculator.handleNumberInput("3");
    calculator.handleEquals();
    calculator.handleClear();
    expect(mockDisplay.textContent).toBe("0"); // 表示が初期値
  });

  it("数字入力で表示が更新される", () => {
    calculator.handleNumberInput("7");
    expect(mockDisplay.textContent).toBe("7");
  });
  it("複数数字入力で表示が更新される", () => {
    calculator.initializeCalculator();
    calculator.handleNumberInput("7");
    calculator.handleNumberInput("8");
    calculator.handleNumberInput("9");
    expect(mockDisplay.textContent).toBe("789");
  });
  it("複数数字入力の桁数制限8桁が守られている", () => {
    calculator.initializeCalculator();
    calculator.handleNumberInput("1");
    calculator.handleNumberInput("2");
    calculator.handleNumberInput("3");
    calculator.handleNumberInput("4");
    calculator.handleNumberInput("5");
    calculator.handleNumberInput("6");
    calculator.handleNumberInput("7");
    calculator.handleNumberInput("8");
    calculator.handleNumberInput("9");
    expect(mockDisplay.textContent).toBe("12345678");
  });

  it("小数点が一回だけ入力できる", () => {
    calculator.initializeCalculator();
    calculator.handleDecimalInput();
    calculator.handleDecimalInput();
    expect(mockDisplay.textContent).toBe("0.");
  });

  //MARK:演算子管理
  it("演算子入力で operator が更新される", () => {
    calculator.handleOperatorInput("+");
    expect(calculator["operator"]).toBe("+");
  });

  it("演算子 → '+' は演算子上書きになる", () => {
    calculator.handleOperatorInput("*");
    calculator.handleOperatorInput("+");
    expect(calculator["operator"]).toBe("+");
  });
  it("演算子 → '-' は演算子上書きになる", () => {
    calculator.handleOperatorInput("+");
    calculator.handleOperatorInput("-");
    expect(calculator["operator"]).toBe("-");
  });
  it("演算子 → '*' は演算子上書きになる", () => {
    calculator.handleOperatorInput("+");
    calculator.handleOperatorInput("*");
    expect(calculator["operator"]).toBe("*");
  });
  it("演算子 → '/' は演算子上書きになる", () => {
    calculator.handleOperatorInput("+");
    calculator.handleOperatorInput("/");
    expect(calculator["operator"]).toBe("/");
  });

  it("同じ演算子の連続入力無効 値２の負数は無効", () => {
    calculator.handleOperatorInput("+");
    calculator.handleOperatorInput("+");
    expect(calculator["operator"]).toBe("+");
    calculator.handleOperatorInput("-");
    calculator.handleOperatorInput("-");
    expect(calculator["operator"]).toBe("-");
    calculator.handleOperatorInput("*");
    calculator.handleOperatorInput("*");
    expect(calculator["operator"]).toBe("*");
    calculator.handleOperatorInput("/");
    calculator.handleOperatorInput("/");
    expect(calculator["operator"]).toBe("/");
  });

  //MARK:負数入力
  it("初期表示 → '-' は負数入力になる", () => {
    calculator.initializeCalculator;
    calculator.handleOperatorInput("-");
    expect(mockDisplay.textContent).toBe("-0");
  });

  //計算完了後
  it("= 入力後に calculationCompleted が true", () => {
    calculator.handleNumberInput("2");
    calculator.handleOperatorInput("+");
    calculator.handleNumberInput("3");
    calculator.handleEquals();
    expect(calculator["calculationCompleted"]).toBe(true);
  });

  //MARK:特殊ケース
  it("０のみの連続入力無効", () => {
    calculator.handleNumberInput("0");
    calculator.handleNumberInput("0");
    expect(mockDisplay.textContent).toBe("0");
  });
  it("＝のみの計算無効", () => {
    calculator.handleClear();
    calculator.handleEquals();
    expect(mockDisplay.textContent).toBe("0");
  });
  it("演算子、＝のみの計算無効", () => {
    calculator.handleClear();
    calculator.handleOperatorInput("+");
    calculator.handleEquals();
    expect(mockDisplay.textContent).toBe("0");
  });

  it("'-0' 入力後に '5' 入力で '-5' に", () => {
    calculator.handleOperatorInput("-");
    calculator.handleNumberInput("5");
    expect(mockDisplay.textContent).toBe("-5");
  });
  it("'-' 入力後に '.' 入力で '-0.' に", () => {
    calculator.handleOperatorInput("-");
    calculator.handleDecimalInput();
    expect(mockDisplay.textContent).toBe("-0.");
  });
  it("'.'入力後、数値入力で小数 に", () => {
    calculator.handleDecimalInput();
    calculator.handleNumberInput("5");
    expect(mockDisplay.textContent).toBe("0.5");
  });

  it("計算完了後の数字入力で初期化される", () => {
    calculator.handleNumberInput("8");
    calculator.handleOperatorInput("-");
    calculator.handleNumberInput("5");
    calculator.handleEquals();
    calculator.handleNumberInput("9");
    expect(mockDisplay.textContent).toBe("9");
  });

  it("計算完了後の演算子入力で値２待機になる", () => {
    calculator.handleNumberInput("8");
    calculator.handleOperatorInput("-");
    calculator.handleNumberInput("5");
    calculator.handleEquals();
    calculator.handleOperatorInput("+");
    expect(calculator["waitingForSecondOperand"]).toBe(true);
  });
});
