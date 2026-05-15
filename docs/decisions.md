# Decisions

Record durable decisions here so future sessions do not repeat settled debates.

### 2026-05-15 - Static single-page calculator
Context:
The repository had no app framework or package structure yet. The first feature is a self-contained financial comparison tool rather than a multi-page product.

Decision:
Implement v1 as a static HTML/CSS/JavaScript application with a pure calculator module and Node-based unit tests.

Consequences:
The app opens directly in a browser without a dev server. Financial logic can be tested independently from the UI. Introducing a framework later remains possible if the product grows beyond a single-page calculator.

### 2026-05-15 - Rent vs own comparison model
Context:
The user wants the planner to compare renting against owning in San Francisco while accounting for the stock-market return on cash preserved by renting and the equity/appreciation path of ownership.

Decision:
Use ending net worth at the selected hold period as the primary metric. Model renting as rent paid plus invested upfront cash not spent on purchase and invested monthly savings relative to ownership. Model owning as exit equity plus any invested monthly surplus when ownership is cheaper. Include 30-year fixed mortgage amortization, property tax, insurance, maintenance, purchase closing costs, and selling costs. Exclude personal income-tax deductions, PMI, HOA, and utilities from v1.

Consequences:
The model is more economically comparable than a simple monthly payment comparison and makes the opportunity-cost argument explicit without expanding into household-specific tax modeling.
