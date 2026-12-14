# OTMS Postman flows

Import `OTMS.postman_collection.json` and `OTMS Local.postman_environment.json` into Postman, then select **OTMS Local** as the active environment. The collection uses `{{baseUrl}}` (default `http://127.0.0.1:8080`) and sends bearer tokens saved by each folder's first login request.

## Before running

1. Start the backend and set `adminUsername` and `adminPassword` in your local Postman environment. Fill the other role credentials when you run their folders. Set `newUserPassword` before running the user creation requests. Keep passwords and tokens in your local environment; the exported file contains no credentials.
2. Use accounts whose temporary password has already been changed. Newly created accounts must change their temporary password through the app before their role flow can run. The login tests flag accounts still requiring a password change.
3. For a complete success path, run folders **02 Master data**, **03 Assignments**, **04 Overtime request**, **05 Production approval**, **06 General manager approval**, and **07 Final management approval** in that order. Each folder begins with a role login. You can also run a folder alone if its required IDs are already set.
4. Set `workDate` to the OT date and `reportMonth` to its `YYYY-MM` month. Set unique `departmentCode`, `employeeCode`, and `new*Username` values before rerunning create requests.

Create requests save `departmentId`, `supervisorId`, `productionManagerId`, `employeeId`, and `requestId` into the environment. If you use existing records, fill those IDs yourself. The General Manager and Management approval flows use the same `requestId` created in the OT flow.

The **08 Rejection examples** folder has one subfolder per approval stage. Set `productionRejectRequestId`, `generalManagerRejectRequestId`, or `managementRejectRequestId` to a request currently pending at that stage, then run only that subfolder. A rejection ends the request's workflow. The **11 Negative checks** folder contains intentional 400, 401, 403, and 409 responses; run it separately from the success path.

For **09 Employee Excel import**, select your local `.xlsx` file in the `file` form-data row before sending the request. Postman does not embed the workbook. The import writes to the database selected by `baseUrl`; use a test database when experimenting.

Do not run the entire collection as one sequence: the authentication folder switches roles, the rejection examples need independent requests, and the negative checks intentionally fail business operations.
