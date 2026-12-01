const display = document.querySelector("#display");
const history = document.querySelector("#history");
const keys = document.querySelector("#keys");

let expression = "";
let justCalculated = false;

const operators = ["+", "−", "×", "÷", "%"];

function render() {
  display.value = expression || "0";
}

function appendValue(value) {
  if (display.value === "Error") clearCalculator();

  if (justCalculated && !operators.includes(value)) expression = "";
  justCalculated = false;

  const last = expression.slice(-1);

  if (operators.includes(value)) {
    if (!expression && value !== "−") return;
    if (operators.includes(last)) {
      expression = expression.slice(0, -1) + value;
    } else {
      expression += value;
    }
  } else if (value === ".") {
    const currentNumber = expression.split(/[+−×÷%]/).pop();
    if (currentNumber.includes(".")) return;
    expression += currentNumber === "" ? "0." : ".";
  } else {
    expression += value;
  }
  history.textContent = "Calculation in progress";
  render();
}

function clearCalculator() {
  expression = "";
  justCalculated = false;
  history.textContent = "Ready for a calculation";
  render();
}

function deleteLast() {
  if (display.value === "Error") return clearCalculator();
  expression = expression.slice(0, -1);
  justCalculated = false;
  render();
}

function toggleSign() {
  if (!expression) return;
  const match = expression.match(/(\d*\.?\d+)$/);
  if (!match) return;
  const number = match[0];
  const start = expression.length - number.length;
  const before = expression.slice(0, start);
  expression = before.endsWith("−")
    ? before.slice(0, -1) + number
    : before + "−" + number;
  render();
}

// A small recursive-descent parser avoids evaluating arbitrary JavaScript.
function evaluate(input) {
  const source = input.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  let position = 0;

  function skipSpaces() {
    while (source[position] === " ") position++;
  }

  function parseExpression() {
    let value = parseTerm();
    while (true) {
      skipSpaces();
      const op = source[position];
      if (op !== "+" && op !== "-") break;
      position++;
      const right = parseTerm();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parseUnary();
    while (true) {
      skipSpaces();
      const op = source[position];
      if (!["*", "/", "%"].includes(op)) break;
      position++;
      const right = parseUnary();
      if ((op === "/" || op === "%") && right === 0) throw new Error("Cannot divide by zero");
      if (op === "*") value *= right;
      if (op === "/") value /= right;
      if (op === "%") value %= right;
    }
    return value;
  }

  function parseUnary() {
    skipSpaces();
    if (source[position] === "+") { position++; return parseUnary(); }
    if (source[position] === "-") { position++; return -parseUnary(); }
    return parseNumber();
  }

  function parseNumber() {
    skipSpaces();
    const start = position;
    let dots = 0;
    while (/[0-9.]/.test(source[position] || "")) {
      if (source[position] === ".") dots++;
      position++;
    }
    const token = source.slice(start, position);
    if (!token || token === "." || dots > 1) throw new Error("Invalid number");
    return Number(token);
  }

  const result = parseExpression();
  skipSpaces();
  if (position !== source.length || !Number.isFinite(result)) throw new Error("Invalid calculation");
  return result;
}

function calculate() {
  if (!expression) return;
  try {
    const result = evaluate(expression);
    history.textContent = `${expression} =`;
    expression = String(Number(result.toPrecision(12)));
    justCalculated = true;
    render();
  } catch (error) {
    history.textContent = error.message || "Please check your calculation";
    display.value = "Error";
    expression = "";
    justCalculated = false;
  }
}

keys.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const { value, action } = button.dataset;
  if (value !== undefined) appendValue(value);
  if (action === "clear") clearCalculator();
  if (action === "delete") deleteLast();
  if (action === "sign") toggleSign();
  if (action === "calculate") calculate();
});

document.addEventListener("keydown", (event) => {
  const keyMap = { "*": "×", "/": "÷", "-": "−", "Enter": "=", "Backspace": "DEL", "Escape": "AC" };
  const key = keyMap[event.key] || event.key;

  if (/^[0-9.]$/.test(key) || operators.includes(key) || ["+", "−", "×", "÷", "%"].includes(key)) {
    event.preventDefault();
    appendValue(key);
  } else if (key === "=") {
    event.preventDefault();
    calculate();
  } else if (key === "DEL") {
    event.preventDefault();
    deleteLast();
  } else if (key === "AC") {
    clearCalculator();
  }
});

render();
