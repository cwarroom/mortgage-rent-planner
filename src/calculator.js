(function initCalculator(root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.MortgageRentCalculator = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function createCalculator() {
  const RATE_PRESETS = {
    low: { label: "Low", annualRate: 0.0575 },
    base: { label: "Base", annualRate: 0.0637 },
    high: { label: "High", annualRate: 0.07 },
  };

  const STOCK_PROFILES = {
    conservative: { label: "Conservative", annualRate: 0.05 },
    base: { label: "Base", annualRate: 0.07 },
    aggressive: { label: "Aggressive", annualRate: 0.09 },
  };

  const LOCATION_PRESETS = {
    sanFrancisco: {
      city: "San Francisco, CA",
      monthlyRent: 3795,
      homePrice: 1268418,
      holdYears: 7,
      downPaymentPct: 0.2,
      mortgageRate: RATE_PRESETS.base.annualRate,
      rentGrowthRate: 0.03,
      homeAppreciationRate: 0.04,
      propertyTaxRate: 0.0118268325,
      insuranceRate: 0.0025,
      maintenanceRate: 0.01,
      closingCostRate: 0.02,
      sellingCostRate: 0.055,
      stockProfile: "base",
    },
  };

  function annualToMonthlyRate(annualRate) {
    return Math.pow(1 + annualRate, 1 / 12) - 1;
  }

  function nominalMonthlyRate(annualRate) {
    return annualRate / 12;
  }

  function normalizeCurrency(value) {
    return Number.isFinite(value) ? value : 0;
  }

  function roundCurrency(value) {
    return Math.round(value * 100) / 100;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function formatPercent(value, digits) {
    return `${(value * 100).toFixed(digits ?? 1)}%`;
  }

  function getDefaultScenario() {
    return JSON.parse(JSON.stringify(LOCATION_PRESETS.sanFrancisco));
  }

  function getStockProfile(name) {
    return STOCK_PROFILES[name] || STOCK_PROFILES.base;
  }

  function getMortgagePresets() {
    return JSON.parse(JSON.stringify(RATE_PRESETS));
  }

  function getStockProfiles() {
    return JSON.parse(JSON.stringify(STOCK_PROFILES));
  }

  function mortgagePayment(principal, annualRate, totalMonths) {
    if (principal <= 0 || totalMonths <= 0) {
      return 0;
    }

    const monthlyRate = nominalMonthlyRate(annualRate);
    if (monthlyRate === 0) {
      return principal / totalMonths;
    }

    const factor = Math.pow(1 + monthlyRate, totalMonths);
    return principal * ((monthlyRate * factor) / (factor - 1));
  }

  function mortgageBalanceAfterMonths(principal, annualRate, totalMonths, monthsElapsed) {
    let balance = principal;
    const payment = mortgagePayment(principal, annualRate, totalMonths);
    const monthlyRate = nominalMonthlyRate(annualRate);

    for (let month = 0; month < monthsElapsed; month += 1) {
      const interest = balance * monthlyRate;
      const principalPaid = Math.min(payment - interest, balance);
      balance = Math.max(0, balance - principalPaid);
    }

    return balance;
  }

  function normalizeScenario(input) {
    const base = getDefaultScenario();
    const scenario = { ...base, ...input };

    scenario.monthlyRent = Math.max(0, Number(scenario.monthlyRent));
    scenario.homePrice = Math.max(0, Number(scenario.homePrice));
    scenario.holdYears = Math.max(1, Number(scenario.holdYears));
    scenario.downPaymentPct = Math.min(1, Math.max(0, Number(scenario.downPaymentPct)));
    scenario.mortgageRate = Math.max(0, Number(scenario.mortgageRate));
    scenario.rentGrowthRate = Number(scenario.rentGrowthRate);
    scenario.homeAppreciationRate = Number(scenario.homeAppreciationRate);
    scenario.propertyTaxRate = Math.max(0, Number(scenario.propertyTaxRate));
    scenario.insuranceRate = Math.max(0, Number(scenario.insuranceRate));
    scenario.maintenanceRate = Math.max(0, Number(scenario.maintenanceRate));
    scenario.closingCostRate = Math.max(0, Number(scenario.closingCostRate));
    scenario.sellingCostRate = Math.max(0, Number(scenario.sellingCostRate));
    scenario.stockProfile = scenario.stockProfile in STOCK_PROFILES ? scenario.stockProfile : "base";

    return scenario;
  }

  function calculateComparison(input) {
    const scenario = normalizeScenario(input);
    const stockRate = getStockProfile(scenario.stockProfile).annualRate;
    const holdMonths = Math.round(scenario.holdYears * 12);
    const mortgageMonths = 30 * 12;
    const downPayment = scenario.homePrice * scenario.downPaymentPct;
    const closingCosts = scenario.homePrice * scenario.closingCostRate;
    const loanAmount = Math.max(0, scenario.homePrice - downPayment);
    const mortgagePI = mortgagePayment(loanAmount, scenario.mortgageRate, mortgageMonths);
    const stockMonthly = annualToMonthlyRate(stockRate);
    const rentMonthlyGrowth = annualToMonthlyRate(scenario.rentGrowthRate);
    const homeMonthlyGrowth = annualToMonthlyRate(scenario.homeAppreciationRate);
    const startingRenterCapital = downPayment + closingCosts;

    let currentRent = scenario.monthlyRent;
    let homeValue = scenario.homePrice;
    let mortgageBalance = loanAmount;
    let renterInvestment = startingRenterCapital;
    let ownerInvestment = 0;
    let ownerInterestPaid = 0;
    let ownerPrincipalPaid = 0;
    let ownerTaxPaid = 0;
    let ownerInsurancePaid = 0;
    let ownerMaintenancePaid = 0;
    let totalRentPaid = 0;
    let totalOwnerCashPaid = closingCosts + downPayment;
    let breakEvenMonth = null;

    const timeSeries = [
      {
        month: 0,
        year: 0,
        renterNetWorth: renterInvestment,
        ownerNetWorth: downPayment - closingCosts,
        homeValue,
      },
    ];

    for (let month = 1; month <= holdMonths; month += 1) {
      renterInvestment *= 1 + stockMonthly;
      ownerInvestment *= 1 + stockMonthly;

      const monthlyMortgageRate = nominalMonthlyRate(scenario.mortgageRate);
      const interestPaid = mortgageBalance * monthlyMortgageRate;
      const principalPaid = Math.min(Math.max(0, mortgagePI - interestPaid), mortgageBalance);
      mortgageBalance = Math.max(0, mortgageBalance - principalPaid);

      const propertyTax = (homeValue * scenario.propertyTaxRate) / 12;
      const insurance = (homeValue * scenario.insuranceRate) / 12;
      const maintenance = (homeValue * scenario.maintenanceRate) / 12;
      const ownerMonthlyOutflow = mortgagePI + propertyTax + insurance + maintenance;
      const rentMonthlyOutflow = currentRent;
      const monthlyDelta = ownerMonthlyOutflow - rentMonthlyOutflow;

      if (monthlyDelta > 0) {
        renterInvestment += monthlyDelta;
      } else if (monthlyDelta < 0) {
        ownerInvestment += Math.abs(monthlyDelta);
      }

      ownerInterestPaid += interestPaid;
      ownerPrincipalPaid += principalPaid;
      ownerTaxPaid += propertyTax;
      ownerInsurancePaid += insurance;
      ownerMaintenancePaid += maintenance;
      totalRentPaid += rentMonthlyOutflow;
      totalOwnerCashPaid += ownerMonthlyOutflow;

      homeValue *= 1 + homeMonthlyGrowth;
      currentRent *= 1 + rentMonthlyGrowth;

      const estimatedSaleCosts = homeValue * scenario.sellingCostRate;
      const ownerEquity = homeValue - estimatedSaleCosts - mortgageBalance;
      const ownerNetWorth = ownerEquity + ownerInvestment;
      const renterNetWorth = renterInvestment;

      if (breakEvenMonth === null && ownerNetWorth >= renterNetWorth) {
        breakEvenMonth = month;
      }

      timeSeries.push({
        month,
        year: month / 12,
        renterNetWorth,
        ownerNetWorth,
        homeValue,
      });
    }

    const saleCosts = homeValue * scenario.sellingCostRate;
    const netSaleProceeds = homeValue - saleCosts - mortgageBalance;
    const ownerEndingNetWorth = netSaleProceeds + ownerInvestment;
    const renterEndingNetWorth = renterInvestment;
    const netWorthDelta = ownerEndingNetWorth - renterEndingNetWorth;
    const avgMonthlyRent = totalRentPaid / holdMonths;
    const avgMonthlyOwnerCost = (totalOwnerCashPaid - closingCosts - downPayment) / holdMonths;
    const firstMonthOwnerCost =
      mortgagePI +
      (scenario.homePrice * scenario.propertyTaxRate) / 12 +
      (scenario.homePrice * scenario.insuranceRate) / 12 +
      (scenario.homePrice * scenario.maintenanceRate) / 12;

    return {
      scenario,
      assumptions: {
        mortgageRatePresets: getMortgagePresets(),
        stockProfiles: getStockProfiles(),
      },
      owner: {
        downPayment: roundCurrency(downPayment),
        closingCosts: roundCurrency(closingCosts),
        loanAmount: roundCurrency(loanAmount),
        mortgagePI: roundCurrency(mortgagePI),
        firstMonthCost: roundCurrency(firstMonthOwnerCost),
        averageMonthlyCost: roundCurrency(avgMonthlyOwnerCost),
        interestPaid: roundCurrency(ownerInterestPaid),
        principalPaid: roundCurrency(ownerPrincipalPaid),
        propertyTaxPaid: roundCurrency(ownerTaxPaid),
        insurancePaid: roundCurrency(ownerInsurancePaid),
        maintenancePaid: roundCurrency(ownerMaintenancePaid),
        totalCashPaid: roundCurrency(totalOwnerCashPaid),
        saleCosts: roundCurrency(saleCosts),
        endingHomeValue: roundCurrency(homeValue),
        remainingMortgageBalance: roundCurrency(mortgageBalance),
        netSaleProceeds: roundCurrency(netSaleProceeds),
        endingInvestmentBalance: roundCurrency(ownerInvestment),
        endingNetWorth: roundCurrency(ownerEndingNetWorth),
        totalUnrecoverableCost: roundCurrency(
          closingCosts + ownerInterestPaid + ownerTaxPaid + ownerInsurancePaid + ownerMaintenancePaid + saleCosts
        ),
      },
      rent: {
        firstMonthCost: roundCurrency(scenario.monthlyRent),
        averageMonthlyCost: roundCurrency(avgMonthlyRent),
        totalRentPaid: roundCurrency(totalRentPaid),
        endingInvestmentBalance: roundCurrency(renterInvestment),
        startingInvestment: roundCurrency(startingRenterCapital),
        endingNetWorth: roundCurrency(renterEndingNetWorth),
        totalUnrecoverableCost: roundCurrency(totalRentPaid),
      },
      comparison: {
        netWorthDelta: roundCurrency(netWorthDelta),
        firstMonthCostGap: roundCurrency(firstMonthOwnerCost - scenario.monthlyRent),
        averageMonthlyCostGap: roundCurrency(avgMonthlyOwnerCost - avgMonthlyRent),
        breakEvenMonth,
        breakEvenYear: breakEvenMonth === null ? null : roundCurrency(breakEvenMonth / 12),
      },
      timeSeries,
    };
  }

  function calculateSensitivity(input) {
    const scenario = normalizeScenario(input);
    const mortgageKeys = Object.keys(RATE_PRESETS);
    const stockKeys = Object.keys(STOCK_PROFILES);

    return mortgageKeys.map(function mapRate(mortgageKey) {
      return {
        mortgageKey,
        mortgageLabel: RATE_PRESETS[mortgageKey].label,
        annualRate: RATE_PRESETS[mortgageKey].annualRate,
        outcomes: stockKeys.map(function mapStock(stockKey) {
          const result = calculateComparison({
            ...scenario,
            mortgageRate: RATE_PRESETS[mortgageKey].annualRate,
            stockProfile: stockKey,
          });

          return {
            stockKey,
            stockLabel: STOCK_PROFILES[stockKey].label,
            annualRate: STOCK_PROFILES[stockKey].annualRate,
            netWorthDelta: result.comparison.netWorthDelta,
            ownerEndingNetWorth: result.owner.endingNetWorth,
            renterEndingNetWorth: result.rent.endingNetWorth,
          };
        }),
      };
    });
  }

  return {
    annualToMonthlyRate,
    calculateComparison,
    calculateSensitivity,
    formatCurrency,
    formatPercent,
    getDefaultScenario,
    getMortgagePresets,
    getStockProfiles,
    mortgageBalanceAfterMonths,
    mortgagePayment,
    normalizeCurrency,
  };
});
