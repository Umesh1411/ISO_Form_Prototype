# Campus Infrastructure Project Monitoring Web App

A from-scratch Google Apps Script web application for a 10–15 person campus infrastructure team.

## Files
- `Code.gs` — server-side logic, authorization, Sheets operations, Drive photo uploads
- `Index.html` — application structure
- `Styles.html` — responsive styling
- `JavaScript.html` — client-side behavior
- `README.txt` — setup and deployment notes

## Google Sheets tabs created by `setupApp()`
- `Users`
- `Campuses`
- `Projects`
- `ProjectUpdates`
- `ProjectConfig`
- `ActivityLog`

## Initial setup
1. Create a new Google Spreadsheet using the institutional Google account that will own the app.
2. Open **Extensions → Apps Script**.
3. Replace the default `Code.gs` with the supplied `Code.gs`.
4. Add HTML files named exactly `Index`, `Styles`, and `JavaScript` (Apps Script displays these as `Index.html`, `Styles.html`, and `JavaScript.html`) and paste in the matching contents.
5. In **Project Settings**, set the time zone to the institution's local time zone.
6. Run `setupApp()` from the Apps Script editor and approve the requested Google Sheets and Drive permissions.
7. In the newly created `Users` sheet, add your first administrator row:
   - User ID: `USR-0001`
   - Full Name: your name
   - Email: exact institutional Google account email
   - Role: `Administrator`
   - Active: `Yes`
   - Date Added: current date
8. Add the campuses to the `Campuses` sheet. Use one row per campus with:
   - Campus ID: e.g. `CAM-001`
   - Campus Name: the official campus name
   - Active: `Yes` or `No`
   - Notes: optional
   Only campuses marked `Yes` appear in the project creation dropdown.
9. Add the remaining team members to `Users`. Roles must be exactly `Administrator`, `Project Creator`, or `Team Member`; Active must be `Yes` or `No`.
10. Deploy → New deployment → Web app. Choose the deployment settings appropriate for your institution. Restrict access to your institutional Google Workspace organization.
11. Test login, project creation, update submission, photo access, and admin-only deadline changes using two or more real institutional accounts.

## Important identity and security notes
- The app uses `Session.getActiveUser().getEmail()` and denies access if Google does not provide an email. This must be tested in your actual VIT Workspace deployment before production use.
- For identity to work reliably, deploy under the institution's Workspace account and restrict access to the institution. If the email is blank in your test deployment, do not loosen the allowlist; adjust the deployment/authentication setup first.
- All sensitive operations enforce authorization on the server. Hiding buttons in the interface is not treated as security.
- Google Sheets and Drive files should be accessible only to appropriate institutional accounts. Do not make project photographs public.
- The app stores photos in a folder created in the script owner's Drive. The app stores Drive file links in the sheet; users must have permission to open those files. Share the root folder with the authorized team or use an institution-approved shared drive.
- This is a starter implementation. Before production, test error handling, file upload behavior, concurrent submissions, and Workspace policies with representative users.

## Core rules implemented
- Administrator and Project Creator can create projects.
- Every active registered user can view all projects and submit updates to any existing Project ID.
- Campus selection is required when creating a project and is validated against active rows in `Campuses`.
- Every update requires at least one photo and non-empty remarks.
- Every update records both current-stage progress (%) and overall project progress (%); the project summary/dashboard uses overall project progress.
- Vendor field is labelled “Vendor name (reference for current stage)” because vendors may differ between stages.
- The update form and photo selection area are responsive for mobile and desktop; mobile users can tap the photo area to open the camera/gallery picker supported by their device, select multiple JPG/PNG/WebP images, and review thumbnail previews before submission.
- Vendors are recorded per update because different vendors may participate at different stages.
- Only Administrator can change the official project deadline.
- Project updates are retained as separate history records.
- Project ID format: `INF-YYYY-0001`; update ID format: `UPD-YYYY-0001`.
- Photos: JPG, PNG, WebP; up to 8 per update; 5 MB maximum per photo; 15 MB combined maximum per update.

## Interactive dashboard and tracking
- Dashboard metrics recalculate when campus, status, type, or keyword filters change.
- Metric cards are clickable; selecting a metric drills into the relevant projects. Overdue and due-soon cards open the project register with the matching quick filter applied.
- The dashboard shows status counts and a project tracking table with assignee, progress, deadline, and last-updated date.
- Select any dashboard project row or **View details** to open the project detail panel and full update history, including vendors and photo links.
- The project detail panel includes a **Submit update** shortcut that preselects that project in the update form. Administrators also see the official deadline control.
- The All Projects register supports campus, status, type, and keyword filters.

## Updating an existing deployment
- Back up the spreadsheet before replacing the app files.
- If the existing `ProjectUpdates` tab uses the older single `Progress Percentage` column, the updated `setupApp()` migrates that value into `Overall Project Progress Percentage` and leaves `Stage Progress Percentage` blank for historical rows because stage-specific values were not previously collected. Run `setupApp()` once after replacing `Code.gs`; verify the two new columns before accepting live updates.
- Re-deploy the web app as a new version after updating the files.

## Notes
- The app assumes it is bound to the spreadsheet containing the six app tabs.
- Do not rename the sheets or header columns without updating the code.
- Keep a backup of the spreadsheet before changing schema or code.
