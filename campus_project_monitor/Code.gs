/**
 * Campus Infrastructure Project Monitoring Web App
 * Backend: Google Apps Script
 * Database: Google Sheets
 * Photo storage: Google Drive
 *
 * INITIAL SETUP:
 * 1. Create a Google Spreadsheet.
 * 2. Open Extensions > Apps Script.
 * 3. Add Code.gs and the HTML files in this package.
 * 4. Run setupApp() once from the editor and authorize permissions.
 * 5. In the Users sheet, add at least one active Administrator using the exact
 *    institutional Google account email.
 * 6. Deploy as a Web app. For reliable identity, use the institution's
 *    Google Workspace accounts and restrict access to your organization.
 * 7. Test using at least two real institutional accounts before rollout.
 */

const APP = {
  SHEETS: {
    USERS: 'Users',
    CAMPUSES: 'Campuses',
    PROJECTS: 'Projects',
    UPDATES: 'ProjectUpdates',
    CONFIG: 'ProjectConfig',
    LOG: 'ActivityLog'
  },
  PROJECT_HEADERS: [
    'Project ID', 'Project Title', 'Project Type', 'Campus', 'Location',
    'Description', 'Created By', 'Created At', 'Assigned To', 'Start Date',
    'Original Deadline', 'Current Deadline', 'Priority', 'Current Status',
    'Current Progress', 'Last Updated', 'Completion Date'
  ],
  USER_HEADERS: ['User ID', 'Full Name', 'Email', 'Role', 'Active', 'Date Added'],
  CAMPUS_HEADERS: ['Campus ID', 'Campus Name', 'Active', 'Notes'],
  UPDATE_HEADERS: [
    'Update ID', 'Project ID', 'Updated By', 'Update Timestamp', 'Status',
    'Stage Progress Percentage', 'Overall Project Progress Percentage', 'Work Completed', 'Remarks', 'Vendor Name',
    'Deadline Change Request', 'Photo File IDs', 'Photo Links', 'Photo Count',
    'Update Type'
  ],
  CONFIG_HEADERS: ['Key', 'Value'],
  LOG_HEADERS: ['Timestamp', 'Actor Email', 'Action', 'Project ID', 'Details'],
  ROLES: ['Administrator', 'Project Creator', 'Team Member'],
  STATUSES: ['Not Started', 'In Progress', 'On Hold', 'Delayed', 'Completed', 'Cancelled'],
  PROJECT_TYPES: ['New Project', 'Maintenance'],
  PRIORITIES: ['Low', 'Medium', 'High', 'Critical'],
  UPDATE_TYPES: ['Progress', 'Inspection', 'Delay', 'Issue', 'Completion'],
  MAX_PHOTOS: 8,
  MAX_PHOTO_BYTES: 5 * 1024 * 1024,
  MAX_TOTAL_PHOTO_BYTES: 15 * 1024 * 1024,
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp']
};

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Campus Project Monitoring')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Run once as the spreadsheet owner. Creates tabs, headers, and a Drive folder.
 * The first Administrator must be added manually in the Users sheet afterward.
 */
function setupApp() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open this script from the target Google Sheet (Extensions > Apps Script).');

  ensureSheet_(ss, APP.SHEETS.USERS, APP.USER_HEADERS);
  ensureSheet_(ss, APP.SHEETS.CAMPUSES, APP.CAMPUS_HEADERS);
  ensureSheet_(ss, APP.SHEETS.PROJECTS, APP.PROJECT_HEADERS);
  ensureSheet_(ss, APP.SHEETS.UPDATES, APP.UPDATE_HEADERS);
  ensureSheet_(ss, APP.SHEETS.CONFIG, APP.CONFIG_HEADERS);
  ensureSheet_(ss, APP.SHEETS.LOG, APP.LOG_HEADERS);

  const config = ss.getSheetByName(APP.SHEETS.CONFIG);
  let folderId = getConfigValue_('DRIVE_ROOT_FOLDER_ID');
  if (!folderId) {
    const folder = DriveApp.createFolder('Campus Infrastructure Project Monitoring');
    folderId = folder.getId();
    setConfigValue_('DRIVE_ROOT_FOLDER_ID', folderId);
  }
  setConfigValue_('PROJECT_PREFIX', getConfigValue_('PROJECT_PREFIX') || 'INF');
  setConfigValue_('UPDATE_PREFIX', getConfigValue_('UPDATE_PREFIX') || 'UPD');
  setConfigValue_('SCHEMA_VERSION', '1');
  return 'Setup complete. Add your first active Administrator to the Users sheet.';
}

