
def check_quality_of_air(aqi:int) -> str:
   
        if aqi == 1:
            return "Good"
        elif aqi == 2:
            return "Fair"
        elif aqi == 3:
            return "Moderate"   
        elif aqi == 4:
            return "Poor" 
        return "Very Poor"
