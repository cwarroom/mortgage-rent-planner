(function bootApp() {
  const calculator = window.MortgageRentCalculator;

  if (!calculator) {
    throw new Error("MortgageRentCalculator is not available.");
  }

  const RATE_KEYS = Object.keys(calculator.getMortgagePresets());
  const STOCK_KEYS = Object.keys(calculator.getStockProfiles());

  const state = calculator.getDefaultScenario();

  const elements = {
    sfRentDisplay: document.getElementById("sfRentDisplay"),
    sfHomeDisplay: document.getElementById("sfHomeDisplay"),
    sfRateDisplay: document.getElementById("sfRateDisplay"),
    comparisonHeadline: document.getElementById("comparisonHeadline"),
    summaryGrid: document.getElementById("summaryGrid"),
    detailGrid: document.getElementById("detailGrid"),
    chartCaption: document.getElementById("chartCaption"),
    netWorthChart: document.getElementById("netWorthChart"),
    sensitivityTable: document.getElementById("sensitivityTable"),
    stockProfileInfo: document.getElementById("stockProfileInfo"),
    mortgagePresetGroup: document.getElementById("mortgagePresetGroup"),
    stockProfileGroup: document.getElementById("stockProfileGroup"),
    resetDefaultsButton: document.getElementById("resetDefaultsButton"),
    fields: {
      monthlyRentRange: document.getElementById("monthlyRentRange"),
      monthlyRentInput: document.getElementById("monthlyRentInput"),
      homePriceRange: document.getElementById("homePriceRange"),
      homePriceInput: document.getElementById("homePriceInput"),
      holdYearsRange: document.getElementById("holdYearsRange"),
      holdYearsInput: document.getElementById("holdYearsInput"),
      downPaymentRange: document.getElementById("downPaymentRange"),
      downPaymentInput: document.getElementById("downPaymentInput"),
      mortgageRateInput: document.getElementById("mortgageRateInput"),
      rentGrowthInput: document.getElementById("rentGrowthInput"),
      homeAppreciationInput: document.getElementById("homeAppreciationInput"),
      propertyTaxInput: document.getElementById("propertyTaxInput"),
      insuranceInput: document.getElementById("insuranceInput"),
      maintenanceInput: document.getElementById("maintenanceInput"),
      closingCostInput: document.getElementById("closingCostInput"),
      sellingCostInput: document.getElementById("sellingCostInput"),
    },
  };

  function asPercent(rate) {
    return rate * 100;
  }

  function bindMirroredInputs(rangeElement, numberElement, stateKey, scale) {
    const multiplier = scale || 1;

    function syncFromElement(rawValue) {
      state[stateKey] = Number(rawValue) / multiplier;
      syncInputs();
      render();
    }

    rangeElement.addEventListener("input", function onRangeInput(event) {
      syncFromElement(event.target.value);
    });

    numberElement.addEventListener("input", function onNumberInput(event) {
      syncFromElement(event.target.value);
    });
  }

  function bindNumberInput(element, stateKey, scale) {
    const multiplier = scale || 1;
    element.addEventListener("input", function onInput(event) {
      state[stateKey] = Number(event.target.value) / multiplier;
      render();
    });
  }

  function syncInputs() {
    elements.fields.monthlyRentRange.value = state.monthlyRent;
    elements.fields.monthlyRentInput.value = Math.round(state.monthlyRent);
    elements.fields.homePriceRange.value = state.homePrice;
    elements.fields.homePriceInput.value = Math.round(state.homePrice);
    elements.fields.holdYearsRange.value = state.holdYears;
    elements.fields.holdYearsInput.value = Math.round(state.holdYears);
    elements.fields.downPaymentRange.value = asPercent(state.downPaymentPct);
    elements.fields.downPaymentInput.value = asPercent(state.downPaymentPct).toFixed(0);
    elements.fields.mortgageRateInput.value = asPercent(state.mortgageRate).toFixed(2);
    elements.fields.rentGrowthInput.value = asPercent(state.rentGrowthRate).toFixed(1);
    elements.fields.homeAppreciationInput.value = asPercent(state.homeAppreciationRate).toFixed(1);
    elements.fields.propertyTaxInput.value = asPercent(state.propertyTaxRate).toFixed(2);
    elements.fields.insuranceInput.value = asPercent(state.insuranceRate).toFixed(2);
    elements.fields.maintenanceInput.value = asPercent(state.maintenanceRate).toFixed(2);
    elements.fields.closingCostInput.value = asPercent(state.closingCostRate).toFixed(1);
    elements.fields.sellingCostInput.value = asPercent(state.sellingCostRate).toFixed(1);
  }

  function createSegmentedButtons(target, items, activeKey, onSelect, formatter) {
    target.innerHTML = "";

    items.forEach(function appendButton(key) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `segmented-button${key === activeKey ? " is-active" : ""}`;
      button.textContent = formatter(key);
      button.addEventListener("click", function onClick() {
        onSelect(key);
      });
      target.appendChild(button);
    });
  }

  function renderStockProfileInfo() {
    const profiles = calculator.getStockProfiles();
    elements.stockProfileInfo.innerHTML = "";

    STOCK_KEYS.forEach(function appendProfile(key) {
      const card = document.createElement("div");
      card.className = "preset-card";
      card.innerHTML = `<strong>${profiles[key].label}</strong><span>${calculator.formatPercent(
        profiles[key].annualRate,
        1
      )} annual return</span>`;
      elements.stockProfileInfo.appendChild(card);
    });
  }

  function renderHeadline(result) {
    const delta = result.comparison.netWorthDelta;
    const absoluteDelta = calculator.formatCurrency(Math.abs(delta));
    const breakEvenText =
      result.comparison.breakEvenYear === null
        ? `Owning does not catch renting within ${state.holdYears} years.`
        : `Owning breaks even around year ${result.comparison.breakEvenYear.toFixed(1)}.`;

    const winnerText =
      delta >= 0
        ? `Owning ends ahead by ${absoluteDelta} after ${state.holdYears} years.`
        : `Renting ends ahead by ${absoluteDelta} after ${state.holdYears} years.`;

    elements.comparisonHeadline.textContent = `${winnerText} ${breakEvenText}`;
  }

  function metricCard(label, value, body, emphasisClass) {
    return `
      <article class="metric-card ${emphasisClass || ""}">
        <span class="label">${label}</span>
        <strong>${value}</strong>
        <p>${body}</p>
      </article>
    `;
  }

  function renderSummary(result) {
    const delta = result.comparison.netWorthDelta;
    const winnerClass = delta >= 0 ? "emphasis-own" : "emphasis-rent";
    const gapDescription =
      result.comparison.firstMonthCostGap >= 0
        ? `${calculator.formatCurrency(result.comparison.firstMonthCostGap)} more to own in month one.`
        : `${calculator.formatCurrency(Math.abs(result.comparison.firstMonthCostGap))} less to own in month one.`;

    elements.summaryGrid.innerHTML = [
      metricCard(
        "Rent ending net worth",
        calculator.formatCurrency(result.rent.endingNetWorth),
        `Includes ${calculator.formatCurrency(result.rent.startingInvestment)} of upfront cash kept invested plus any monthly savings from renting.`,
        "emphasis-rent"
      ),
      metricCard(
        "Own ending net worth",
        calculator.formatCurrency(result.owner.endingNetWorth),
        `Includes ${calculator.formatCurrency(result.owner.netSaleProceeds)} of exit equity and ${calculator.formatCurrency(result.owner.endingInvestmentBalance)} of invested monthly surplus.`,
        "emphasis-own"
      ),
      metricCard(
        delta >= 0 ? "Owner advantage" : "Renter advantage",
        calculator.formatCurrency(Math.abs(delta)),
        gapDescription,
        winnerClass
      ),
      metricCard(
        "Break-even horizon",
        result.comparison.breakEvenYear === null ? "No break-even" : `${result.comparison.breakEvenYear.toFixed(1)} years`,
        `Measured as the first point where owner net worth is at least renter net worth.`,
        "warning"
      ),
      metricCard(
        "Starting monthly costs",
        `${calculator.formatCurrency(result.rent.firstMonthCost)} vs ${calculator.formatCurrency(result.owner.firstMonthCost)}`,
        "Rent versus own in the first month, including principal, interest, tax, insurance, and maintenance.",
        ""
      ),
      metricCard(
        "Average monthly costs",
        `${calculator.formatCurrency(result.rent.averageMonthlyCost)} vs ${calculator.formatCurrency(result.owner.averageMonthlyCost)}`,
        "Average monthly cash outflow over the selected hold period.",
        ""
      ),
    ].join("");
  }

  function renderDetails(result) {
    elements.detailGrid.innerHTML = [
      metricCard(
        "Owner equity at exit",
        calculator.formatCurrency(result.owner.netSaleProceeds),
        `${calculator.formatCurrency(result.owner.endingHomeValue)} home value less ${calculator.formatCurrency(
          result.owner.remainingMortgageBalance
        )} mortgage balance and ${calculator.formatCurrency(result.owner.saleCosts)} sale costs.`,
        "emphasis-own"
      ),
      metricCard(
        "Renter invested balance",
        calculator.formatCurrency(result.rent.endingInvestmentBalance),
        `Built from upfront cash not spent on purchase and the monthly cost gap invested at the selected stock-return profile.`,
        "emphasis-rent"
      ),
      metricCard(
        "Owner unrecoverable cost",
        calculator.formatCurrency(result.owner.totalUnrecoverableCost),
        `Closing costs, mortgage interest, property tax, insurance, maintenance, and selling costs.`,
        ""
      ),
      metricCard(
        "Rent unrecoverable cost",
        calculator.formatCurrency(result.rent.totalUnrecoverableCost),
        "Total rent paid across the hold period.",
        ""
      ),
    ].join("");
  }

  function buildPolyline(points, width, height, minValue, maxValue, leftPad, rightPad, topPad, bottomPad) {
    return points
      .map(function mapPoint(point, index) {
        const x = leftPad + ((width - leftPad - rightPad) * index) / (points.length - 1 || 1);
        const y =
          topPad + ((height - topPad - bottomPad) * (maxValue - point)) / Math.max(1, maxValue - minValue);
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ");
  }

  function renderChart(result) {
    const svg = elements.netWorthChart;
    const width = 760;
    const height = 320;
    const leftPad = 56;
    const rightPad = 24;
    const topPad = 20;
    const bottomPad = 42;
    const renterValues = result.timeSeries.map(function pluck(point) {
      return point.renterNetWorth;
    });
    const ownerValues = result.timeSeries.map(function pluck(point) {
      return point.ownerNetWorth;
    });
    const allValues = renterValues.concat(ownerValues);
    const minValue = Math.min.apply(null, allValues);
    const maxValue = Math.max.apply(null, allValues);
    const gridLines = 4;
    const xStep = Math.max(1, Math.round(result.timeSeries.length / 6));

    let markup = `<rect x="0" y="0" width="${width}" height="${height}" fill="#f7faff"></rect>`;

    for (let row = 0; row <= gridLines; row += 1) {
      const y = topPad + ((height - topPad - bottomPad) * row) / gridLines;
      const value = maxValue - ((maxValue - minValue) * row) / gridLines;
      markup += `<line x1="${leftPad}" y1="${y}" x2="${width - rightPad}" y2="${y}" stroke="var(--grid)" stroke-width="1"></line>`;
      markup += `<text x="10" y="${y + 4}" fill="var(--muted)" font-size="12">${calculator.formatCurrency(value)}</text>`;
    }

    result.timeSeries.forEach(function addXAxis(point, index) {
      if (index % xStep !== 0 && index !== result.timeSeries.length - 1) {
        return;
      }

      const x = leftPad + ((width - leftPad - rightPad) * index) / (result.timeSeries.length - 1 || 1);
      markup += `<line x1="${x}" y1="${height - bottomPad}" x2="${x}" y2="${topPad}" stroke="var(--grid)" stroke-width="1"></line>`;
      markup += `<text x="${x - 8}" y="${height - 14}" fill="var(--muted)" font-size="12">${point.year.toFixed(0)}y</text>`;
    });

    markup += `<line x1="${leftPad}" y1="${height - bottomPad}" x2="${width - rightPad}" y2="${height - bottomPad}" stroke="var(--muted)" stroke-width="1.5"></line>`;
    markup += `<polyline fill="none" stroke="var(--rent)" stroke-width="3" points="${buildPolyline(
      renterValues,
      width,
      height,
      minValue,
      maxValue,
      leftPad,
      rightPad,
      topPad,
      bottomPad
    )}"></polyline>`;
    markup += `<polyline fill="none" stroke="var(--own)" stroke-width="3" points="${buildPolyline(
      ownerValues,
      width,
      height,
      minValue,
      maxValue,
      leftPad,
      rightPad,
      topPad,
      bottomPad
    )}"></polyline>`;

    svg.innerHTML = markup;
    elements.chartCaption.textContent = `Net worth path across ${state.holdYears} years using ${calculator
      .getStockProfiles()
      [state.stockProfile].label.toLowerCase()} stock returns and a ${calculator.formatPercent(
      state.mortgageRate,
      2
    )} mortgage rate.`;
  }

  function renderSensitivity() {
    const table = elements.sensitivityTable;
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");
    const sensitivity = calculator.calculateSensitivity(state);
    const stockProfiles = calculator.getStockProfiles();

    thead.innerHTML = `
      <tr>
        <th>Mortgage rate</th>
        ${STOCK_KEYS.map(function mapKey(key) {
          return `<th>${stockProfiles[key].label}<br><span class="cell-note">${calculator.formatPercent(
            stockProfiles[key].annualRate,
            1
          )}</span></th>`;
        }).join("")}
      </tr>
    `;

    tbody.innerHTML = sensitivity
      .map(function mapRow(row) {
        return `
          <tr>
            <td><strong>${row.mortgageLabel}</strong><span class="cell-note">${calculator.formatPercent(row.annualRate, 2)}</span></td>
            ${row.outcomes
              .map(function mapOutcome(outcome) {
                const className =
                  outcome.netWorthDelta > 0 ? "positive" : outcome.netWorthDelta < 0 ? "negative" : "neutral";
                const label = outcome.netWorthDelta >= 0 ? "Own +" : "Rent +";
                return `<td class="${className}"><strong>${label}${calculator.formatCurrency(
                  Math.abs(outcome.netWorthDelta)
                )}</strong><span class="cell-note">${calculator.formatCurrency(
                  outcome.ownerEndingNetWorth
                )} vs ${calculator.formatCurrency(outcome.renterEndingNetWorth)}</span></td>`;
              })
              .join("")}
          </tr>
        `;
      })
      .join("");
  }

  function renderMeta() {
    elements.sfRentDisplay.textContent = `${calculator.formatCurrency(state.monthlyRent)}/mo`;
    elements.sfHomeDisplay.textContent = calculator.formatCurrency(state.homePrice);
    elements.sfRateDisplay.textContent = calculator.formatPercent(state.mortgageRate, 2);
  }

  function renderPresetGroups() {
    const rates = calculator.getMortgagePresets();
    createSegmentedButtons(
      elements.mortgagePresetGroup,
      RATE_KEYS,
      RATE_KEYS.find(function match(key) {
        return Math.abs(rates[key].annualRate - state.mortgageRate) < 0.0000001;
      }),
      function onSelect(key) {
        state.mortgageRate = rates[key].annualRate;
        syncInputs();
        render();
      },
      function labelForRate(key) {
        return `${rates[key].label} ${calculator.formatPercent(rates[key].annualRate, 2)}`;
      }
    );

    const profiles = calculator.getStockProfiles();
    createSegmentedButtons(
      elements.stockProfileGroup,
      STOCK_KEYS,
      state.stockProfile,
      function onSelect(key) {
        state.stockProfile = key;
        render();
      },
      function labelForProfile(key) {
        return profiles[key].label;
      }
    );
  }

  function render() {
    renderMeta();
    renderPresetGroups();
    const result = calculator.calculateComparison(state);
    renderHeadline(result);
    renderSummary(result);
    renderDetails(result);
    renderChart(result);
    renderSensitivity();
  }

  bindMirroredInputs(elements.fields.monthlyRentRange, elements.fields.monthlyRentInput, "monthlyRent", 1);
  bindMirroredInputs(elements.fields.homePriceRange, elements.fields.homePriceInput, "homePrice", 1);
  bindMirroredInputs(elements.fields.holdYearsRange, elements.fields.holdYearsInput, "holdYears", 1);
  bindMirroredInputs(elements.fields.downPaymentRange, elements.fields.downPaymentInput, "downPaymentPct", 100);

  bindNumberInput(elements.fields.mortgageRateInput, "mortgageRate", 100);
  bindNumberInput(elements.fields.rentGrowthInput, "rentGrowthRate", 100);
  bindNumberInput(elements.fields.homeAppreciationInput, "homeAppreciationRate", 100);
  bindNumberInput(elements.fields.propertyTaxInput, "propertyTaxRate", 100);
  bindNumberInput(elements.fields.insuranceInput, "insuranceRate", 100);
  bindNumberInput(elements.fields.maintenanceInput, "maintenanceRate", 100);
  bindNumberInput(elements.fields.closingCostInput, "closingCostRate", 100);
  bindNumberInput(elements.fields.sellingCostInput, "sellingCostRate", 100);

  elements.resetDefaultsButton.addEventListener("click", function onReset() {
    Object.assign(state, calculator.getDefaultScenario());
    syncInputs();
    render();
  });

  syncInputs();
  renderStockProfileInfo();
  render();
})();
