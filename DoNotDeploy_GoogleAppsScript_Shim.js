function doPost(e) {
    // Handle manual execution
    e = e || { parameter: {}, postData: { contents: "{}" } };

    const lock = LockService.getScriptLock();
    lock.tryLock(10000);

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    let data;
    try {
        data = JSON.parse(e.postData.contents);
    } catch (error) {
        return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Invalid JSON" })).setMimeType(ContentService.MimeType.JSON);
    }

    const action = data.action || 'create'; // Default to create
    const timestamp = new Date();

    // Helper to save image
    const saveImage = (imageData, prefix) => {
        if (!imageData) return "";
        // If it's already a URL, return it as is (no change)
        if (imageData.toString().startsWith("http")) return imageData;

        try {
            const folders = DriveApp.getFoldersByName("BirdFeederImages");
            let folder;
            if (folders.hasNext()) {
                folder = folders.next();
            } else {
                folder = DriveApp.createFolder("BirdFeederImages");
            }

            const contentType = imageData.split(';')[0].split(':')[1] || 'image/jpeg';
            const cleanBase64 = imageData.split(',')[1] || imageData;
            const blob = Utilities.newBlob(Utilities.base64Decode(cleanBase64), contentType, `${prefix}_${timestamp.toISOString()}.jpg`);

            const file = folder.createFile(blob);
            file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
            return file.getUrl();
        } catch (err) {
            return "Error saving image: " + err.toString();
        }
    }
    /* 
    End of helper 
    */

    try {
        if (action === 'delete') {
            const rowIndex = parseInt(data.rowIndex);
            if (!rowIndex || rowIndex < 1) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Invalid rowIndex" })).setMimeType(ContentService.MimeType.JSON);
            }

            // Delete row
            sheet.deleteRow(rowIndex);

            return ContentService.createTextOutput(JSON.stringify({ "status": "success", "message": "Deleted successfully" })).setMimeType(ContentService.MimeType.JSON);

        } else if (action === 'edit') {
            const rowIndex = parseInt(data.rowIndex);
            if (!rowIndex || rowIndex < 1) {
                return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": "Invalid rowIndex" })).setMimeType(ContentService.MimeType.JSON);
            }

            // Update specific row
            // Columns: 1:Timestamp, 2:Date, 3:Peanuts, 4:Notes, 5:Before, 6:After
            // We update 2,3,4,5,6. We might leave timestamp alone or update it. Let's leave created timestamp alone.

            // Process images first
            const beforeUrl = saveImage(data.beforeImage, "Before");
            const afterUrl = saveImage(data.afterImage, "After");

            // Set values (1-based row, 2-based col for Date)
            // sheet.getRange(row, column, numRows, numColumns).setValues(values)
            // We want to update columns 2 to 6.
            const rowRange = sheet.getRange(rowIndex, 2, 1, 5);
            rowRange.setValues([[data.date, data.peanuts, data.notes, beforeUrl, afterUrl]]);

            return ContentService.createTextOutput(JSON.stringify({ "status": "success", "message": "Updated successfully" })).setMimeType(ContentService.MimeType.JSON);


        } else {
            // Create Mode (Append)
            const date = data.date || new Date();
            const peanuts = data.peanuts || 0;
            const notes = data.notes || "";

            const beforeUrl = saveImage(data.beforeImage, "Before");
            const afterUrl = saveImage(data.afterImage, "After");

            sheet.appendRow([timestamp, date, peanuts, notes, beforeUrl, afterUrl]);

            return ContentService.createTextOutput(JSON.stringify({
                "status": "success",
                "message": "Data saved successfully",
                "row": sheet.getLastRow()
            })).setMimeType(ContentService.MimeType.JSON);
        }
    } finally {
        // Auto-Sort: Sort by Date (Column 2) Ascending
        // We assume Row 1 is Header, so we sort from Row 2 to LastRow
        try {
            const lastRow = sheet.getLastRow();
            if (lastRow >= 2) {
                sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).sort({ column: 2, ascending: true });
            }
        } catch (e) {
            console.error("Auto-sort failed: " + e.toString());
        }

        // Ensure the lock is released
        if (lock.hasLock()) {
            lock.releaseLock();
        }
    }
}

// ⚠️ IMPORTANT: Select this function and click 'Run' to authorize permissions!
function authorizeScript() {
    // We explicitly try to create a folder to trigger the "Create/Write" permission prompt
    const testFolder = DriveApp.createFolder("TempAuthFolder");
    testFolder.setTrashed(true); // Delete it immediately
    console.log("FULL Permissions authorized! You can now use the app.");
}

function doGet(e) {
    // Handle manual execution or deployed calls
    e = e || { parameter: {} };
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const lastRow = sheet.getLastRow();

    // Return empty list if no data
    if (lastRow < 1) {
        return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);
    }

    // Check for action parameter
    const action = e.parameter.action;

    if (action === 'stats') {
        // Calculate Stats
        // Get all data (Cols 1-6)
        const data = sheet.getRange(1, 1, lastRow, 6).getValues();

        let totalTins = 0;
        let totalVisits = 0;

        data.forEach(row => {
            // Column 3 (index 2) is Peanuts
            const tins = parseFloat(row[2]);
            // Only count if tins is a valid number (skips Header row automatically)
            if (!isNaN(tins)) {
                totalTins += tins;
                totalVisits++; // Only count valid data rows as visits
            }
        });

        return ContentService.createTextOutput(JSON.stringify({
            totalTins: totalTins,
            totalVisits: totalVisits
        })).setMimeType(ContentService.MimeType.JSON);
    }

    // Default: Fetch ALL History
    // Removed 50 limit as per user request.
    const startRow = 1; // Reverted to 1: Read everything, let frontend filter header

    // Safety check just in case sheet is empty
    if (lastRow < 1) return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);

    const numRows = lastRow;

    const data = sheet.getRange(startRow, 1, numRows, 6).getValues(); // Get up to column F (6)

    // Convert to array of objects
    const history = data.map((row, index) => ({
        _rowIndex: startRow + index, // Add actual row index for editing
        timestamp: row[0],
        date: row[1],
        peanuts: row[2],
        notes: row[3],
        beforeImage: row[4],
        afterImage: row[5]
    }));
    // We do NOT reverse here if we want consistent row indices?
    // Wait, row index is calculated by `startRow + index`. Since we read from 1 to lastRow, index 0 is row 1.
    // So _rowIndex [1, 2, 3...] matches the sheet. 
    // Reversing the ARRAY for display is fine, `_rowIndex` property remains bound to the object.

    return ContentService.createTextOutput(JSON.stringify(history.reverse())).setMimeType(ContentService.MimeType.JSON);
}
