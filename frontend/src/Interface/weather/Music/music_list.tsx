export const TRACKS = [
  { id:1, name: "Calm Piano", path: "/Audio/Music/weather/relax/Calm_Panio.mp3",album:"/relax/calm_piano",background:"/relax/Piano Girl"},
  { id:2, name: "Ocean Of Peace", path: "/Audio/Music/weather/relax/Ocrean_Of_Peace.mp3",album:"/relax/ocean_of_peace",background:"relax/ocean_of_peace" },
  { id:3, name: "Lofi", path: "/Audio/Music/weather/relax/Lofi.mp3",album:"/relax/lofi",background:"relax/lofi"},
  { id:4, name: "Good Weather", path: "/Audio/Music/weather/relax/Good_Weather.mp3",album:"/relax/good_weather",background:"relax/good_weather" },
];

export  const Musician = [
  {id:1, name: "Stay (Justin Bieber)", path: "/Audio/Music/weather/Stay_justin_bieber.mp3",album:"/musician/justin_bieber",background:"musician/Stay"},
  {id:2, name: "See You Again (Wia Khalifa)", path: "/Audio/Music/weather/See_You_Again_Wiz_Khalifa.mp3",album:"/musician/khalifa",background:"musician/see_you_again"},
  {id:3, name: "A Thousand Mile (Vanessa Carlton)", path: "/Audio/Music/weather/A_Thousand_Miles.mp3",album:"/musician/vanessa_carlthon",background:"musician/a_thousand_mile"},
  {id:4, name: "Faded (Alan Walker)", path: "/Audio/Music/weather/Alan_Walker_Faded.mp3",album:"/musician/alan_walker",background:"musician/fade" },
  {id:5, name:"As It Was (Harry Styles)",path:"/Audio/Music/weather/As It Was by Harry Styles .mp3",album:"/musician/harry_style",background:"musician/as_it_was"},
  {id:6, name:"Try To Feel Alive (Portor Robinson)",path:"/Audio/Music/weather/Trying to Feel Alive.mp3",album:"/musician/porter_robinson",background:"musician/try_feel_alive"},
  {id:7, name:"Outside (Calvin Harris)",path:"/Audio/Music/weather/outside by Calvin Harris.mp3",album:"/musician/Calvin_Harris",background:"musician/outside"}
];

export const EDM = [
  { id:1, name: "Joyful", path: "/Audio/Music/weather/edm/happy_edm.mp3",album:"/edm/joyful",background:"edm/joyful"},
  { id:2, name: "Reality", path: "/Audio/Music/weather/edm/edm_relax.mp3",album:"/edm/reality",background:"edm/reality" },
  { id:3, name: "Motion Chill", path: "/Audio/Music/weather/edm/motion-chill.mp3",album:"/edm/motion_chill",background:"edm/motion_chill" },
  { id:4, name: "Neon Sky", path: "/Audio/Music/weather/edm/neon_sky.mp3",album:"/edm/neon_sky",background:"edm/neon sky" },
];

export  const ORC = [
  {id:1, name:"Epic Heart",path: "/Audio/Music/weather/orchestra/Epic_Heart.mp3",album:"/orchestra/epic_heart",background:"orchestra/epic_heart" },
  {id:2, name:"Echoes of lumen emotional",path:"/Audio/Music/weather/orchestra/echoes_of_lumen_emotional.mp3",album:"/orchestra/emotion",background:"orchestra/emotion"},
  {id:3, name:"Calming",path:"/Audio/Music/weather/orchestra/Calming.mp3",album:"/orchestra/calm",background:"orchestra/calming"},
  {id:4, name:"Peace of love", path:"/Audio/Music/weather/orchestra/peace_and_love.mp3",album:"/orchestra/peace_of_love",background:"orchestra/peace_of_love"}
];

export  const JAPANESE = [
  { id:1, name: "Grand Escape (Tenki No Go)", path: "/Audio/Music/weather/japanese/grand_escape.mp3",album:"/japanese/grand_escape"},
   { id:2, name: "We'll Be Alright (Tenki No Go)", path: "/Audio/Music/weather/japanese/we'll_alright.mp3",album:"/japanese/we'll_aright",background:"japanese/grand_escape"},
  { id:3, name: "Sparkle (Kimi No Nawa)", path: "/Audio/Music/weather/japanese/sparkle.mp3",album:"/japanese/sparkle",background:"japanese/Sparkle" },
  { id:4, name: "Night Dance (Imase)", path: "/Audio/Music/weather/japanese/night_dance.mp3",album:"/japanese/imase",background:"japanese/night_dance" },
   { id:5, name: "Shinunoga E-Wa (Fujii Kaze)", path: "/Audio/Music/weather/japanese/kaze.mp3",album:"/japanese/kaze",background:"japanese/kaze" },
];


// Music's lyric list
export const LRC_MAP: Record<string, string> = {
  // Musician
  "/Audio/Music/weather/Stay_justin_bieber.mp3": "/Audio/Music/lyric/musician/stay.lrc",
  "/Audio/Music/weather/See_You_Again_Wiz_Khalifa.mp3": "/Audio/Music/lyric/musician/see_you_again.lrc",
  "/Audio/Music/weather/A_Thousand_Miles.mp3": "/Audio/Music/lyric/musician/a_thousand_mile.lrc",
  "/Audio/Music/weather/Alan_Walker_Faded.mp3": "/Audio/Music/lyric/musician/fade.lrc",
  "/Audio/Music/weather/As It Was by Harry Styles .mp3": "/Audio/Music/lyric/musician/as_it_was.lrc",
  "/Audio/Music/weather/Trying to Feel Alive.mp3": "/Audio/Music/lyric/musician/try_to_feel_alive.lrc",
  "/Audio/Music/weather/outside by Calvin Harris.mp3": "/Audio/Music/lyric/musician/outside.lrc",

  // Japanese
  "/Audio/Music/weather/japanese/grand_escape.mp3": "/Audio/Music/lyric/japanese/grand_escape.lrc",
  "/Audio/Music/weather/japanese/we'll_alright.mp3": "/Audio/Music/lyric/japanese/we'll_be_alright.lrc",
  "/Audio/Music/weather/japanese/sparkle.mp3": "/Audio/Music/lyric/japanese/sparkle.lrc",
  "/Audio/Music/weather/japanese/night_dance.mp3": "/Audio/Music/lyric/japanese/night_dance.lrc",
  "/Audio/Music/weather/japanese/kaze.mp3": "/Audio/Music/lyric/japanese/kaze.lrc",
};