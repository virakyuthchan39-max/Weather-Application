
def calculate_wind_direction(value:int):
    directions = [
    'North', 'North-Northeast', 'Northeast', 'East-Northeast',
    'East', 'East-Southeast', 'Southeast', 'South-Southeast',
    'South', 'South-Southwest', 'Southwest', 'West-Southwest',
    'West', 'West-Northwest', 'Northwest', 'North-Northwest'
    ]
    index = round((value % 360) /22.5)
    result = directions[index % 16]
    return result