import { useEffect, useState } from "react";
import "./App.css";

// 👉 Main App Component (Function Version)
export default function App() {
  const [location, setLocation] = useState(
    () => localStorage.getItem("location") || ""
  );
  const [displayLocation, setDisplayLocation] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [weather, setWeather] = useState({});
  const [countryCode ,setCountryCode] = useState("")
  useEffect(() => {
    if (!location) return;
    localStorage.setItem("location", location);
    
    async function fetchWeather() {
      if (location.length < 2) return setWeather({});

      try {
        setIsLoading(true);

        // 1) Get geo data
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${location}`
        );
        const geoData = await geoRes.json();
        console.log(geoData);
        if (!geoData.results) throw new Error("Location not found");

        const { latitude, longitude, timezone, name, country_code } =
          geoData.results[0];
          setCountryCode(geoData.results[0].country_code)
        setDisplayLocation(`${name} ${convertToFlag(country_code)}`);

        // 2) Get weather data
        const weatherRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=${timezone}&daily=weathercode,temperature_2m_max,temperature_2m_min`
        );
        const weatherData = await weatherRes.json();
        setWeather(weatherData.daily);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchWeather();
  }, [location]);

  return (
    <div className="app">
      <h1>Functionsy Weather</h1>
      
      <Input location={location} onChangeLocation={setLocation} />

      {isLoading && <p className="loader">Loading...</p>}

      {weather.weathercode && (
        <Weather weather={weather} location={displayLocation} countryCode= {countryCode}/>
      )}
    </div>
  );
}
function getWeatherIcon(wmoCode) {
  const icons = new Map([
    [[0], "☀️"],
    [[1], "🌤"],
    [[2], "⛅️"],
    [[3], "☁️"],
    [[45, 48], "🌫"],
    [[51, 56, 61, 66, 80], "🌦"],
    [[53, 55, 63, 65, 57, 67, 81, 82], "🌧"],
    [[71, 73, 75, 77, 85, 86], "🌨"],
    [[95], "🌩"],
    [[96, 99], "⛈"],
  ]);
  const arr = [...icons.keys()].find((key) => key.includes(wmoCode));
  if (!arr) return "NOT FOUND";
  return icons.get(arr);
}

function convertToFlag(countryCode) {
  const codePoints = countryCode
    .toUpperCase()
    .split("")
    .map((char) => 127397 + char.charCodeAt());
  return String.fromCodePoint(...codePoints);
}

function formatDay(dateStr) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
  }).format(new Date(dateStr));
}

// 👉 Input Component
function Input({ location, onChangeLocation }) {
  return (
    <div>
      <input
        type="text"
        placeholder="Search for location..."
        value={location}
        onChange={(e) => onChangeLocation(e.target.value)}
      />
    </div>
  );
}

// 👉 Day Component
function Day({ date, max, min, code, isToday }) {
  return (
    <li className="day">
      <span>{getWeatherIcon(code)}</span>
      <p>{isToday ? "Today" : formatDay(date)}</p>
      <p>
        {Math.floor(min)}&deg; — <strong>{Math.ceil(max)}&deg;</strong>
      </p>
    </li>
  );
}

// 👉 Weather Component
function Weather({ weather, location ,countryCode}) {
  const {
    temperature_2m_max: max,
    temperature_2m_min: min,
    time: dates,
    weathercode: codes,
  } = weather;

  return (
    <div>
    
      <h2>
        Weather: {location}
        <span>
          <img
          src={`https://flagcdn.com/24x18/${countryCode.toLowerCase()}.png`}
          alt={countryCode}
          style={{ width: "24px", height: "18px", verticalAlign: "middle" , marginLeft:"10px"}}
        />
        </span>
        
      </h2>
      <ul className="weather">
        {dates.map((date, i) => (
          <Day
            key={date}
            date={date}
            max={max[i]}
            min={min[i]}
            code={codes[i]}
            isToday={i === 0}
          />
        ))}
      </ul>
    </div>
  );
}
