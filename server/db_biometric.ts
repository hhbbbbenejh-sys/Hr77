/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getPool } from './db';

export interface BiometricDevice {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  device_code: string;
  ip_address: string;
  port: number;
  branch: string;
  department: string;
  timezone: string;
  status: 'online' | 'offline';
  last_sync: string | null;
  sync_interval: number;
  is_active: boolean;
  connection_type: string;
  created_at: string;
}

export interface BiometricSyncLog {
  id: string;
  device_id: string;
  device_name?: string;
  sync_time: string;
  sync_type: string;
  status: 'success' | 'failed' | 'partial';
  records_count: number;
  errors_count: number;
  error_details: string | null;
  created_at: string;
}

export interface BiometricRawLog {
  id: string;
  device_id: string | null;
  device_name?: string;
  employee_code: string;
  employee_name?: string;
  timestamp: string;
  log_type: string;
  is_processed: boolean;
  processed_at: string | null;
  created_at: string;
}

// Get all devices with calculated stats
export async function getBiometricDevices() {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM view_biometric_device_stats ORDER BY name ASC');
  return res.rows;
}

// Create device
export async function createBiometricDevice(data: Partial<BiometricDevice>) {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO biometric_devices (name, manufacturer, model, device_code, ip_address, port, branch, department, timezone, status, sync_interval, connection_type, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING *`,
    [
      data.name,
      data.manufacturer || 'ZKTeco',
      data.model || '',
      data.device_code,
      data.ip_address || '',
      data.port || 4370,
      data.branch || '',
      data.department || '',
      data.timezone || 'Africa/Cairo',
      data.status || 'offline',
      data.sync_interval || 30,
      data.connection_type || 'TCP/IP',
      data.is_active !== undefined ? data.is_active : true
    ]
  );
  return res.rows[0];
}

// Update device
export async function updateBiometricDevice(id: string, data: Partial<BiometricDevice>) {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE biometric_devices 
     SET name = $1, manufacturer = $2, model = $3, device_code = $4, ip_address = $5, port = $6, 
         branch = $7, department = $8, timezone = $9, status = $10, sync_interval = $11, 
         connection_type = $12, is_active = $13
     WHERE id = $14
     RETURNING *`,
    [
      data.name,
      data.manufacturer,
      data.model,
      data.device_code,
      data.ip_address,
      data.port,
      data.branch,
      data.department,
      data.timezone,
      data.status,
      data.sync_interval,
      data.connection_type,
      data.is_active,
      id
    ]
  );
  return res.rows[0];
}

// Delete device
export async function deleteBiometricDevice(id: string) {
  const pool = getPool();
  await pool.query('DELETE FROM biometric_devices WHERE id = $1', [id]);
  return true;
}

