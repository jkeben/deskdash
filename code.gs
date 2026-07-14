/**
 * DeskDash - Google Apps Script Backend (Code.gs)
 * Powered by Google Sheets
 */

function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('App')
      .setTitle("DeskDash Classroom Dashboard")
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Initialize Sheets and return current DeskDash data
 */
function getDeskDashData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  initSheetsIfNeeded(ss);
  
  return {
    dailyPlans: getDailyPlans(ss),
    deadlines: getDeadlines(ss),
    settings: getSettings(ss),
    roster: getRoster(ss)
  };
}

/**
 * Save Daily Plan by Date
 */
function saveDailyPlan(dateStr, planData) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("DailyPlans");
  var data = sheet.getDataRange().getValues();
  
  var dateColIndex = 0; // Date is Col A
  var rowIndex = -1;
  
  // Look for existing date
  for (var i = 1; i < data.length; i++) {
    var rowDate = formatDate(data[i][0]);
    if (rowDate === dateStr) {
      rowIndex = i + 1;
      break;
    }
  }
  
  var values = [
    dateStr,
    planData.objectiveTitle || "",
    planData.objectiveText || "",
    planData.agendaTitle || "",
    planData.agendaText || "",
    planData.bellworkTitle || "",
    planData.bellworkText || "",
    planData.layoutTemplate || "3-column",
    JSON.stringify(planData.cardOrder || ["objectives", "agenda", "bellwork", "importantDates"]),
    planData.importantDatesTitle || "Important Dates"
  ];
  
  if (rowIndex !== -1) {
    sheet.getRange(rowIndex, 1, 1, values.length).setValues([values]);
  } else {
    sheet.appendRow(values);
  }
  return { success: true };
}

/**
 * Save / Update a deadline
 */
function saveDeadline(deadline) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Deadlines");
  var data = sheet.getDataRange().getValues();
  
  var idColIndex = 0; // ID is Col A
  var rowIndex = -1;
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === deadline.id) {
      rowIndex = i + 1;
      break;
    }
  }
  
  var values = [
    deadline.id,
    deadline.date,
    deadline.description
  ];
  
  if (rowIndex !== -1) {
    sheet.getRange(rowIndex, 1, 1, values.length).setValues([values]);
  } else {
    sheet.appendRow(values);
  }
  return { success: true };
}

/**
 * Delete a deadline
 */
function deleteDeadline(id) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Deadlines");
  var data = sheet.getDataRange().getValues();
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      sheet.deleteRow(i + 1);
      break;
    }
  }
  return { success: true };
}

/**
 * Save Settings
 */
function saveDeskDashSettings(settings) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Settings");
  sheet.clearContents();
  sheet.appendRow(["Setting Key", "Setting Value"]);
  
  sheet.appendRow(["theme", settings.theme || "light"]);
  sheet.appendRow(["accentColor", settings.accentColor || "blue"]);
  sheet.appendRow(["defaultObjectiveTitle", settings.defaultObjectiveTitle || "Objectives"]);
  sheet.appendRow(["defaultAgendaTitle", settings.defaultAgendaTitle || "Agenda"]);
  sheet.appendRow(["defaultBellworkTitle", settings.defaultBellworkTitle || "Bellwork / Do Now"]);
  sheet.appendRow(["defaultImportantDatesTitle", settings.defaultImportantDatesTitle || "Important Dates"]);
  sheet.appendRow(["autoFullscreen", settings.autoFullscreen ? "true" : "false"]);
  sheet.appendRow(["calmMode", settings.calmMode ? "true" : "false"]);
  sheet.appendRow(["projectorMode", settings.projectorMode ? "true" : "false"]);
  sheet.appendRow(["projectorScale", String(settings.projectorScale || 2)]);
  sheet.appendRow(["studentRoster", JSON.stringify(settings.studentRoster || [])]);
  sheet.appendRow(["layoutPresets", JSON.stringify(settings.layoutPresets || {})]);
  sheet.appendRow(["noiseMeterUrl", settings.noiseMeterUrl || ""]);
  
  return { success: true };
}

/* Helper Functions */

