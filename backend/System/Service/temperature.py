from pydantic import BaseModel

class TemperatureSchema(BaseModel):
    celsius: float
    kelvin: float
    fahrenheit: float
    pressure: float
    visibility: float
    humidity: float
    feel_like_celsius: float
    feel_like_kelvin: float
    feel_like_farhrenheit: float
    feel_like_level: str

def celsius_to_kelvin(c: float) -> float:
    return round(c + 273.15, 2)

def celsius_to_fahrenheit(c: float) -> float:
    return round(c * 9 / 5 + 32, 2)

def convert_temperature(
    celsius: float,
    humidity: float,
    feel_like: float,
    visibility: float,
    pressure: float
) -> TemperatureSchema:
    return TemperatureSchema(
        celsius=round(celsius, 2),
        kelvin=celsius_to_kelvin(celsius),
        fahrenheit=celsius_to_fahrenheit(celsius),
        humidity=humidity,
        pressure=pressure,
        visibility=visibility,
        feel_like_celsius=round(feel_like, 2),
        feel_like_kelvin=celsius_to_kelvin(feel_like),
        feel_like_farhrenheit=celsius_to_fahrenheit(feel_like),
        feel_like_level=classify_feel_like_level(feel_like),
    )

def classify_level(celsius: float) -> str:
    if celsius < 0:
        return "Extremely Cold"
    elif celsius < 10:
        return "Cold"
    elif celsius <= 30:
        return "Average"
    elif celsius <= 35:
        return "Hot"
    else:
        return "Extremely Hot"

def classify_feel_like_level(celsius: float) -> str:
    if celsius < 0:
        return "Extremely Cold"
    elif celsius < 10:
        return "Cold"
    elif celsius <= 30:
        return "Average"
    elif celsius <= 35:
        return "Hot"
    else:
        return "Extremely Hot"