function getInitialData() {
  const user = requireUser_();
  return {
    user: { name: user.name, email: user.email, role: user.role },
    permissions: {
      canCreateProject: ['Administrator', 'Project Creator'].includes(user.role),
      canManageUsers: user.role === 'Administrator',
      canChangeDeadline: user.role === 'Administrator'
    },
    statuses: APP.STATUSES,
    projectTypes: APP.PROJECT_TYPES,
    priorities: APP.PRIORITIES,
    updateTypes: APP.UPDATE_TYPES,
    users: getActiveUsers_(),
    campuses: getActiveCampuses_(),
    dashboard: getDashboardData_(),
    projects: getProjects_()
  };
}

function getDashboardData() {
  requireUser_();
  return getDashboardData_();
}

function getProjects() {
  requireUser_();
  return getProjects_();
}

function getProjectDetails(projectId) {
  requireUser_();
  const project = findProject_(String(projectId || '').trim());
  if (!project) throw new Error('Project not found.');
  const userNames = getUserNameMap_();
  const updates = getRowsAsObjects_(APP.SHEETS.UPDATES, APP.UPDATE_HEADERS)
    .filter(r => String(r['Project ID']) === String(projectId))
    .sort((a, b) => new Date(b['Update Timestamp']) - new Date(a['Update Timestamp']))
    .map(r => ({
      ...r,
      'Updated By': displayUserName_(r['Updated By'], userNames),
      'Update Timestamp': formatDateTime_(r['Update Timestamp']),
      photos: splitLinks_(r['Photo Links'])
    }));
  return { project: formatProject_(project, userNames), updates: updates };
}

function createProject(payload) {
  const user = requireUser_();
  requireRole_(user, ['Administrator', 'Project Creator']);
  payload = payload || {};

  const title = requiredText_(payload.title, 'Project title');
  const description = requiredText_(payload.description, 'Project description');
  const projectType = oneOf_(payload.projectType, APP.PROJECT_TYPES, 'Project type');
  const campus = requiredText_(payload.campus, 'Campus');
  const validCampus = getActiveCampuses_().some(c => c.name === campus);
  if (!validCampus) throw new Error('Select an active campus from the Campuses sheet.');
  const assignedTo = String(payload.assignedTo || '').trim().toLowerCase();
  const assignee = getUserByEmail_(assignedTo);
  if (!assignee || !isActive_(assignee.Active)) throw new Error('Select an active registered assignee.');
  const priority = oneOf_(payload.priority || 'Medium', APP.PRIORITIES, 'Priority');
  const startDate = parseDateOnly_(payload.startDate, 'Start date', true);
  const deadline = parseDateOnly_(payload.deadline, 'Deadline', false);
  if (startDate && deadline && deadline < startDate) throw new Error('Deadline cannot be earlier than the start date.');

  const id = nextId_('PROJECT');
  const now = new Date();
  const row = [
    id, title, projectType, campus, cleanText_(payload.location),
    description, user.email, now, assignedTo, startDate || '',
    deadline, deadline, priority, 'Not Started', 0, now, ''
  ];
  appendObjectRow_(APP.SHEETS.PROJECTS, APP.PROJECT_HEADERS, row);
  logAction_(user.email, 'PROJECT_CREATED', id, 'Created project: ' + title);
  return { success: true, projectId: id, message: 'Project created successfully.' };
}

/**
 * Any active registered team member can submit an update to any existing project.
 * At least one valid photo and non-empty remarks are mandatory.
 */
