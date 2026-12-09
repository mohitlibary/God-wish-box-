# Recovery-code update — simple setup

The feature is for **new wishes submitted after both updates are installed**. It creates a private code like `WISH-ABCD-EFGH-JKLM`. The code can recover the wish and restart the countdown on another phone too. Keep it private: anyone with the code can see that wish's name, age, and wish.

## Do these in this order

### 1) Update the Google Apps Script first

1. Open the private Google Sheet that receives Santa's Wish Box entries.
2. Tap/click **Extensions → Apps Script**.
3. Open `Code.gs` from this update ZIP, copy all of it, replace the Apps Script editor contents, and save.
4. In Apps Script, choose **Deploy → Manage deployments**.
5. Edit the existing web-app deployment (pencil), choose **New version**, and deploy. Keep the same `/exec` URL if possible; `index.html` already uses the existing endpoint.
6. Keep **Execute as: Me** and **Who has access: Anyone**. The Sheet itself must stay private.

If you create a new deployment and its `/exec` URL is different, replace `SHEETS_ENDPOINT` in `index.html` with that new URL before uploading the website.

### 2) Upload the website files to GitHub

1. Extract this ZIP on your phone/computer.
2. Open the Wish Box repository's `main` branch root and upload the extracted website files—not the ZIP itself: `index.html`, `santa-greeting.mp3`, `jingle-bells-chimes.wav`, `santa-sleigh.png`, `santa-avatar.png`, and `christmas-countdown-reminder.ics`.
3. Commit the changes. Wait for GitHub Pages to finish publishing.

Uploading `Code.gs` to GitHub alone does **not** update Apps Script. It must be pasted into the Apps Script editor and redeployed in step 1.

### 3) Test the new flow

1. Open the published site and submit a new test wish.
2. Save or copy the recovery code shown after submission.
3. Refresh the page (or open it on another device), enter the code under **Code se apni wish wapas dekho**, and tap **Wish wapas dekho**.
4. The saved name, age, wish, and countdown should return. The test creates one row in the private Sheet; delete it afterward if you want.

Older entries do not have recovery codes. Only new submissions made after the Apps Script update can be retrieved with this feature.
