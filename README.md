# QuickMart Employee POS

Separate employee-facing React + Vite application for QuickMart.

## Target location

Extract this project so the files are located directly under:

`D:\QuickMart\POS-Frontend`

## Requirements

- Node.js 20+
- npm 10+
- QuickMart API Gateway and required backend services running

## Setup

```powershell
cd D:\QuickMart\POS-Frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Environment

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_POS_BASE_PATH=/pos
VITE_EMPLOYEE_AUTH_BASE_PATH=/employee-auth
```

## Included

- Separate Employee Auth login and token storage
- Role-aware navigation for ADMIN and store roles
- Super Admin dashboard shell and central-management navigation
- Store Manager dashboard shell and store-operations navigation
- POS billing screen integrated with the known POS endpoints
- Responsive QuickMart blue/pink visual theme
- Placeholder screens for management modules whose exact backend API contracts still need confirmation

## Important integration notes

1. Employee login currently sends `{ "email": "...", "password": "..." }` to `POST /employee-auth/login`.
2. The login adapter reads the confirmed Employee Auth envelope: `data.accessToken`, `data.refreshToken`, and `data.employee`.
3. After login, STORE_MANAGER and STORE_EMPLOYEE roles call `GET /pos/context`. POS Service resolves the employee assignment through its authenticated internal Store Service client and returns the assigned store context. The frontend does not hardcode store IDs. The backend remains responsible for enforcing store isolation.
4. POS calls use:
   - `GET /pos/products/stock/lookup?storeId={storeId}&code={code}`
   - `POST /pos/sales`
   - `GET /pos/sales/{saleId}`
   - `POST /pos/sales/{saleId}/items`
   - `PUT /pos/sales/{saleId}/items/{itemId}`
   - `DELETE /pos/sales/{saleId}/items/{itemId}`
   - `POST /pos/sales/{saleId}/checkout`
   - `GET /pos/sales/{saleId}/receipt`
5. UPI/card reference entry is not payment-gateway verification. Do not treat cashier-entered references as proof of payment.
6. Dashboard metric cards and management screens are intentionally marked as awaiting API integration. ADMIN, STORE_MANAGER and STORE_EMPLOYEE now receive distinct navigation; cashier navigation is simplified. No undocumented endpoints or sample business figures are presented as live data.

## Next integration milestone

Confirm the exact Employee Auth login/refresh response DTO and the Store, Employee, Product Approval, Inventory, POS sales-history and reporting API contracts. Then wire each dashboard module to its real backend endpoints.


## Role-specific workspaces (Version 5)

- ADMIN: platform dashboard with live store and employee counts from Store Service; revenue, order analytics and product-approval counts remain pending their dedicated reporting/approval APIs.
- STORE_MANAGER: store-specific dashboard shell. Sales, orders, low-stock and employee metrics require manager-scoped backend reporting endpoints.
- STORE_EMPLOYEE: cashier-focused dashboard and POS billing screen.
- POS checkout now retrieves the receipt endpoint response and offers browser printing with an 80mm thermal-paper print layout. Verify the returned receipt DTO field names and printer driver/page settings on the target thermal printer before production rollout.

No sales, revenue or inventory metrics are fabricated. Backend authorization must enforce store scoping; frontend role navigation is not a security boundary.


## Version 6 role separation

- STORE_MANAGER dashboard and navigation do not include cashier POS / in-store billing. Managers have sales history, inventory and store reports.
- POS route is restricted to STORE_EMPLOYEE (cashier) role.
- ADMIN dashboard contains platform summary and store network overview; employee-by-store and employee-by-designation breakdowns remain in the dedicated Employee Management page, not the Admin dashboard.
