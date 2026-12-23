const expressionEl = document.querySelector("#expression");
const resultEl = document.querySelector("#result");
const keypad = document.querySelector(".keypad");
const historyPanel = document.querySelector("#history-panel");
const historyScrim = document.querySelector("#history-scrim");
const historyList = document.querySelector("#history-list");

let current = "0";
let stored = null;
let operation = null;
let waitingForOperand = false;
let expression = "";
let history = JSON.parse(localStorage.getItem("calc-history") || "[]");

const symbol = {
  add: "+",
  subtract: "−",
  multiply: "×",
  divide: "÷",
};

function formatNumber(value) {
  if (!Number.isFinite(value)) return "Ошибка";

  const rounded = Number.parseFloat(value.toPrecision(12));
  const text = String(rounded);
  if (text.length <= 10) return text;

  return rounded.toExponential(5).replace("+", "");
}

function render() {
  resultEl.textContent = current;
  expressionEl.textContent = expression;
  const length = current.length;
  resultEl.style.fontSize =
    length > 12 ? "clamp(38px, 11vw, 58px)" :
    length > 9 ? "clamp(48px, 14vw, 68px)" : "";
}

function inputDigit(digit) {
  if (current === "Ошибка") reset();

  if (waitingForOperand) {
    current = digit === "." ? "0." : digit;
    waitingForOperand = false;
  } else if (digit === ".") {
    if (!current.includes(".")) current += ".";
  } else if (current === "0") {
    current = digit;
  } else if (current.replace("-", "").replace(".", "").length < 12) {
    current += digit;
  }
  render();
}

function calculate(left, right, op) {
  if (op === "add") return left + right;
  if (op === "subtract") return left - right;
  if (op === "multiply") return left * right;
  if (op === "divide") return right === 0 ? NaN : left / right;
  return right;
}

function chooseOperation(nextOperation) {
  const inputValue = Number.parseFloat(current);

  if (operation && waitingForOperand) {
    operation = nextOperation;
    expression = `${formatNumber(stored)} ${symbol[nextOperation]}`;
    render();
    return;
  }

  if (stored === null) {
    stored = inputValue;
  } else if (operation) {
    const result = calculate(stored, inputValue, operation);
    current = formatNumber(result);
    stored = result;
  }

  waitingForOperand = true;
  operation = nextOperation;
  expression = `${formatNumber(stored)} ${symbol[nextOperation]}`;
  render();
}

function equals() {
  if (!operation || stored === null) return;

  const right = Number.parseFloat(current);
  const left = stored;
  const result = calculate(left, right, operation);
  const fullExpression = `${formatNumber(left)} ${symbol[operation]} ${formatNumber(right)} =`;

  current = formatNumber(result);
  expression = fullExpression;
  addHistory(fullExpression, current);
  stored = null;
  operation = null;
  waitingForOperand = true;
  render();
}

function reset() {
  current = "0";
  stored = null;
  operation = null;
  waitingForOperand = false;
  expression = "";
  render();
}

function toggleSign() {
  if (current === "0" || current === "Ошибка") return;
  current = current.startsWith("-") ? current.slice(1) : `-${current}`;
  render();
}

function percent() {
  if (current === "Ошибка") return;
  current = formatNumber(Number.parseFloat(current) / 100);
  render();
}

function backspace() {
  if (waitingForOperand || current === "Ошибка") {
    reset();
    return;
  }
  current = current.length > 1 ? current.slice(0, -1) : "0";
  if (current === "-") current = "0";
  render();
}

function addHistory(expressionText, result) {
  history.unshift({ expression: expressionText, result });
  history = history.slice(0, 30);
  localStorage.setItem("calc-history", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  if (!history.length) {
    historyList.innerHTML = '<div class="history-empty">Пока нет вычислений</div>';
    return;
  }

  historyList.innerHTML = history.map(item => `
    <button class="history-item" type="button" data-result="${item.result}">
      <span>${item.expression}</span>
      <strong>${item.result}</strong>
    </button>
  `).join("");
}

keypad.addEventListener("click", event => {
  const key = event.target.closest("button");
  if (!key) return;

  if (key.dataset.value !== undefined) inputDigit(key.dataset.value);

  const action = key.dataset.action;
  if (action === "clear") reset();
  if (action === "backspace") backspace();
  if (action === "sign") toggleSign();
  if (action === "percent") percent();
  if (action === "equals") equals();
  if (["add", "subtract", "multiply", "divide"].includes(action)) {
    chooseOperation(action);
  }
});

document.querySelector(".history-button").addEventListener("click", () => {
  renderHistory();
  historyPanel.classList.add("open");
  historyScrim.classList.add("open");
  historyPanel.setAttribute("aria-hidden", "false");
});

function closeHistory() {
  historyPanel.classList.remove("open");
  historyScrim.classList.remove("open");
  historyPanel.setAttribute("aria-hidden", "true");
}

document.querySelector("#close-history").addEventListener("click", closeHistory);
historyScrim.addEventListener("click", closeHistory);

document.querySelector("#clear-history").addEventListener("click", () => {
  history = [];
  localStorage.removeItem("calc-history");
  renderHistory();
});

historyList.addEventListener("click", event => {
  const item = event.target.closest(".history-item");
  if (!item || item.dataset.result === "Ошибка") return;
  current = item.dataset.result;
  stored = null;
  operation = null;
  waitingForOperand = true;
  expression = "";
  closeHistory();
  render();
});

window.addEventListener("keydown", event => {
  if (/^[0-9.]$/.test(event.key)) inputDigit(event.key);
  if (event.key === "Backspace") backspace();
  if (event.key === "Escape") reset();
  if (event.key === "Enter" || event.key === "=") equals();
  if (event.key === "+") chooseOperation("add");
  if (event.key === "-") chooseOperation("subtract");
  if (event.key === "*") chooseOperation("multiply");
  if (event.key === "/") {
    event.preventDefault();
    chooseOperation("divide");
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}

render();
