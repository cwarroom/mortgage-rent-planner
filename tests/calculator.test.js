const test = require("node:test");
const assert = require("node:assert/strict");

const calculator = require("../src/calculator.js");

test("mortgage payment matches a standard amortization example", function () {
  const payment = calculator.mortgagePayment(100000, 0.06, 360);
  assert.ok(Math.abs(payment - 599.55) < 0.5, `expected ~599.55, got ${payment}`);
});

test("mortgage balance declines after 12 payments", function () {
  const balance = calculator.mortgageBalanceAfterMonths(100000, 0.06, 360, 12);
  assert.ok(Math.abs(balance - 98771.9) < 8, `expected ~98771.9, got ${balance}`);
});

test("san francisco defaults start with owning costing more per month", function () {
  const result = calculator.calculateComparison(calculator.getDefaultScenario());
  assert.ok(result.comparison.firstMonthCostGap > 0, "owning should start more expensive than renting");
});

test("high appreciation and longer hold can make owning win", function () {
  const result = calculator.calculateComparison({
    ...calculator.getDefaultScenario(),
    holdYears: 10,
    mortgageRate: 0.05,
    homeAppreciationRate: 0.06,
    stockProfile: "conservative",
  });

  assert.ok(result.comparison.netWorthDelta > 0, "owning should lead in this favorable ownership case");
});

test("high rates and aggressive stock returns can favor renting", function () {
  const result = calculator.calculateComparison({
    ...calculator.getDefaultScenario(),
    holdYears: 7,
    mortgageRate: 0.075,
    homeAppreciationRate: 0.02,
    stockProfile: "aggressive",
  });

  assert.ok(result.comparison.netWorthDelta < 0, "renting should lead in this favorable renting case");
});

test("sensitivity matrix returns every mortgage and stock combination", function () {
  const matrix = calculator.calculateSensitivity(calculator.getDefaultScenario());
  assert.equal(matrix.length, 3);
  matrix.forEach(function assertRow(row) {
    assert.equal(row.outcomes.length, 3);
  });
});