// Get synchronization logs
export async function getBiometricSyncLogs() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT s.*, d.name as device_name 
    FROM biometric_sync_logs s
    LEFT JOIN biometric_devices d ON s.device_id = d.id
    ORDER BY s.sync_time DESC
    LIMIT 100
  `);
  return res.rows;
}

// Get raw biometric logs
export async function getBiometricRawLogs() {
  const pool = getPool();
  const res = await pool.query(`
    SELECT r.*, d.name as device_name, e.name as employee_name
    FROM biometric_raw_logs r
    LEFT JOIN biometric_devices d ON r.device_id = d.id
    LEFT JOIN employees e ON r.employee_code = e.employee_code
    ORDER BY r.timestamp DESC
    LIMIT 200
  `);
  return res.rows;
}

// Manual file upload ingestion (Excel/CSV/DAT Import)
export async function importBiometricLogs(deviceId: string | null, logs: Array<{ employee_code: string; timestamp: string; log_type?: string }>) {
  const pool = getPool();
  let importedCount = 0;
  let skippedCount = 0;

  // Create a pseudo sync log if device is specified
  let syncLogId: string | null = null;
  if (deviceId) {
    const sRes = await pool.query(
      `INSERT INTO biometric_sync_logs (device_id, sync_type, status, records_count, errors_count, error_details)
       VALUES ($1, 'Excel/CSV Import', 'success', $2, 0, NULL)
       RETURNING id`,
      [deviceId, logs.length]
    );
    syncLogId = sRes.rows[0].id;
  }

  for (const log of logs) {
    try {
      await pool.query(
        `INSERT INTO biometric_raw_logs (device_id, employee_code, timestamp, log_type, sync_log_id, is_processed)
         VALUES ($1, $2, $3, $4, $5, FALSE)
         ON CONFLICT (employee_code, timestamp) DO NOTHING`,
        [deviceId, log.employee_code, log.timestamp, log.log_type || 'Check In', syncLogId]
      );
      importedCount++;
    } catch (err) {
      skippedCount++;
    }
  }

  // Trigger processing engine for newly imported logs
  const processed = await processBiometricAttendance();

  return {
    success: true,
    total: logs.length,
    imported: importedCount,
    processed: processed.processedCount,
    skipped: skippedCount
  };
}

// Trigger Simulation / Live Connection Pull
export async function syncDeviceNow(deviceId: string, syncType: 'Incremental' | 'Full') {
  const pool = getPool();
  
  // 1. Fetch the device
  const dRes = await pool.query('SELECT * FROM biometric_devices WHERE id = $1', [deviceId]);
  if (dRes.rows.length === 0) {
    throw new Error('جهاز البصمة غير موجود.');
  }
  const device = dRes.rows[0];

  // 2. Mock pulling some raw logs from this device
  // We will pick a few random employees and generate timestamps for today
  const empRes = await pool.query("SELECT employee_code, name FROM employees LIMIT 12");
  const employees = empRes.rows;

  const rawLogsToInsert: Array<{ employee_code: string; timestamp: Date; log_type: string }> = [];
  const todayStr = new Date().toISOString().split('T')[0];

  // Set device online
  await pool.query('UPDATE biometric_devices SET status = $1, last_sync = NOW() WHERE id = $2', ['online', deviceId]);

  let recordCount = 0;
  let errorsCount = 0;
  const errorDetails: string[] = [];

  // Generate morning Check-Ins (7:45 AM to 9:15 AM)
  employees.forEach((emp, index) => {
    // some check in late, some on time, one absent
    if (index === 5) return; // Absent employee simulation
    
    let hour = 8;
    let minute = 10;
    if (index % 4 === 1) { hour = 7; minute = 55; } // early
    if (index % 4 === 2) { hour = 8; minute = 35; } // late! grace is 15 mins (08:15)
    if (index % 4 === 3) { hour = 9; minute = 10; } // very late!

    const checkInTime = new Date(`${todayStr}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
    rawLogsToInsert.push({
      employee_code: emp.employee_code,
      timestamp: checkInTime,
      log_type: 'Check In'
    });
  });

  // Generate afternoon Check-Outs (4:00 PM to 5:30 PM)
  employees.forEach((emp, index) => {
    if (index === 5) return; // Absent
    if (index === 8) return; // Forgot to check out! (Missing check out)

    let hour = 16;
    let minute = 0;
    if (index % 3 === 0) { hour = 15; minute = 45; } // Early leave
    if (index % 3 === 1) { hour = 16; minute = 15; } // Standard
    if (index % 3 === 2) { hour = 17; minute = 0; }  // Overtime

    const checkOutTime = new Date(`${todayStr}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
    rawLogsToInsert.push({
      employee_code: emp.employee_code,
      timestamp: checkOutTime,
      log_type: 'Check Out'
    });
  });

  // Insert raw logs
  // Create Sync Log Record first
  const sRes = await pool.query(
    `INSERT INTO biometric_sync_logs (device_id, sync_type, status, records_count, errors_count)
     VALUES ($1, $2, 'success', 0, 0)
     RETURNING id`,
    [deviceId, syncType]
  );
  const syncLogId = sRes.rows[0].id;

  for (const r of rawLogsToInsert) {
    try {
      const exists = await pool.query(
        'SELECT id FROM biometric_raw_logs WHERE employee_code = $1 AND timestamp = $2',
        [r.employee_code, r.timestamp]
      );
      if (exists.rows.length === 0) {
        await pool.query(
          `INSERT INTO biometric_raw_logs (device_id, employee_code, timestamp, log_type, sync_log_id, is_processed)
           VALUES ($1, $2, $3, $4, $5, FALSE)`,
          [deviceId, r.employee_code, r.timestamp, r.log_type, syncLogId]
        );
        recordCount++;
      } else {
        errorsCount++;
        errorDetails.push(`تم تجاهل بصمة مكررة للموظف ${r.employee_code} في وقت ${r.timestamp.toISOString()}`);
      }
    } catch (err: any) {
      errorsCount++;
      errorDetails.push(`خطأ أثناء ترحيل البصمة: ${err.message}`);
    }
  }

  // Process the attendance for these raw logs
  const procRes = await processBiometricAttendance();
  
  // Update the Sync Log with final numbers
  await pool.query(
    `UPDATE biometric_sync_logs 
     SET records_count = $1, errors_count = $2, error_details = $3, status = $4
     WHERE id = $5`,
    [
      recordCount, 
      errorsCount, 
      errorDetails.length > 0 ? errorDetails.slice(0, 10).join('\n') : null,
      errorsCount === 0 ? 'success' : (recordCount > 0 ? 'partial' : 'failed'),
      syncLogId
    ]
  );

  return {
    success: true,
    recordsCount: recordCount,
    errorsCount,
    processedCount: procRes.processedCount,
    msg: `تم إنهاء مزامنة أجهزة البصمة بنجاح! تم استيراد عدد (${recordCount}) سجل بصمة جديد ومعالجتهم بالكامل عبر محرك الوردية.`
  };
}

// Attendance Processing Engine
export async function processBiometricAttendance() {
  const pool = getPool();
  
  // 1. Fetch unprocessed logs
  const rawLogsRes = await pool.query(`
    SELECT * FROM biometric_raw_logs 
    WHERE is_processed = FALSE 
    ORDER BY timestamp ASC
  `);
  
  let processedCount = 0;
  
  for (const rawLog of rawLogsRes.rows) {
    try {
      const { id: rawLogId, employee_code, timestamp, log_type } = rawLog;
      
      // 2. Retrieve matching employee
      const empRes = await pool.query('SELECT id, shift_id, name FROM employees WHERE LOWER(employee_code) = LOWER($1)', [employee_code]);
      if (empRes.rows.length === 0) {
        // Skip log but mark as processed to prevent infinite loops, log error
        await pool.query('UPDATE biometric_raw_logs SET is_processed = TRUE, processed_at = NOW() WHERE id = $1', [rawLogId]);
        continue;
      }
      
      const employee = empRes.rows[0];
      const dateStr = new Date(timestamp).toISOString().split('T')[0];
      const timeStr = new Date(timestamp).toISOString().split('T')[1].split('.')[0]; // HH:MM:SS
      
      // 3. Resolve shift parameters (Fallback to Morning Shift default)
      let shift = { start_time: '08:00:00', end_time: '16:00:00', late_grace_minutes: 15 };
      if (employee.shift_id) {
        const shiftRes = await pool.query('SELECT start_time, end_time, late_grace_minutes FROM shifts WHERE id = $1', [employee.shift_id]);
        if (shiftRes.rows.length > 0) {
          shift = shiftRes.rows[0];
        }
      }

      // Check if attendance record already exists for this date and employee
      const attRes = await pool.query('SELECT * FROM attendance WHERE employee_id = $1 AND date = $2', [employee.id, dateStr]);
      
      if (attRes.rows.length === 0) {
        // First log of the day is CHECK IN
        let lateMinutes = 0;
        let status = 'present';
        
        // Calculate late minutes if log_type is Check In or implicit first log
        const logTimeMinStr = timeStr;
        const shiftStartMinStr = shift.start_time;
        
        const logSecs = timeStringToSeconds(logTimeMinStr);
        const shiftSecs = timeStringToSeconds(shiftStartMinStr);
        const graceSecs = shift.late_grace_minutes * 60;
        
        if (logSecs > (shiftSecs + graceSecs)) {
          lateMinutes = Math.floor((logSecs - shiftSecs) / 60);
          status = 'late';
        }

        await pool.query(`
          INSERT INTO attendance (employee_id, date, check_in, status, late_minutes, device_log_id)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (employee_id, date) DO NOTHING
        `, [employee.id, dateStr, timeStr, status, lateMinutes, rawLogId]);

      } else {
        // Attendance record already exists, this is a CHECK OUT (or secondary event)
        const currentAtt = attRes.rows[0];
        
        // Only update if this new log timestamp is later than existing check_in
        const existingCheckInSecs = timeStringToSeconds(currentAtt.check_in || '00:00:00');
        const currentLogSecs = timeStringToSeconds(timeStr);
        
        if (currentLogSecs > existingCheckInSecs) {
          let earlyMinutes = 0;
          const shiftEndSecs = timeStringToSeconds(shift.end_time);
          
          if (currentLogSecs < shiftEndSecs) {
            earlyMinutes = Math.floor((shiftEndSecs - currentLogSecs) / 60);
          }

          // Update checkout
          await pool.query(`
            UPDATE attendance 
            SET check_out = $1, early_minutes = $2, is_missing = FALSE
            WHERE id = $3
          `, [timeStr, earlyMinutes, currentAtt.id]);
        }
      }

      // Mark the raw log as processed
      await pool.query('UPDATE biometric_raw_logs SET is_processed = TRUE, processed_at = NOW() WHERE id = $1', [rawLogId]);
      processedCount++;
      
    } catch (err) {
      console.error('[BIOMETRIC ENGINE] Error processing log row:', err);
    }
  }

  // 4. Auto-detect Missing check-outs for previous days
  // Mark is_missing = TRUE for attendance records with check_in but no check_out on past dates
  await pool.query(`
    UPDATE attendance 
    SET is_missing = TRUE 
    WHERE check_in IS NOT NULL 
      AND check_out IS NULL 
      AND date < CURRENT_DATE 
      AND is_missing = FALSE
  `);

  return { success: true, processedCount };
}

// Convert "HH:MM:SS" to seconds for robust duration calculations
function timeStringToSeconds(timeStr: string): number {
  const parts = timeStr.split(':');
  const h = parseInt(parts[0]) || 0;
  const m = parseInt(parts[1]) || 0;
  const s = parseInt(parts[2]) || 0;
  return h * 3600 + m * 60 + s;
}

// Get Biometric Dashboard Stats
export async function getBiometricStats() {
  const pool = getPool();
  
  const onlineRes = await pool.query("SELECT COUNT(*) FROM biometric_devices WHERE status = 'online' AND is_active = TRUE");
  const offlineRes = await pool.query("SELECT COUNT(*) FROM biometric_devices WHERE status = 'offline' AND is_active = TRUE");
  const lastSyncRes = await pool.query("SELECT MAX(sync_time) as max_sync FROM biometric_sync_logs WHERE status = 'success'");
  const todayLogsRes = await pool.query("SELECT COUNT(*) FROM biometric_raw_logs WHERE DATE(timestamp) = CURRENT_DATE");
  const errorsRes = await pool.query("SELECT COALESCE(SUM(errors_count), 0) as total_errors FROM biometric_sync_logs WHERE DATE(sync_time) = CURRENT_DATE");

  return {
    onlineDevices: parseInt(onlineRes.rows[0].count) || 0,
    offlineDevices: parseInt(offlineRes.rows[0].count) || 0,
    lastSync: lastSyncRes.rows[0].max_sync || null,
    todayLogs: parseInt(todayLogsRes.rows[0].count) || 0,
    syncErrors: parseInt(errorsRes.rows[0].total_errors) || 0
  };
}
