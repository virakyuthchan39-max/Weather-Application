from pydantic import BaseModel

class LocationSchema(BaseModel):
    country: str
    city: str
    lon: float
    lat: float
    country_code: str
    territory: str
    landscape: float
    landscape_level: str
 
def landscape_level_modify(h:float): 
   h = round(h)
   
   if h <= 50:
     return "City" 
   elif 250 >= h > 50:  
       return "Rolling"
   elif 250 < h <= 600:
       return "Hill"
   elif 600 < h <= 1500:
       return "Plateau"
   return "Mountain"
def build_location(country: str,city: str,country_code: str,lon:str,lat:str,territory: str = "",landscape:float = 0.0) -> LocationSchema:

    return LocationSchema(
        country=country,
        city=city,
        lon= lon,
        lat=lat,
        country_code = country_code,
        territory=territory or "N/A",
        landscape=landscape,
        landscape_level=landscape_level_modify(landscape)
    )