function formatDate(dateVal) {
  if (dateVal instanceof Date) {
    return Utilities.formatDate(dateVal, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(dateVal);
}

function getDailyPlans(ss) {
  var sheet = ss.getSheetByName("DailyPlans");
  var data = sheet.getDataRange().getValues();
  var plans = {};
  
  for (var i = 1; i < data.length; i++) {
    var dateStr = formatDate(data[i][0]);
    if (!dateStr || dateStr === "Date") continue;
    
    var order = data[i][8] ? JSON.parse(data[i][8]) : ["objectives", "agenda", "bellwork", "importantDates"];
    if (order.indexOf("importantDates") === -1) order.push("importantDates");
    plans[dateStr] = {
      date: dateStr,
      objectiveTitle: data[i][1] || "",
      objectiveText: data[i][2] || "",
      agendaTitle: data[i][3] || "",
      agendaText: data[i][4] || "",
      bellworkTitle: data[i][5] || "",
      bellworkText: data[i][6] || "",
      layoutTemplate: data[i][7] || "3-column",
      cardOrder: order,
      importantDatesTitle: data[i][9] || ""
    };
  }
  return plans;
}

function getDeadlines(ss) {
  var sheet = ss.getSheetByName("Deadlines");
  var data = sheet.getDataRange().getValues();
  var deadlines = [];
  
  for (var i = 1; i < data.length; i++) {
    var id = data[i][0];
    if (!id || id === "ID") continue;
    
    deadlines.push({
      id: String(id),
      date: formatDate(data[i][1]),
      description: String(data[i][2])
    });
  }
  return deadlines;
}

function getSettings(ss) {
  var sheet = ss.getSheetByName("Settings");
  var data = sheet.getDataRange().getValues();
  var settings = {
    theme: "light",
    accentColor: "sage",
    defaultObjectiveTitle: "Objectives",
    defaultAgendaTitle: "Agenda",
    defaultBellworkTitle: "Bellwork / Do Now",
    defaultImportantDatesTitle: "Important Dates",
    autoFullscreen: false,
    calmMode: false,
    projectorMode: false,
    projectorScale: 2,
    studentRoster: [],
    layoutPresets: {},
    noiseMeterUrl: ""
  };
  
  for (var i = 1; i < data.length; i++) {
    var key = data[i][0];
    var val = data[i][1];
    if (!key) continue;
    
    if (key === "studentRoster" || key === "layoutPresets") {
      settings[key] = val ? JSON.parse(val) : (key === "studentRoster" ? [] : {});
    } else if (key === "autoFullscreen" || key === "calmMode" || key === "projectorMode") {
      settings[key] = val === "true";
    } else if (key === "projectorScale") {
      settings[key] = parseFloat(val) || 2;
    } else {
      settings[key] = val;
    }
  }
  return settings;
}

function initSheetsIfNeeded(ss) {
  var sheets = ["DailyPlans", "Deadlines", "Settings", "Roster"];
  
  // DailyPlans
  var dpSheet = ss.getSheetByName("DailyPlans");
  if (!dpSheet) {
    dpSheet = ss.insertSheet("DailyPlans");
    dpSheet.appendRow([
      "Date", "ObjectiveTitle", "ObjectiveText", 
      "AgendaTitle", "AgendaText", 
      "BellworkTitle", "BellworkText", 
      "LayoutTemplate", "CardOrder", "ImportantDatesTitle"
    ]);
  } else {
    /* Ensure the ImportantDatesTitle column exists in existing sheets */
    var headers = dpSheet.getRange(1, 1, 1, dpSheet.getLastColumn()).getValues()[0];
    if (headers.indexOf("ImportantDatesTitle") === -1) {
      dpSheet.getRange(1, dpSheet.getLastColumn() + 1).setValue("ImportantDatesTitle");
    }
  }
  
  // Deadlines
  var dlSheet = ss.getSheetByName("Deadlines");
  if (!dlSheet) {
    dlSheet = ss.insertSheet("Deadlines");
    dlSheet.appendRow(["ID", "Date", "Description"]);
  }
  
  // Settings
  var setSheet = ss.getSheetByName("Settings");
  if (!setSheet) {
    setSheet = ss.insertSheet("Settings");
    setSheet.appendRow(["Setting Key", "Setting Value"]);
    setSheet.appendRow(["theme", "light"]);
    setSheet.appendRow(["accentColor", "sage"]);
    setSheet.appendRow(["defaultObjectiveTitle", "Objectives"]);
    setSheet.appendRow(["defaultAgendaTitle", "Agenda"]);
    setSheet.appendRow(["defaultBellworkTitle", "Bellwork / Do Now"]);
    setSheet.appendRow(["defaultImportantDatesTitle", "Important Dates"]);
    setSheet.appendRow(["autoFullscreen", "false"]);
    setSheet.appendRow(["calmMode", "false"]);
    setSheet.appendRow(["projectorMode", "false"]);
    setSheet.appendRow(["projectorScale", "2"]);
    setSheet.appendRow(["studentRoster", "[]"]);
  }

  // Roster
  var rosterSheet = ss.getSheetByName("Roster");
  if (!rosterSheet) {
    rosterSheet = ss.insertSheet("Roster");
    rosterSheet.appendRow(["Student Name", "Period"]);
    // Append some default dummy data to help the teacher get started
    rosterSheet.appendRow(["Alex Smith", "Period 1"]);
    rosterSheet.appendRow(["Bella Jones", "Period 1"]);
    rosterSheet.appendRow(["Charlie Brown", "Period 2"]);
    rosterSheet.appendRow(["Diana Prince", "Period 2"]);
  }
}

/**
 * Get the current student roster list from the sheet
 */
function getRoster(ss) {
  var sheet = ss.getSheetByName("Roster");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var roster = [];
  for (var i = 1; i < data.length; i++) {
    var name = data[i][0];
    var period = data[i][1];
    if (!name) continue;
    roster.push({
      name: String(name),
      period: period ? String(period) : "General"
    });
  }
  return roster;
}

/**
 * Save / Update the entire roster sheet
 */
function saveDeskDashRoster(rosterArray) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Roster");
  if (!sheet) {
    sheet = ss.insertSheet("Roster");
  }
  sheet.clearContents();
  sheet.appendRow(["Student Name", "Period"]);
  if (rosterArray && rosterArray.length > 0) {
    var rows = rosterArray.map(function(item) {
      return [item.name || "", item.period || "General"];
    });
    sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  }
  return { success: true };
}
