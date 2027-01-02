from Router.OpenWeather.open_weather import WeatherResponse
from .clean_territory_or_city_name import clean_country_name,clean_territory_name


def generate_weather_alert_content(weather_data: WeatherResponse):
    weather = weather_data.weather
    city = clean_territory_name(weather_data.location.city)
    country = clean_country_name(weather_data.location.country)
    c = weather.climate.lower() if weather.climate else ""
    wind = weather.wind
    wind_speed = wind.speed if wind and wind.speed else 0
    wind_gust = wind.gust if wind and wind.gust else 0
    temp_cel_felt = weather_data.temperature.feel_like_celsius
    humidity = weather_data.temperature.humidity
    temp_cel = weather_data.temperature.celsius
    location_str = f"{city} {f'({country.upper()})' if (country != 'N/A') else ''}"
    daytime = weather_data.weather.daytime.lower()
    snow_level = weather_data.forecast.hourly[0].snow_level.lower()
    uv_index = weather_data.weather.extra_info.uv_rate
    chance_of_rain = weather_data.weather.extra_info.chance_of_rain

    alerts = []

    # 1. ខ្យល់ខ្លាំង
    if wind_gust > 22 or wind_speed > 18:
        alerts.append({
            "title": "Severe Wind Warning! 💨",
            "message": f"Dangerous winds (Speed: {wind_speed} m/s, Gust: {wind_gust} m/s).",
            "color": "red", "type": "alert",
        })

    # 2. ភ្លៀងធ្ងន់ ឬ ព្យុះ
    if "heavy intensity rain" in c or "thunderstorm" in c:
        alerts.append({
            "title": "Heavy Rain & Storm Alert! ⛈️",
            "message": "Heavy rain/thunderstorm. Watch for flooding.",
            "color": "red", "type": "alert",
        })

    # 3. ត្រជាក់ខ្លាំង (រួមបញ្ចូល Frost តែមួយ)
    if temp_cel_felt <= 0:
        if "night" in daytime:
            alerts.append({
                "title": f"Extreme Cold & Frost Warning ({temp_cel_felt}°C) 🥶",
                "message": "Freezing temperatures at night. Watch for ice on roads and limit outdoor exposure.",
                "color": "red", "type": "alert",
            })
        else:
            alerts.append({
                "title": f"Extreme Cold Warning ({temp_cel_felt}°C) 🥶",
                "message": "Freezing feels-like temperature. Limit outdoor exposure and dress in heavy layers.",
                "color": "red", "type": "alert",
            })
    elif temp_cel_felt <= 10:
        alerts.append({
            "title": f"Cold Weather Alert ({temp_cel_felt}°C) ❄️",
            "message": f"Feels like {temp_cel_felt}°C (actual {temp_cel}°C). Wear warm clothing.",
            "color": "yellow", "type": "alert",
        })

    # 4. ក្តៅខ្លាំង និង UV
    if temp_cel_felt > 35 and "day" in daytime:
        alerts.append({
            "title": f"Extreme Heat Warning ({temp_cel_felt}°C) 🔥",
            "message": "Feels like extreme heat. Stay hydrated and use sunscreen.",
            "color": "red", "type": "alert",
        })
    elif 30 < temp_cel_felt <= 35 and "day" in daytime:
        alerts.append({
            "title": f"Hot Weather Advisory ({temp_cel_felt}°C) ☀️",
            "message": "Feels hot. Stay hydrated.",
            "color": "yellow", "type": "alert",
        })

    if uv_index >= 8 and "day" in daytime:
        alerts.append({
            "title": f"High UV Index ({uv_index}) ☀️",
            "message": "UV index is very high. Wear sunscreen and sunglasses.",
            "color": "yellow", "type": "alert"
        })

    # 5. ភ្លៀងមធ្យម ឬ ខ្យល់បក់
    if "moderate rain" in c or "heavy rain" in c:
        alerts.append({
            "title": "Rain & Localized Flood Advisory 🌧️",
            "message": "Moderate to heavy rain. Travel carefully.",
            "color": "yellow", "type": "alert",
        })
    if 15 < wind_gust <= 22 or 12 < wind_speed <= 18:
        alerts.append({
            "title": "Breezy / Gusty Wind Alert 💨",
            "message": "Gusty winds. Secure loose objects.",
            "color": "yellow", "type": "alert",
        })
    if chance_of_rain >= 80:
        alerts.append({
            "title": f"High Chance of Rain ({chance_of_rain}%) 🌧️",
            "message": "Rain is very likely. Carry an umbrella.",
            "color": "yellow", "type": "info",
        })

    # 6. អ័ព្ទ / ស្អែក / ព្រិល (រួមបញ្ចូលគ្នា)
    if "fog" in c:
        alerts.append({
            "title": "Dense Fog Warning 🌫️",
            "message": "Low visibility due to fog. Drive slowly.",
            "color": "red", "type": "alert",
        })
    elif "mist" in c:
        alerts.append({
            "title": "Mist & Low Visibility ☁️",
            "message": "Mist. Stay alert while driving.",
            "color": "yellow", "type": "alert",
        })

    if "snow" in c:
        if snow_level in ["heavy", "extreme"] or wind_speed > 8 or wind_gust > 10:
            alerts.append({
                "title": "Heavy Snow / Blizzard Warning! 🌨️",
                "message": "Heavy snow or strong winds with snow. Avoid travel and stay warm.",
                "color": "red", "type": "alert",
            })
        else:
            alerts.append({
                "title": "Snowfall Notice 🌨️",
                "message": "Snow is falling. Watch for slick surfaces.",
                "color": "yellow", "type": "info",
            })

    if "light rain" in c:
        alerts.append({
            "title": "Light Rain Possible 🌦️",
            "message": "Light rain. Carry an umbrella.",
            "color": "yellow", "type": "info",
        })
    if humidity >= 80 and temp_cel_felt >= 28:
        alerts.append({
            "title": "Humid & Muggy Conditions 💧",
            "message": f"High humidity ({humidity}%). Drink water.",
            "color": "yellow", "type": "info",
        })

    # ✅ ការបង្ហាញលទ្ធផល
    if not alerts:
        return {
            "title": "Weather Status is Stable ⛅",
            "message": f"Weather conditions in {location_str} are currently normal and stable. Enjoy your day!",
            "type": "info", "color": "green",
        }

    if len(alerts) == 1:
        return {
            "title": alerts[0]["title"],
            "message": f"Currently in {location_str}: {alerts[0]['message']}",
            "type": alerts[0]["type"],
            "color": alerts[0]["color"],
        }

    # បើមានច្រើន (ដកពាក្យ Warning/Alert ចេញពី Title ដើម្បីកុំឱ្យវែង)
    combined_title = " & ".join([a["title"].replace("Warning! ", "").replace("Warning ", "").replace("Alert! ", "").replace("Advisory ", "") for a in alerts])
    combined_message = f"Currently in {location_str}: " + " ".join([a["message"] for a in alerts])
    
    color_priority = {"red": 3, "yellow": 2, "green": 1}
    combined_color = max(alerts, key=lambda a: color_priority.get(a["color"], 0))["color"]
    
    final_title = combined_title if len(combined_title) <= 100 else combined_title[:97] + "..."
    
    return {
        "title": final_title,
        "message": combined_message,
        "type": "alert",
        "color": combined_color,
    }