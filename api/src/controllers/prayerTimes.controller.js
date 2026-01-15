/**
 * Prayer Times Controller
 */

const axios = require('axios');
const { query, queryOne, insert, update } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const { format, addDays, parse, isAfter, isBefore } = require('date-fns');

// Prayer times configuration from environment
const MASJID_GUID = process.env.MASJID_GUID || 'a20258ef-3d9f-4f5c-8153-86cd42b4fdea';
const MY_MASJID_API = process.env.MY_MASJID_API_URL || 'https://time.my-masjid.com/api/TimingsInfoScreen';

/**
 * Fetch prayer times from my-masjid.com API
 */
async function fetchPrayerTimesFromAPI(date) {
  try {
    const dateStr = format(date, 'yyyy-MM-dd');

    // First check cache
    const cached = await queryOne(`
      SELECT * FROM nsia_prayer_times_cache
      WHERE date = ? AND masjid_guid = ?
    `, [dateStr, MASJID_GUID]);

    if (cached) {
      return {
        date: cached.date,
        fajr: cached.fajr_time,
        sunrise: cached.sunrise_time,
        dhuhr: cached.dhuhr_time,
        asr: cached.asr_time,
        maghrib: cached.maghrib_time,
        isha: cached.isha_time,
        iqamah_fajr: cached.iqamah_fajr,
        iqamah_dhuhr: cached.iqamah_dhuhr,
        iqamah_asr: cached.iqamah_asr,
        iqamah_maghrib: cached.iqamah_maghrib,
        iqamah_isha: cached.iqamah_isha,
        jumuah_time: cached.jumuah_time,
        jumuah_iqamah: cached.jumuah_iqamah,
        hijri_date: cached.hijri_date,
        cached: true,
      };
    }

    // Fetch from API
    const response = await axios.get(`${MY_MASJID_API}/GetMasjidTimings`, {
      params: { GuidId: MASJID_GUID },
    });

    const data = response.data;
    let timingsData = null;
    let masjidSettings = null;
    let jumahDetails = null;

    // Handle the nested response structure
    if (data.model) {
      masjidSettings = data.model.masjidSettings;
      jumahDetails = data.model.jumahSalahIqamahTimings;

      // Find today's timings from salahTimings array
      const salahTimings = data.model.salahTimings;
      if (Array.isArray(salahTimings)) {
        // Get the day and month from the requested date
        const requestedDay = date.getDate();
        const requestedMonth = date.getMonth() + 1; // JavaScript months are 0-indexed

        // Find the entry for the requested date by matching day and month
        timingsData = salahTimings.find(t =>
          t.day === requestedDay && t.month === requestedMonth
        );

        // If not found, try just matching the day (some APIs only return current month)
        if (!timingsData) {
          timingsData = salahTimings.find(t => t.day === requestedDay);
        }

        // Fallback to first entry if no match
        if (!timingsData) {
          console.log(`No prayer times found for day ${requestedDay}, month ${requestedMonth}. Using first entry.`);
          timingsData = salahTimings[0];
        }
      }
    } else if (data.salahTimings || data.SalahTimings) {
      const salahTimings = data.salahTimings || data.SalahTimings;
      if (Array.isArray(salahTimings)) {
        timingsData = salahTimings[0];
      }
    }

    if (!timingsData) {
      timingsData = data;
    }

    // Parse the response - handle various field name formats from my-masjid.com
    const times = {
      date: dateStr,
      // Adhan times (beginning times)
      fajr: timingsData.fajr || timingsData.Fajr || timingsData.fajr_begins || null,
      sunrise: timingsData.shouruq || timingsData.Shouruq || timingsData.sunrise || timingsData.Sunrise || null,
      dhuhr: timingsData.zuhr || timingsData.Zuhr || timingsData.dhuhr || timingsData.Dhuhr || null,
      asr: timingsData.asr || timingsData.Asr || null,
      maghrib: timingsData.maghrib || timingsData.Maghrib || null,
      isha: timingsData.isha || timingsData.Isha || null,
      // Iqamah (congregation) times
      iqamah_fajr: timingsData.iqamah_Fajr || timingsData.iqamahFajr || timingsData.fajr_iqamah || null,
      iqamah_dhuhr: timingsData.iqamah_Zuhr || timingsData.iqamahZuhr || timingsData.zuhr_iqamah || null,
      iqamah_asr: timingsData.iqamah_Asr || timingsData.iqamahAsr || timingsData.asr_iqamah || null,
      iqamah_maghrib: timingsData.iqamah_Maghrib || timingsData.iqamahMaghrib || timingsData.maghrib_iqamah || null,
      iqamah_isha: timingsData.iqamah_Isha || timingsData.iqamahIsha || timingsData.isha_iqamah || null,
      // Jumu'ah (Friday) times
      jumuah_time: masjidSettings?.jumahTime || null,
      jumuah_iqamah: jumahDetails?.iqamahTime || null,
      // Hijri date
      hijri_date: timingsData.hijriDate || timingsData.HijriDate || buildHijriDate(timingsData),
      cached: false,
    };

    // Cache the result
    await cachePrayerTimes(dateStr, times);

    return times;
  } catch (error) {
    console.error('Failed to fetch prayer times:', error.message);
    throw ApiError.internal('Failed to fetch prayer times');
  }
}

