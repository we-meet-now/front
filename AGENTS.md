# Repository Instructions

## Database DDL and Backend Restarts

- Never use `ddl-auto=create` or `create-drop` to apply schema changes to the user's database; preserve existing data.
- When a schema change is needed, inspect the target database and affected schema first. Prepare a non-destructive migration, obtain approval where required, apply the DDL directly to the intended database, and verify it.
- When backend source changes require a restart, tell the user which service or services to restart in IntelliJ using `ddl-auto=update`. Wait for the user to confirm the restart, then verify the affected functionality. Do not stop or restart the user's running services yourself.
