# Santa's Wish Box — Christmas 2026

A mobile-first Hindi/English Christmas wish page with Santa audio, a sleigh fly-by, a sealed mystery gift, a Santa letter, a calendar reminder, and a countdown to **25 December 2026 at 12:00 AM IST**.

## Recovery-code feature

For **new submissions after the Apps Script update**, the page creates a private recovery code such as `WISH-ABCD-EFGH-JKLM`. Visitors can enter that code on any device to retrieve their name, age, wish, and restart the countdown after a refresh.

The code is a private key: anyone who has it can see that one saved wish. Keep the Google Sheet private, and do not share or post recovery codes. Older rows do not have codes and are not recoverable through this feature.

## Publish the recovery-code update

The feature has two parts: the Apps Script backend and the GitHub Pages site. Update the backend first, then publish the site.

### 1. Update the Google Apps Script

1. Open the Google Sheet used by Santa's Wish Box. Keep its sharing access restricted to you.
2. Choose **Extensions → Apps Script**.
3. Replace the editor contents with this folder's updated `Code.gs`, then save.
4. In Apps Script, open **Deploy → Manage deployments**. Edit the existing web-app deployment, choose **New version**, and deploy it. Keep the same `/exec` URL if possible; the website is configured for the current URL.
5. Keep the web app set to **Execute as: Me** and **Who has access: Anyone** so visitors can submit and look up their own record by recovery code. The script does not provide a way to list or read the whole Sheet.

If you create a brand-new web-app deployment and its `/exec` URL changes, replace `SHEETS_ENDPOINT` in `index.html` with the new URL before publishing the website.

### 2. Publish the GitHub Pages site

Upload the updated `index.html` and the five accompanying runtime files from the update ZIP to the repository's `main` branch root, then commit. The existing images/audio/calendar files are included in the ZIP for convenience. Do not upload the ZIP as a substitute for extracting its contents.

`Code.gs` must be pasted into the Apps Script editor and deployed as described above; merely uploading it to GitHub does not update the running Apps Script web app.

### 3. Test

Submit a new test wish after both updates are live. Save the displayed code, refresh the page, enter the code in **Code se apni wish wapas dekho**, and confirm the wish and countdown return. That test submission will create a row in the Sheet. Do not use an old submission to test—the feature applies only to submissions made after the backend update.

## Data and privacy

The Google Sheet remains private. Each new row stores the submission time, name, age, wish, and recovery code. The page sends no phone number or email address. A recovery code gives access to its matching row only; keep the code private.
