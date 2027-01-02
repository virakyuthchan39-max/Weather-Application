import pycountry
def clean_territory_name(name: str):
    if not name or name == "N/A":
        return "N/A"

    cleaned = name.strip()

    # 1. Comprehensive Prefixes (Lowercased for matching)
    prefixes_to_remove = [
        "special capital region of ",
        "autonomous region of ",
        "national capital region of ",
        "federal district of ",
        "federation of",
        "governorate of ",
        "province of ",
        "republic of ",
        "territory of ",
        "state of ",
        "region of ",
        "municipality of ",
        "prefecture of ",
        "department of ",
        "district of ",
        "county of ",
        "city of"
       
    ]

    # Loop and strip prefix case-insensitively
    cleaned_lower = cleaned.lower()
    for prefix in prefixes_to_remove:
        if cleaned_lower.startswith(prefix):
            cleaned = cleaned[len(prefix):].strip()
            cleaned_lower = cleaned.lower()
            break

    # 2. Comprehensive Suffixes
    terms_to_remove = [
        " autonomous region",
        " autonomous republic",
        " administrative region",
        " national capital region",
        " federal district",
        " local municipality",
        " metropolitan borough",
        " municipal corporation",
        " autonomous okrug",
        " autonomous oblast",
        " metropolitan city",
        " prefecture",
        " department",
        " territory",
        " republic",
        " province",
        " governorate",
        " district",
        " subdistrict",
        " region",
        " oblast",
        " okrug",
        " county",
        " parish",
        " borough",
        " division",
        " zone",
        " sector",
        " area",
        " municipality",
        " township",
        " commune",
        " canton",
        " ward",
        " town",
        " village",
        " state",
        " kray",
        " krai",
        " raion",
        " rayon",
        " partido",
        " comarca",
        " kreis",
        " landkreis",
        " bezirk",
        " kabupaten",
        " kecamatan",
        " kelurahan",
        " desa",
        " gun",
        " shi",
        " xian",
        " zhen",
        " capital",
        " community",
        " commuinity",
        " community (khmer kampuchea kroum)".lower()
    ]

    cleaned_lower = cleaned.lower()
    for term in terms_to_remove:
        if cleaned_lower.endswith(term):
            cleaned = cleaned[: -len(term)].strip()
            cleaned_lower = cleaned.lower()
            break

    return cleaned


def clean_country_name(name: str):
    if not name or name == "N/A":
        return "N/A"
    
    # ១. Mapping ឈ្មោះពិសេសៗដែល pycountry តែងតែចេញមកវែងៗ ឬចង់ប្ដូរតាមចិត្ត
    overrides = {
        "russian federation": "Russia",
        "korea, republic of": "South Korea",
        "korea, democratic people's republic of": "North Korea",
        "venezuela, bolivarian republic of": "Venezuela",
        "iran, islamic republic of": "Iran",
        "syrian arab republic": "Syria",
        "bolivia, plurinational state of": "Bolivia",
        "tanzania, united republic of": "Tanzania",
        "viet nam": "Vietnam",
        "lao people's democratic republic": "Laos",
        "palestine, state of": "Palestine" ,
        "SVALBARD AND JAN MAYEN".lower():"Norway",
        "HOLY SEE (VATICAN CITY STATE)".lower():"Vatican",
        "CONGO, THE DEMOCRATIC REPUBLIC OF THE".lower():"Congo",
        "BRUNEI DARUSSALAM".lower(): "Brunei",
        "BOSNIA AND HERZEGOVINA".lower(): "Bonsia",
    }
    
    name_lower = name.lower().strip()
    if name_lower in overrides:
        return overrides[name_lower]
    prefixes_to_remove = [
        "republic of ",
        "state of ",
        "islamic republic of ",
        "democratic republic of the ",
        "dem. rep. of the ",
        "community of ",
        "commonwealth of "
    ]
    
    cleaned = name
    for prefix in prefixes_to_remove:
        if cleaned.lower().startswith(prefix):
            cleaned = cleaned[len(prefix):]
            break
            
    return cleaned.strip()

def convert_country_name(code: str):
    if not code or code == "N/A":
        return "N/A"
    country = pycountry.countries.get(alpha_2=code.upper())
    if country:
        raw_name = getattr(country, "common_name", country.name)
        return clean_country_name(raw_name)
    return code