function submitProjectUpdate(payload) {
  const user = requireUser_();
  payload = payload || {};
  const projectId = requiredText_(payload.projectId, 'Project ID');
  const project = findProject_(projectId);
  if (!project) throw new Error('Select an existing Project ID.');

  const remarks = requiredText_(payload.remarks, 'Remarks');
  const workCompleted = requiredText_(payload.workCompleted, 'Work completed / progress details');
  const status = oneOf_(payload.status, APP.STATUSES, 'Status');
  const stageProgress = Number(payload.stageProgress);
  const overallProgress = Number(payload.overallProgress);
  if (!Number.isFinite(stageProgress) || stageProgress < 0 || stageProgress > 100) {
    throw new Error('Current-stage progress must be a number from 0 to 100.');
  }
  if (!Number.isFinite(overallProgress) || overallProgress < 0 || overallProgress > 100) {
    throw new Error('Overall project progress must be a number from 0 to 100.');
  }
  const updateType = oneOf_(payload.updateType || 'Progress', APP.UPDATE_TYPES, 'Update type');
  const vendorName = cleanText_(payload.vendorName);
  const deadlineRequest = cleanText_(payload.deadlineRequest);
  const photos = Array.isArray(payload.photos) ? payload.photos : [];
  if (!photos.length) throw new Error('At least one photograph is required for every update.');
  if (photos.length > APP.MAX_PHOTOS) throw new Error('You can upload up to ' + APP.MAX_PHOTOS + ' photos per update.');
  const totalPhotoBytes = photos.reduce((sum, p) => sum + Math.floor((String((p && p.data) || '').split(',').pop().length * 3) / 4), 0);
  if (totalPhotoBytes > APP.MAX_TOTAL_PHOTO_BYTES) throw new Error('The combined photo size must be 15 MB or less.');

  const rootId = getConfigValue_('DRIVE_ROOT_FOLDER_ID');
  if (!rootId) throw new Error('Drive folder is not configured. Ask the administrator to run setupApp().');

  let uploaded = [];
  try {
    const projectFolder = getOrCreateFolder_(DriveApp.getFolderById(rootId), projectId);
    const updateId = nextId_('UPDATE');
    const updateFolder = projectFolder.createFolder(updateId);
    photos.forEach((p, i) => {
      validatePhoto_(p);
      const bytes = Utilities.base64Decode(String(p.data).split(',').pop());
      const blob = Utilities.newBlob(bytes, p.mimeType, safeFileName_(p.name || ('photo-' + (i + 1))));
      const file = updateFolder.createFile(blob);
      uploaded.push(file);
    });

    const now = new Date();
    const fileIds = uploaded.map(f => f.getId()).join(',');
    const links = uploaded.map(f => f.getUrl()).join('\n');
    appendObjectRow_(APP.SHEETS.UPDATES, APP.UPDATE_HEADERS, [
      updateId, projectId, user.email, now, status, stageProgress, overallProgress, workCompleted, remarks,
      vendorName, deadlineRequest, fileIds, links, uploaded.length, updateType
    ]);

    // Only latest reported status/progress are copied to the summary record.
    // Deadline remains unchanged; only an Administrator can change it.
    updateProjectSummary_(projectId, status, overallProgress, now);
    logAction_(user.email, 'PROJECT_UPDATE_SUBMITTED', projectId,
      updateId + '; photos=' + uploaded.length + '; status=' + status + '; stageProgress=' + stageProgress + '; overallProgress=' + overallProgress);
    return { success: true, updateId: updateId, message: 'Project update submitted successfully.' };
  } catch (err) {
    uploaded.forEach(f => {
      try { f.setTrashed(true); } catch (_) {}
    });
    throw err;
  }
}

function changeProjectDeadline(payload) {
  const user = requireUser_();
  requireRole_(user, ['Administrator']);
  const projectId = requiredText_(payload && payload.projectId, 'Project ID');
  const deadline = parseDateOnly_(payload && payload.deadline, 'New deadline', false);
  const project = findProject_(projectId);
  if (!project) throw new Error('Project not found.');

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP.SHEETS.PROJECTS);
  const row = project._row;
  const oldDeadline = project['Current Deadline'];
  sheet.getRange(row, APP.PROJECT_HEADERS.indexOf('Current Deadline') + 1).setValue(deadline);
  sheet.getRange(row, APP.PROJECT_HEADERS.indexOf('Last Updated') + 1).setValue(new Date());
  logAction_(user.email, 'DEADLINE_CHANGED', projectId,
    'Old=' + formatDateOnly_(oldDeadline) + '; New=' + formatDateOnly_(deadline));
  return { success: true, message: 'Project deadline updated.' };
}

function addOrUpdateUser(payload) {
  const actor = requireUser_();
  requireRole_(actor, ['Administrator']);
  payload = payload || {};
  const name = requiredText_(payload.name, 'Full name');
  const email = requiredText_(payload.email, 'Email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.');
  const role = oneOf_(payload.role, APP.ROLES, 'Role');
  const active = payload.active === false ? 'No' : 'Yes';
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP.SHEETS.USERS);
  const rows = getRowsAsObjects_(APP.SHEETS.USERS, APP.USER_HEADERS);
  const existing = rows.find(r => String(r.Email).toLowerCase() === email);
  if (existing) {
    const r = existing._row;
    sheet.getRange(r, 2, 1, 4).setValues([[name, email, role, active]]);
    logAction_(actor.email, 'USER_UPDATED', '', email + '; role=' + role + '; active=' + active);
    return { success: true, message: 'User updated.' };
  }
  appendObjectRow_(APP.SHEETS.USERS, APP.USER_HEADERS, [
    nextId_('USER'), name, email, role, active, new Date()
  ]);
  logAction_(actor.email, 'USER_ADDED', '', email + '; role=' + role);
  return { success: true, message: 'User added.' };
}

