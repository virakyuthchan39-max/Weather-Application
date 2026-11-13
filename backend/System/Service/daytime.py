from datetime import datetime, timezone, timedelta

def get_detailed_time_phase(dt_timestamp: int, sunrise_timestamp: int, sunset_timestamp: int, offset_seconds: int) -> str:

   # ✅ កូដត្រឹមត្រូវ៖ អនុញ្ញាតឱ្យតម្លៃ 0 ដំណើរការបានធម្មតា
    if offset_seconds is not None:
        tz = timezone(timedelta(seconds=offset_seconds))
    else:
        tz = timezone.utc # តម្លៃสำรองករណីគ្មានទិន្នន័យពិតប្រាកដ
    
    # 2. បំប្លែង Timestamp ទាំងអស់ទៅជា datetime តាម Timezone របស់ទីក្រុងគោលដៅ
    current_dt = datetime.fromtimestamp(dt_timestamp, tz)
    sunrise_dt = datetime.fromtimestamp(sunrise_timestamp, tz)
    sunset_dt = datetime.fromtimestamp(sunset_timestamp, tz)
    
    current_hour = current_dt.hour + current_dt.minute / 60.0
    sunrise_hour = sunrise_dt.hour + sunrise_dt.minute / 60.0
    sunset_hour = sunset_dt.hour + sunset_dt.minute / 60.0

    # 3. Control Statements ផ្អែកលើម៉ោងពិតប្រាកដ
    if sunrise_hour <= current_hour < 11:
        phase = "Morning"
    elif 11 <= current_hour < 14:
        phase = "Noon"
    elif 14 <= current_hour < (sunset_hour - 1):
        phase = "Evening"
    elif (sunset_hour - 1) <= current_hour <= (sunset_hour + 1):
        phase = "Sunset"
    elif (sunset_hour + 1) < current_hour < 23:
        phase = "Night"
    else:
        phase = "Midnight"

    # 4. កំណត់ Day/Night Prefix ដោយប្រៀបធៀប datetime ផ្ទាល់ (ធានាថាមិនខុសម៉ោង 9 ព្រឹកឡើយ)
    if sunrise_dt <= current_dt <= sunset_dt:
        day_night_prefix = "Day"
    else:
        day_night_prefix = "Night"

    if phase == "Night" or phase == "Midnight":
        return f"{phase}"
    else:
        return f"{phase} ({day_night_prefix})"