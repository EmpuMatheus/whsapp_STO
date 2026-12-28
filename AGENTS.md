## Project Overview
This project is a Warehouse Management System (WHS) designed to support warehouse operations, inventory management, stock transfers, and integration with SAP Business One.

## Technology Stack
- Frontend React.js, Vite, Tailwind CSS.
- Backend Node.js, Express.js.
- Database PostgreSQL.
- ERP Integration SAP Business One HANA, SAP HANA SQL, ODBC.
- Version Control Git and GitHub.

## Development Principles
- Always inspect the existing codebase before making changes.
- Follow existing architecture, coding conventions, and naming patterns.
- Prefer simple, reusable, and maintainable solutions.
- Avoid unnecessary dependencies and architectural complexity.
- Do not modify unrelated functionality.
- Never assume database schemas, API contracts, or functions without verifying them.

## Frontend Guidelines
- Follow existing React component patterns.
- Build reusable components and maintain consistent UI behavior.
- Implement appropriate loading, error, and empty states.
- Validate user inputs.
- Ensure responsive layouts and preserve existing QRbarcode scanning functionality.

## Backend Guidelines
- Follow existing Express.js routing and controller patterns.
- Separate business logic from route definitions.
- Validate incoming requests and handle errors consistently.
- Use parameterized SQL queries.
- Never expose credentials or sensitive environment variables.
- Preserve existing API contracts unless explicitly required.

## Database Guidelines
- Inspect the existing PostgreSQL schema before modifying queries or tables.
- Maintain data consistency and relationships.
- Use transactions for operations involving multiple database changes.
- Avoid destructive database operations without approval.
- Consider backward compatibility when modifying schemas.

## SAP Integration
- Treat SAP Business One HANA as an external source system.
- Follow existing ODBC connectivity and SAP HANA SQL conventions.
- Verify stored procedure parameters and query structures.
- Map SAP fields carefully to PostgreSQL fields.
- Handle synchronization errors and prevent unintended duplicate records.

## QR Code and Barcode
- Preserve existing QR generation and scanning workflows.
- Verify browser camera permissions and scanning library compatibility.
- Handle invalid scans and unexpected results.
- Validate scanning behavior in the actual browser environment.

## AI Agent Workflow
Before implementation
1. Understand requirements and inspect relevant files.
2. Identify dependencies and potential side effects.
3. Create an implementation plan for complex tasks.
4. Break large tasks into manageable steps.

During implementation
- Follow existing project patterns.
- Make focused changes.
- Avoid unnecessary refactoring.
- Explain important technical decisions.
- Ask for clarification when requirements are ambiguous.

After implementation
1. Review modified code.
2. Check for potential regressions.
3. Run relevant tests and build checks when available.
4. Report modified files and implementation details.
5. Clearly disclose tests that could not be executed.

## Engineering Standards
Prioritize correctness, security, maintainability, and reliability over coding speed.

Always review and validate AI-generated code before considering a task complete. Never claim a test, feature, or deployment succeeded without verifying the actual result.