/**
 * Build Hijri date string from day/month fields
 */
function buildHijriDate(timingsData) {
  if (timingsData.day && timingsData.month) {
    return `${timingsData.day} ${timingsData.month}`;
  }
  return null;
}

/**
 * Cache prayer times in database
 */
async function cachePrayerTimes(dateStr, times) {
  const timestamp = Math.floor(Date.now() / 1000);

  // Only cache if we have valid times
  if (!times.fajr && !times.dhuhr) {
    console.log('Skipping cache - no valid prayer times');
    return;
  }

  try {
    await query(`
      INSERT INTO nsia_prayer_times_cache
      (date, masjid_guid, fajr_time, sunrise_time, dhuhr_time, asr_time, maghrib_time, isha_time,
       iqamah_fajr, iqamah_dhuhr, iqamah_asr, iqamah_maghrib, iqamah_isha,
       jumuah_time, jumuah_iqamah, hijri_date, created)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        fajr_time = VALUES(fajr_time),
        sunrise_time = VALUES(sunrise_time),
        dhuhr_time = VALUES(dhuhr_time),
        asr_time = VALUES(asr_time),
        maghrib_time = VALUES(maghrib_time),
        isha_time = VALUES(isha_time),
        iqamah_fajr = VALUES(iqamah_fajr),
        iqamah_dhuhr = VALUES(iqamah_dhuhr),
        iqamah_asr = VALUES(iqamah_asr),
        iqamah_maghrib = VALUES(iqamah_maghrib),
        iqamah_isha = VALUES(iqamah_isha),
        jumuah_time = VALUES(jumuah_time),
        jumuah_iqamah = VALUES(jumuah_iqamah),
        hijri_date = VALUES(hijri_date)
    `, [
      dateStr,
      MASJID_GUID,
      times.fajr || null,
      times.sunrise || null,
      times.dhuhr || null,
      times.asr || null,
      times.maghrib || null,
      times.isha || null,
      times.iqamah_fajr || null,
      times.iqamah_dhuhr || null,
      times.iqamah_asr || null,
      times.iqamah_maghrib || null,
      times.iqamah_isha || null,
      times.jumuah_time || null,
      times.jumuah_iqamah || null,
      times.hijri_date || null,
      timestamp,
    ]);
  } catch (error) {
    console.error('Failed to cache prayer times:', error.message);
  }
}

/**
 * Get today's prayer times
 */
async function getTodayPrayerTimes(req, res) {
  const today = new Date();
  const times = await fetchPrayerTimesFromAPI(today);

  // Check if today is Friday and add Jumu'ah details
  const isFriday = today.getDay() === 5;

  res.json({
    success: true,
    prayer_times: times,
    is_friday: isFriday,
  });
}

/**
 * Get this week's prayer times
 */
async function getWeekPrayerTimes(req, res) {
  const today = new Date();
  const weekTimes = [];

  for (let i = 0; i < 7; i++) {
    const date = addDays(today, i);
    try {
      const times = await fetchPrayerTimesFromAPI(date);
      weekTimes.push({
        ...times,
        day_name: format(date, 'EEEE'),
        is_friday: date.getDay() === 5,
      });
    } catch (error) {
      console.error(`Failed to get prayer times for ${format(date, 'yyyy-MM-dd')}:`, error.message);
    }
  }

  res.json({
    success: true,
    week_times: weekTimes,
  });
}

