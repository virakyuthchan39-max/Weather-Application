
def check_uv_rate(uv:int) -> str:
        if uv <= 2:
            return "Low"
        elif 3 <= uv <= 5:
            return "Moderate"
        elif 6 <= uv <= 7:
            return "High"   
        elif 8 <= uv <= 10:
            return "Very High"  
        return "Extreme"
   