function getAdminData() {
  const user = requireUser_();
  requireRole_(user, ['Administrator']);
  return {
    users: getRowsAsObjects_(APP.SHEETS.USERS, APP.USER_HEADERS)
      .map(r => ({ name: r['Full Name'], email: r.Email, role: r.Role, active: r.Active, userId: r['User ID'] })),
    logs: getRowsAsObjects_(APP.SHEETS.LOG, APP.LOG_HEADERS).slice(-100).reverse()
      .map(r => ({ timestamp: formatDateTime_(r.Timestamp), actor: displayUserName_(r['Actor Email']), action: r.Action, projectId: r['Project ID'], details: r.Details }))
  };
}

/* -------------------------- Internal helpers -------------------------- */

function requireUser_() {
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  if (!email) {
    throw new Error('Your Google account email could not be identified. Deploy using your institutional Google Workspace account, restrict access to your organization, and test the deployment settings.');
  }
  const record = getUserByEmail_(email);
  if (!record || !isActive_(record.Active)) {
    throw new Error('Access denied. Your institutional email is not registered as an active user. Contact the application administrator.');
  }
  return { email: email, name: String(record['Full Name'] || email), role: String(record.Role || 'Team Member') };
}

function requireRole_(user, roles) {
  if (!roles.includes(user.role)) throw new Error('You do not have permission to perform this action.');
}

function getUserByEmail_(email) {
  if (!email) return null;
  return getRowsAsObjects_(APP.SHEETS.USERS, APP.USER_HEADERS)
    .find(r => String(r.Email || '').trim().toLowerCase() === String(email).trim().toLowerCase()) || null;
}