/**
 * Get next upcoming prayer
 */
async function getNextPrayer(req, res) {
  const now = new Date();
  const times = await fetchPrayerTimesFromAPI(now);

  const prayers = [
    { name: 'fajr', time: times.fajr, iqamah: times.iqamah_fajr },
    { name: 'sunrise', time: times.sunrise, iqamah: null },
    { name: 'dhuhr', time: times.dhuhr, iqamah: times.iqamah_dhuhr },
    { name: 'asr', time: times.asr, iqamah: times.iqamah_asr },
    { name: 'maghrib', time: times.maghrib, iqamah: times.iqamah_maghrib },
    { name: 'isha', time: times.isha, iqamah: times.iqamah_isha },
  ];

  const currentTime = format(now, 'HH:mm:ss');

  // Find next prayer
  let nextPrayer = null;
  for (const prayer of prayers) {
    if (prayer.time && prayer.time > currentTime) {
      nextPrayer = prayer;
      break;
    }
  }

  // If no prayer found today, return tomorrow's Fajr
  if (!nextPrayer) {
    const tomorrow = addDays(now, 1);
    const tomorrowTimes = await fetchPrayerTimesFromAPI(tomorrow);
    nextPrayer = {
      name: 'fajr',
      time: tomorrowTimes.fajr,
      iqamah: tomorrowTimes.iqamah_fajr,
      is_tomorrow: true,
    };
  }

  res.json({
    success: true,
    next_prayer: nextPrayer,
    all_times: times,
  });
}

/**
 * Get user's notification preferences
 */
async function getPreferences(req, res) {
  const userId = req.user.uid;

  const preferences = await query(`
    SELECT prayer_name, enabled, minutes_before, sound
    FROM nsia_prayer_notification_prefs
    WHERE uid = ?
  `, [userId]);

  // Return default preferences if none set
  const defaultPrefs = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(prayer => ({
    prayer_name: prayer,
    enabled: true,
    minutes_before: 15,
    sound: 'default',
  }));

  const prefsMap = {};
  preferences.forEach(p => {
    prefsMap[p.prayer_name] = p;
  });

  const result = defaultPrefs.map(dp => prefsMap[dp.prayer_name] || dp);

  res.json({
    success: true,
    preferences: result,
  });
}

/**
 * Save user's notification preferences
 */
async function savePreferences(req, res) {
  const userId = req.user.uid;
  const { preferences } = req.body;

  if (!preferences || !Array.isArray(preferences)) {
    throw ApiError.badRequest('Preferences array is required');
  }

  const timestamp = Math.floor(Date.now() / 1000);

  for (const pref of preferences) {
    await query(`
      INSERT INTO nsia_prayer_notification_prefs
      (uid, prayer_name, enabled, minutes_before, sound, created, updated)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        enabled = VALUES(enabled),
        minutes_before = VALUES(minutes_before),
        sound = VALUES(sound),
        updated = VALUES(updated)
    `, [
      userId,
      pref.prayer_name,
      pref.enabled ? 1 : 0,
      pref.minutes_before || 15,
      pref.sound || 'default',
      timestamp,
      timestamp,
    ]);
  }

  res.json({
    success: true,
    message: 'Preferences saved successfully',
  });
}

/**
 * Refresh prayer times cache (force fetch from API)
 */
async function refreshPrayerTimes(req, res) {
  const today = new Date();
  const dateStr = format(today, 'yyyy-MM-dd');

  // Delete cached entry for today
  try {
    await query(`
      DELETE FROM nsia_prayer_times_cache
      WHERE date = ? AND masjid_guid = ?
    `, [dateStr, MASJID_GUID]);
    console.log(`Cleared prayer times cache for ${dateStr}`);
  } catch (error) {
    console.error('Error clearing cache:', error.message);
  }

  // Fetch fresh data
  const times = await fetchPrayerTimesFromAPI(today);

  res.json({
    success: true,
    message: 'Prayer times refreshed',
    prayer_times: times,
  });
}

module.exports = {
  getTodayPrayerTimes,
  getWeekPrayerTimes,
  getNextPrayer,
  getPreferences,
  savePreferences,
  refreshPrayerTimes,
};
