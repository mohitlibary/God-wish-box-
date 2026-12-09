/**
 * Apps Script backend for Santa's Wish Box.
 * Bind this script to a private Google Sheet; the web app accepts submissions
 * and looks up one record by its high-entropy recovery code. It never lists rows.
 */
const WISH_SHEET_NAME = "Christmas Wishes";
const MAX_NAME = 80;
const MAX_WISH = 500;
const RECOVERY_HEADER = "Recovery Code";
const RECOVERY_CODE_PATTERN = /^WISH[A-HJ-NP-Z2-9]{12}$/;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    if (raw.length > 5000) throw new Error("Submission is too large.");
    const data = JSON.parse(raw);

    // Quietly discard automated form fills from the hidden honeypot field.
    if (String(data.website || "").trim()) return json_({ ok: false });

    const name = cleanText_(data.name, MAX_NAME);
    const wish = cleanText_(data.wish, MAX_WISH);
    const age = Number(data.age);
    const recoveryCode = normalizeRecoveryCode_(data.recoveryCode);
    if (!name) throw new Error("Name is required.");
    if (!Number.isInteger(age) || age < 1 || age > 120) throw new Error("Age is invalid.");
    if (!wish) throw new Error("Wish is required.");
    // Optional for backwards compatibility while the website is being updated.
    if (data.recoveryCode && !recoveryCode) throw new Error("Recovery code is invalid.");

    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    if (!spreadsheet) throw new Error("Bind this script to the wishes spreadsheet first.");
    let sheet = spreadsheet.getSheetByName(WISH_SHEET_NAME);
    if (!sheet) sheet = spreadsheet.insertSheet(WISH_SHEET_NAME);
    const recoveryColumn = ensureRecoveryColumn_(sheet);

    // Make a repeat submission with the same code safe: do not add duplicate rows.
    if (recoveryCode) {
      const lastRow = sheet.getLastRow();
      if (lastRow >= 2) {
        const codes = sheet.getRange(2, recoveryColumn, lastRow - 1, 1).getDisplayValues();
        const existingIndex = codes.findIndex((row) => normalizeRecoveryCode_(row[0]) === recoveryCode);
        if (existingIndex !== -1) {
          const existing = sheet.getRange(existingIndex + 2, 1, 1, Math.max(4, recoveryColumn)).getDisplayValues()[0];
          const sameRecord = cleanText_(existing[1], MAX_NAME) === name
            && Number(existing[2]) === age
            && cleanText_(existing[3], MAX_WISH) === wish;
          return json_(sameRecord ? { ok: true, duplicate: true } : { ok: false, error: "Recovery code is already in use." });
        }
      }
    }

    if (sheet.getLastRow() === 0) {
      // This normally happens only for a brand-new/empty sheet.
      sheet.getRange(1, 1, 1, 5).setValues([["Submitted at (IST)", "Name", "Age", "Wish", RECOVERY_HEADER]]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, 5).setFontWeight("bold");
    }

    const row = new Array(recoveryColumn).fill("");
    row[0] = new Date();
    row[1] = safeCell_(name);
    row[2] = age;
    row[3] = safeCell_(wish);
    if (recoveryCode) row[recoveryColumn - 1] = recoveryCode;
    sheet.appendRow(row);
    return json_({ ok: true });
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    return json_({ ok: false, error: "Could not save submission." });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function doGet(e) {
  const params = e && e.parameter ? e.parameter : {};
  const callback = String(params.callback || "");
  let result;

  try {
    if (String(params.action || "") !== "lookup") {
      result = { ok: false, error: "invalid_action" };
    } else {
      const recoveryCode = normalizeRecoveryCode_(params.code);
      if (!recoveryCode) {
        result = { ok: false, error: "invalid_code" };
      } else {
        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
        const sheet = spreadsheet && spreadsheet.getSheetByName(WISH_SHEET_NAME);
        if (!sheet || sheet.getLastRow() < 2) {
          result = { ok: false, error: "not_found" };
        } else {
          const recoveryColumn = findRecoveryColumn_(sheet);
          if (!recoveryColumn) {
            result = { ok: false, error: "not_configured" };
          } else {
            const lastRow = sheet.getLastRow();
            const codes = sheet.getRange(2, recoveryColumn, lastRow - 1, 1).getDisplayValues();
            const index = codes.findIndex((row) => normalizeRecoveryCode_(row[0]) === recoveryCode);
            if (index === -1) {
              result = { ok: false, error: "not_found" };
            } else {
              const row = sheet.getRange(index + 2, 1, 1, Math.max(4, recoveryColumn)).getDisplayValues()[0];
              result = {
                ok: true,
                record: {
                  name: cleanText_(row[1], MAX_NAME),
                  age: String(row[2] || ""),
                  wish: cleanText_(row[3], MAX_WISH)
                }
              };
            }
          }
        }
      }
    }
  } catch (error) {
    console.error(error && error.stack ? error.stack : error);
    result = { ok: false, error: "lookup_failed" };
  }

  if (/^[A-Za-z_$][A-Za-z0-9_$]{0,100}$/.test(callback)) return jsonp_(callback, result);
  return json_(result);
}

function ensureRecoveryColumn_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, 5).setValues([["Submitted at (IST)", "Name", "Age", "Wish", RECOVERY_HEADER]]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 5).setFontWeight("bold");
    return 5;
  }
  const recoveryColumn = findRecoveryColumn_(sheet);
  if (recoveryColumn) return recoveryColumn;

  const nextColumn = Math.max(5, sheet.getLastColumn() + 1);
  sheet.getRange(1, nextColumn).setValue(RECOVERY_HEADER).setFontWeight("bold");
  return nextColumn;
}

function findRecoveryColumn_(sheet) {
  const lastColumn = Math.max(1, sheet.getLastColumn());
  const headers = sheet.getRange(1, 1, 1, lastColumn).getDisplayValues()[0];
  const index = headers.findIndex((value) => String(value).trim() === RECOVERY_HEADER);
  return index === -1 ? 0 : index + 1;
}

function normalizeRecoveryCode_(value) {
  const compact = String(value == null ? "" : value).toUpperCase().replace(/[\s-]/g, "");
  if (!RECOVERY_CODE_PATTERN.test(compact)) return "";
  return "WISH-" + compact.slice(4, 8) + "-" + compact.slice(8, 12) + "-" + compact.slice(12, 16);
}

function cleanText_(value, maxLength) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, maxLength);
}

function safeCell_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function json_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonp_(callback, value) {
  const serialized = JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return ContentService
    .createTextOutput(callback + "(" + serialized + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