function getActiveUsers_() {
  return getRowsAsObjects_(APP.SHEETS.USERS, APP.USER_HEADERS)
    .filter(r => isActive_(r.Active))
    .map(r => ({ name: String(r['Full Name']), email: String(r.Email), role: String(r.Role) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function getActiveCampuses_() {
  return getRowsAsObjects_(APP.SHEETS.CAMPUSES, APP.CAMPUS_HEADERS)
    .filter(r => isActive_(r.Active))
    .map(r => ({ id: String(r['Campus ID'] || ''), name: String(r['Campus Name'] || '') }))
    .filter(c => c.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

function isActive_(value) {
  return String(value).toLowerCase() === 'yes' || value === true;
}

function getDashboardData_() {
  const projects = getProjects_();
  const now = new Date();
  const valid = projects.filter(p => p.status !== 'Cancelled');
  return {
    total: projects.length,
    newProjects: projects.filter(p => p.type === 'New Project').length,
    maintenance: projects.filter(p => p.type === 'Maintenance').length,
    notStarted: projects.filter(p => p.status === 'Not Started').length,
    inProgress: projects.filter(p => p.status === 'In Progress').length,
    completed: projects.filter(p => p.status === 'Completed').length,
    overdue: valid.filter(p => p.status !== 'Completed' && p.deadline && new Date(p.deadline + 'T23:59:59') < now).length,
    dueSoon: valid.filter(p => !['Completed', 'Cancelled'].includes(p.status) && p.deadline &&
      new Date(p.deadline + 'T00:00:00') >= new Date(now.getFullYear(), now.getMonth(), now.getDate()) &&
      new Date(p.deadline + 'T00:00:00') <= new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)).length
  };
}

function getProjects_() {
  const userNames = getUserNameMap_();
  return getRowsAsObjects_(APP.SHEETS.PROJECTS, APP.PROJECT_HEADERS)
    .map(r => formatProject_(r, userNames))
    .sort((a, b) => (b.createdAtRaw || 0) - (a.createdAtRaw || 0))
    .map(p => {
      delete p.createdAtRaw;
      return p;
    });
}

function formatProject_(r, userNames) {
  const deadline = r['Current Deadline'];
  const status = String(r['Current Status'] || 'Not Started');
  const deadlineDate = deadline ? new Date(deadline) : null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = deadlineDate ? new Date(deadlineDate) : null;
  if (d) d.setHours(0, 0, 0, 0);
  const overdue = !!(d && d < today && !['Completed', 'Cancelled'].includes(status));
  return {
    id: String(r['Project ID'] || ''),
    title: String(r['Project Title'] || ''),
    type: String(r['Project Type'] || ''),
    campus: String(r.Campus || ''),
    location: String(r.Location || ''),
    description: String(r.Description || ''),
    createdBy: displayUserName_(r['Created By'], userNames),
    createdAt: formatDateTime_(r['Created At']),
    createdAtRaw: r['Created At'] ? new Date(r['Created At']).getTime() : 0,
    assignedTo: displayUserName_(r['Assigned To'], userNames),
    startDate: formatDateOnly_(r['Start Date']),
    originalDeadline: formatDateOnly_(r['Original Deadline']),
    deadline: formatDateOnly_(deadline),
    priority: String(r.Priority || 'Medium'),
    status: status,
    progress: Number(r['Current Progress'] || 0),
    lastUpdated: formatDateTime_(r['Last Updated']),
    completionDate: formatDateOnly_(r['Completion Date']),
    overdue: overdue
  };
}

function getUserNameMap_() {
  const map = {};
  getRowsAsObjects_(APP.SHEETS.USERS, APP.USER_HEADERS).forEach(r => {
    const email = String(r.Email || '').trim().toLowerCase();
    const name = String(r['Full Name'] || '').trim();
    if (email && name) map[email] = name;
  });
  return map;
}

function displayUserName_(emailOrName, userNames) {
  const raw = String(emailOrName || '').trim();
  if (!raw) return '';
  const key = raw.toLowerCase();
  const map = userNames || getUserNameMap_();
  // Keep legacy records readable: if the value is a registered email, show its
  // Full Name from Users; otherwise preserve the existing value as a fallback.
  return map[key] || raw;
}

function findProject_(projectId) {
  return getRowsAsObjects_(APP.SHEETS.PROJECTS, APP.PROJECT_HEADERS)
    .find(r => String(r['Project ID']) === String(projectId)) || null;
}

function updateProjectSummary_(projectId, status, progress, now) {
  const project = findProject_(projectId);
  if (!project) throw new Error('Project not found.');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP.SHEETS.PROJECTS);
  sheet.getRange(project._row, APP.PROJECT_HEADERS.indexOf('Current Status') + 1).setValue(status);
  sheet.getRange(project._row, APP.PROJECT_HEADERS.indexOf('Current Progress') + 1).setValue(progress);
  sheet.getRange(project._row, APP.PROJECT_HEADERS.indexOf('Last Updated') + 1).setValue(now);
  const completionCol = APP.PROJECT_HEADERS.indexOf('Completion Date') + 1;
  if (status === 'Completed') sheet.getRange(project._row, completionCol).setValue(now);
}

function nextId_(kind) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const props = PropertiesService.getScriptProperties();
    const year = new Date().getFullYear();
    const key = kind + '_SEQ_' + year;
    let seq = Number(props.getProperty(key) || 0);
    // Reconcile against existing records if script properties were reset.
    const sheetName = kind === 'PROJECT' ? APP.SHEETS.PROJECTS : kind === 'UPDATE' ? APP.SHEETS.UPDATES : APP.SHEETS.USERS;
    const header = kind === 'PROJECT' ? 'Project ID' : kind === 'UPDATE' ? 'Update ID' : 'User ID';
    const prefix = kind === 'PROJECT' ? (getConfigValue_('PROJECT_PREFIX') || 'INF') :
      kind === 'UPDATE' ? (getConfigValue_('UPDATE_PREFIX') || 'UPD') : 'USR';
    const values = getRowsAsObjects_(sheetName, kind === 'PROJECT' ? APP.PROJECT_HEADERS : kind === 'UPDATE' ? APP.UPDATE_HEADERS : APP.USER_HEADERS);
    const yearPrefix = kind === 'USER' ? prefix + '-' : prefix + '-' + year + '-';
    values.forEach(r => {
      const id = String(r[header] || '');
      if (id.startsWith(yearPrefix)) {
        const n = Number(id.split('-').pop());
        if (Number.isFinite(n)) seq = Math.max(seq, n);
      }
    });
    seq++;
    props.setProperty(key, String(seq));
    return yearPrefix + String(seq).padStart(4, '0');
  } finally {
    lock.releaseLock();
  }
}

function getRowsAsObjects_(sheetName, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss && ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(1, 1, sheet.getLastRow(), headers.length).getValues();
  const actualHeaders = values[0].map(String);
  return values.slice(1).map((row, i) => {
    const obj = { _row: i + 2 };
    headers.forEach((h, j) => {
      const col = actualHeaders.indexOf(h);
      obj[h] = col >= 0 ? row[col] : row[j];
    });
    return obj;
  }).filter(obj => headers.some(h => obj[h] !== '' && obj[h] !== null));
}

function appendObjectRow_(sheetName, headers, row) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Missing sheet "' + sheetName + '". Run setupApp() first.');
  sheet.appendRow(row);
}

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else {
    let existing = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String);
    // Migrate the earlier single-progress field without discarding history. The old
    // value is treated as overall project progress; stage progress starts at 0.
    if (name === APP.SHEETS.UPDATES && existing.includes('Progress Percentage') &&
        !existing.includes('Overall Project Progress Percentage')) {
      const oldIndex = existing.indexOf('Progress Percentage');
      sheet.insertColumnBefore(oldIndex + 1);
      sheet.getRange(1, oldIndex + 1).setValue('Stage Progress Percentage');
      sheet.getRange(1, oldIndex + 2).setValue('Overall Project Progress Percentage');
      existing = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    }
    const actual = existing.slice(0, headers.length);
    const missing = headers.some((h, i) => String(actual[i] || '') !== h);
    if (missing) throw new Error('Sheet "' + name + '" already has a different header row. Back it up and verify before running setupApp().');
  }
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
}

