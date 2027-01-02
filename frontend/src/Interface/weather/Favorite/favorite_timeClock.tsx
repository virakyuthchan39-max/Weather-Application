import {useState,useEffect} from "react"

const FavoriteClock = ({ offset, islocalHour }: { offset?: number; islocalHour: boolean }) => {
  const [timeStr, setTimeStr] = useState("");
  const [dateStr, setDateStr] = useState("");
  
      
  useEffect(() => {
    // If offset is missing, fall back to 0 (UTC)
    const cityOffset = offset !== undefined ? offset : 0;

    const updateClock = () => {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      const cityTime = new Date(utcTime + (cityOffset * 1000));

      // Format Date (e.g., Wednesday, 29 Oct 2026)
      setDateStr(cityTime.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }));

      // Format Time
      if (!islocalHour) {
        setTimeStr(cityTime.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }));
      } else {
        const hours = cityTime.getHours().toString().padStart(2, '0');
        const minutes = cityTime.getMinutes().toString().padStart(2, '0');
        setTimeStr(`${hours}:${minutes}`);
      }
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, [offset, islocalHour]);

  return <span>{dateStr}, {timeStr}</span>;
};


export default FavoriteClock;