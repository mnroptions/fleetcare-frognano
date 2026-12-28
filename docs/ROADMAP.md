# Roadmap
**Version 1** (being built, see SPEC.md): one workshop, four fixed roles, small sample data. Its purpose is to prove the base: sign-in, rights, vehicles, jobs, dashboard, assistant.

**Version 2: FleetCare as a platform for many clients.** Not started.

## Principles
- **Modular:** each feature is a module with its own folder on server and client, its own tables, routes, menu entry, permissions and tests. A module can be switched off without breaking others.
- **Access is decided on the server**, in this order: signed in and active → the client's package contains the module → the role has the permission → the record belongs to the client. The menu only shows the result.
- **Data, not code:** packages, roles and menus are stored in the database and edited by a superadmin.

## Data model
| Table | Holds |
|---|---|
| `clients` | Company, status (trial, active, suspended), account manager, address, contacts |
| `modules` | key, name, menu label, icon, order (vehicles, jobs, contracts, invoices, reports, assistant, integrations) |
| `packages`, `package_modules` | Starter, Professional, Enterprise and their modules and limits (vehicles, users) |
| `subscriptions` | client, package, start, end, price, extra or removed modules for this client |
| `roles`, `role_permissions` | Roles with permissions such as `vehicles.read`, `vehicles.write`; own roles per client possible |
| `menu_access` | Hide or reorder menu entries per role or client |
| `invoices`, `payments` | Account section: amounts, due dates, status |
| `integrations`, `sync_jobs` | Connection settings, outgoing and incoming messages, retries, errors |
| `audit_log` | Who changed what and when |

## Roles
Superadmin (everything), account manager (only assigned clients: contracts, packages, invoices), admin, workshop staff, client admin (own users and vehicles), client user (read, request jobs), accountant (invoices and payments).

## Packages (proposal)
| | Starter | Professional | Enterprise |
|---|---|---|---|
| Vehicles, jobs, dashboard | yes | yes | yes |
| Vehicle limit | 25 | 150 | none |
| Reports, contracts, invoices | – | yes | yes |
| Assistant Axle | – | yes | yes |
| SAP and API access, own roles | – | – | yes |

## Sample data
60 clients of different size and package, about 1,200 vehicles (trucks, trailers, vans, buses, cars, machines), 5,000 jobs and 2,000 invoices over 24 months, 8 account managers. Always the same data from a fixed random seed. All names invented. Lists are paged and searched on the server.

## SAP
Phase 1: a connector with a clear interface, a message queue with retries, a log page, and a **simulator** that answers like SAP. It covers customers, invoices and cost centres.
Phase 2: a real SAP S/4HANA system through its OData services. This needs an SAP system, a technical user and the approval of its owner. Until then the app must label the connection "Simulator".

## Order
1. Clients, packages, modules, permissions, menu access 2. Large sample data, paging 3. Account managers and the client account section 4. Contracts and invoices 5. Reports 6. Integrations with the SAP simulator 7. Client-specific roles, audit log