function getConfigValue_(key) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP.SHEETS.CONFIG);
  if (!sheet || sheet.getLastRow() < 2) return '';
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  const row = rows.find(r => String(r[0]) === key);
  return row ? String(row[1]) : '';
}

function setConfigValue_(key, value) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP.SHEETS.CONFIG);
  if (!sheet) throw new Error('ProjectConfig sheet missing.');
  const last = sheet.getLastRow();
  if (last >= 2) {
    const rows = sheet.getRange(2, 1, last - 1, 2).getValues();
    const index = rows.findIndex(r => String(r[0]) === key);
    if (index >= 0) {
      sheet.getRange(index + 2, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

function getOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function validatePhoto_(photo) {
  if (!photo || !photo.data) throw new Error('A photo is missing. Please select at least one image.');
  if (!APP.ALLOWED_MIME_TYPES.includes(String(photo.mimeType || '').toLowerCase())) {
    throw new Error('Only JPG, PNG, and WebP images are allowed.');
  }
  const encoded = String(photo.data).split(',').pop();
  const approximateBytes = Math.floor(encoded.length * 3 / 4);
  if (!encoded || approximateBytes > APP.MAX_PHOTO_BYTES) {
    throw new Error('Each photograph must be 5 MB or smaller.');
  }
}

function parseDateOnly_(value, label, optional) {
  if (!value) {
    if (optional) return '';
    throw new Error(label + ' is required.');
  }
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error('Enter a valid ' + label.toLowerCase() + '.');
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (d.getFullYear() !== Number(match[1]) || d.getMonth() !== Number(match[2]) - 1 || d.getDate() !== Number(match[3])) {
    throw new Error('Enter a valid ' + label.toLowerCase() + '.');
  }
  return d;
}

function requiredText_(value, label) {
  const v = String(value == null ? '' : value).trim();
  if (!v) throw new Error(label + ' is required.');
  return v;
}

function cleanText_(value) {
  return String(value == null ? '' : value).trim().slice(0, 2000);
}

function oneOf_(value, options, label) {
  const v = String(value == null ? '' : value).trim();
  if (!options.includes(v)) throw new Error('Select a valid ' + label.toLowerCase() + '.');
  return v;
}

function safeFileName_(name) {
  return String(name).replace(/[\\/:*?"<>|#%{}~&]/g, '_').slice(0, 120) || 'photo.jpg';
}

function splitLinks_(value) {
  return String(value || '').split(/\n/).map(s => s.trim()).filter(Boolean);
}

function formatDateOnly_(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function formatDateTime_(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd MMM yyyy, HH:mm');
}

function logAction_(email, action, projectId, details) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APP.SHEETS.LOG);
  if (sheet) sheet.appendRow([new Date(), email, action, projectId || '', details || '']);
}
